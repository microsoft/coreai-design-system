// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { createHash } from 'node:crypto';

export const SUGGESTION_KINDS = ['mapping', 'triage'];
export const TRIAGE_CLASSIFICATIONS = ['likely-removable', 'likely-intentional', 'needs-decision'];
const MAX_CANDIDATES = 40;

function suggestionId(kind, subject) {
  return createHash('sha256').update(`${kind}:${subject}`).digest('hex').slice(0, 12);
}

/** Deterministic candidate lists handed to the agent; no AI runs here. */
export function aiContext(kind, { scan, manifest, suggestions }) {
  if (!scan) throw new Error('Refresh the dashboard before requesting suggestions.');
  const decided = new Set(
    suggestions.filter((item) => item.kind === kind).map((item) => item.subject),
  );
  if (kind === 'mapping') {
    const definitions = new Map();
    for (const [path, findings] of Object.entries(scan.findings)) {
      for (const definition of findings.definitions) {
        if (!definitions.has(definition.name)) {
          definitions.set(definition.name, { path, line: definition.line });
        }
      }
    }
    const counts = new Map();
    for (const [path, findings] of Object.entries(scan.findings)) {
      for (const custom of findings.customUsages) {
        if (manifest.mappings[custom.name] || decided.has(custom.name)) continue;
        if (!definitions.has(custom.name)) continue;
        const entry = counts.get(custom.name) ?? {
          name: custom.name,
          uses: 0,
          files: [],
          definedAt: definitions.get(custom.name),
        };
        entry.uses += custom.lines.length;
        entry.files.push({ path, lines: custom.lines.slice(0, 5) });
        counts.set(custom.name, entry);
      }
    }
    const candidates = [...counts.values()]
      .sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name))
      .slice(0, MAX_CANDIDATES)
      .map((entry) => ({ ...entry, files: entry.files.slice(0, 5) }));
    return {
      kind,
      commit: scan.commit,
      instructions:
        'For each candidate, read its definition and decide whether a documented CoreAI component should replace it. Suggest only clear equivalents and cite the definition plus at least one usage.',
      candidates,
    };
  }
  if (kind === 'triage') {
    const candidates = [];
    for (const [path, findings] of Object.entries(scan.findings)) {
      for (const usage of findings.usages) {
        if (usage.kind !== 'coreai' || !(usage.attrs?.className || usage.attrs?.style)) continue;
        const subject = `${usage.family}:${path}:${usage.line}`;
        const excepted = manifest.exceptions.some(
          (exception) =>
            exception.component === usage.family &&
            (!exception.files.length || exception.files.includes(path)),
        );
        const noted = manifest.components[usage.family]?.reviewNotes?.some(
          (note) => note.path === path && note.line === usage.line,
        );
        if (excepted || noted || decided.has(subject)) continue;
        candidates.push({
          component: usage.family,
          path,
          line: usage.line,
          attributes: ['className', 'style'].filter((attr) => usage.attrs[attr]),
        });
      }
    }
    candidates.sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line);
    return {
      kind,
      commit: scan.commit,
      instructions:
        'For each flagged override, read the styles it applies and classify it as likely-removable (CoreAI props or tokens cover it), likely-intentional (product-specific need), or needs-decision. Cite the style definition.',
      candidates: candidates.slice(0, MAX_CANDIDATES),
      remaining: Math.max(0, candidates.length - MAX_CANDIDATES),
    };
  }
  throw new Error(`Unknown suggestion kind "${kind}".`);
}

function validateEvidence(evidence, scan) {
  if (!Array.isArray(evidence) || !evidence.length) {
    throw new Error('Each suggestion needs at least one evidence location.');
  }
  return evidence.map((item) => {
    const file = scan.files.find((candidate) => candidate.path === item?.path);
    const findings = scan.findings[item?.path];
    if (!file || !findings) {
      throw new Error(`Evidence path "${item?.path}" is not in the scanned commit.`);
    }
    if (!Number.isInteger(item.line) || item.line < 1 || item.line > findings.lineCount) {
      throw new Error(`Evidence line ${item.line} is outside ${item.path}.`);
    }
    return { path: item.path, line: item.line, blob: file.blob };
  });
}

/** Validates agent output against the scan before saving. Approval stays human-only. */
export function prepareSuggestions(input, { scan, existing, now = new Date() }) {
  if (!scan) throw new Error('Refresh the dashboard before saving suggestions.');
  if (!SUGGESTION_KINDS.includes(input.kind)) throw new Error('Unknown suggestion kind.');
  const createdAt = now.toISOString();
  const saved = [];
  const rejected = [];
  for (const item of input.items ?? []) {
    try {
      let subject;
      let proposal;
      if (input.kind === 'mapping') {
        const custom = String(item.customComponent ?? '');
        const target = String(item.coreaiComponent ?? '');
        const used = Object.values(scan.findings).some((findings) =>
          findings.customUsages.some((usage) => usage.name === custom),
        );
        if (!used) throw new Error(`"${custom}" is not used in the scanned code.`);
        if (!/^[A-Z][\w]*$/.test(target))
          throw new Error('coreaiComponent must be a component name.');
        subject = custom;
        proposal = { customComponent: custom, coreaiComponent: target };
      } else {
        const classification = String(item.classification ?? '');
        if (!TRIAGE_CLASSIFICATIONS.includes(classification)) {
          throw new Error(`classification must be one of ${TRIAGE_CLASSIFICATIONS.join(', ')}.`);
        }
        const flagged = scan.findings[item.path]?.usages.some(
          (usage) =>
            usage.family === item.component &&
            usage.line === item.line &&
            usage.kind === 'coreai' &&
            (usage.attrs?.className || usage.attrs?.style),
        );
        if (!flagged) {
          throw new Error(`No flagged ${item.component} override at ${item.path}:${item.line}.`);
        }
        subject = `${item.component}:${item.path}:${item.line}`;
        proposal = { component: item.component, path: item.path, line: item.line, classification };
      }
      if (!item.rationale || typeof item.rationale !== 'string') {
        throw new Error('A rationale is required.');
      }
      saved.push({
        id: suggestionId(input.kind, subject),
        kind: input.kind,
        subject,
        proposal,
        rationale: item.rationale.slice(0, 2000),
        confidence: ['high', 'medium', 'low'].includes(item.confidence)
          ? item.confidence
          : 'medium',
        evidence: validateEvidence(item.evidence, scan),
        commit: scan.commit,
        model: typeof input.model === 'string' ? input.model : undefined,
        createdAt,
        status: 'pending',
      });
    } catch (error) {
      rejected.push({ item, reason: error.message });
    }
  }
  const byId = new Map(existing.map((item) => [item.id, item]));
  let count = 0;
  for (const suggestion of saved) {
    const previous = byId.get(suggestion.id);
    if (previous && previous.status !== 'pending') {
      rejected.push({ item: suggestion.subject, reason: `Already ${previous.status}.` });
      continue;
    }
    byId.set(suggestion.id, suggestion);
    count += 1;
  }
  return { suggestions: [...byId.values()], saved: count, rejected };
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy.toISOString().slice(0, 10);
}

/** Applies an approved suggestion to the raw manifest object. */
export function applyApproval(raw, suggestion, { approvedBy, now = new Date() }) {
  const approvedAt = now.toISOString().slice(0, 10);
  const evidence = suggestion.evidence.map(({ path, line }) => ({ path, line }));
  const next = structuredClone(raw);
  if (suggestion.kind === 'mapping') {
    next.mappings ??= {};
    next.mappings[suggestion.proposal.customComponent] = {
      coreai: suggestion.proposal.coreaiComponent,
      rationale: suggestion.rationale,
      evidence,
      approvedBy,
      approvedAt,
    };
    return next;
  }
  const { component, path, line, classification } = suggestion.proposal;
  if (classification === 'likely-intentional') {
    next.exceptions ??= [];
    next.exceptions.push({
      component,
      files: [path],
      reason: suggestion.rationale,
      owner: approvedBy,
      approvedAt,
      reviewBy: addDays(now, 90),
    });
  } else {
    next.components ??= {};
    next.components[component] ??= {};
    next.components[component].reviewNotes ??= [];
    next.components[component].reviewNotes.push({
      path,
      line,
      classification,
      rationale: suggestion.rationale,
      approvedBy,
      approvedAt,
    });
  }
  return next;
}
