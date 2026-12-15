// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { createHash } from 'node:crypto';
import { NON_COMPONENT_FAMILY, SOURCE_LABELS, isAliasedToCoreai } from './source-scan.mjs';

const OPEN_PR = new Set(['open', 'draft']);
const MAX_LOCATIONS = 300;

const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const byPath = (a, b) => compareText(a.path, b.path) || a.line - b.line;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const fileCount = (locations) => new Set(locations.map((location) => location.path)).size;

// Components whose names extend another component's name but are separate components.
export const STANDALONE_COMPONENTS = ['LinkButton', 'MenuButton', 'TagPicker'];

/**
 * Maps each component name to the compound component it belongs to, so
 * AccordionItem, AccordionHeader, and AccordionPanel are reported with Accordion.
 * A name joins the longest other name it extends at a word boundary
 * (TableCellLayout -> TableCell -> Table). Standalone names keep their own row.
 */
export function componentGroups(names, standalone = []) {
  const keep = new Set([...STANDALONE_COMPONENTS, ...standalone]);
  const sorted = [...new Set(names)].sort((a, b) => a.length - b.length || compareText(a, b));
  const roots = new Map();
  for (const name of sorted) {
    const parent = keep.has(name)
      ? undefined
      : sorted
          .filter(
            (candidate) =>
              candidate.length < name.length &&
              name.startsWith(candidate) &&
              /[A-Z]/.test(name[candidate.length]),
          )
          .at(-1);
    roots.set(name, parent ? roots.get(parent) : name);
  }
  return roots;
}

function collect(scan) {
  const fluent = [];
  const overrides = [];
  let coreaiUses = 0;
  const declarations = scan?.legacyDeclarations ?? {};
  for (const path of Object.keys(scan?.findings ?? {}).sort(compareText)) {
    const findings = scan.findings[path];
    const aliased = isAliasedToCoreai(path, declarations);
    for (const usage of findings.usages ?? []) {
      // Hooks, tokens, and styling utilities aren't components, so they aren't migration work.
      if (usage.family === NON_COMPONENT_FAMILY) continue;
      // An npm alias already resolves the retired package name to CoreAI.
      const isCoreai = usage.kind === 'coreai' || (usage.kind === 'legacy-coreai' && aliased);
      if (isCoreai) {
        coreaiUses += 1;
      } else {
        fluent.push({
          part: usage.family,
          path,
          line: usage.line,
          label: SOURCE_LABELS[usage.kind],
          via: usage.via,
        });
      }
      if (usage.styled?.length) {
        overrides.push({
          part: usage.family,
          path,
          line: usage.line,
          kind: 'prop',
          label: `${usage.styled.join(' and ')} on <${usage.family}>`,
        });
      }
    }
    for (const selector of findings.selectors ?? []) {
      overrides.push({
        part: selector.family,
        path,
        line: selector.line,
        kind: 'selector',
        label: `${selector.selector} selector`,
      });
    }
  }
  return { fluent, overrides, coreaiUses };
}

function groupRows(items, roots) {
  const rows = new Map();
  for (const item of items) {
    const name = roots.get(item.part) ?? item.part;
    if (!rows.has(name)) rows.set(name, { name, items: [] });
    rows.get(name).items.push(item);
  }
  return [...rows.values()];
}

function evidenceFor(items, scan) {
  const blobs = new Map((scan?.files ?? []).map(({ path, blob }) => [path, blob]));
  const locations = [...items]
    .map(({ part, path, line, label, via, kind }) => ({ part, path, line, label, via, kind }))
    .sort(
      (a, b) =>
        byPath(a, b) ||
        compareText(a.part, b.part) ||
        compareText(a.label ?? '', b.label ?? '') ||
        compareText(a.via ?? '', b.via ?? ''),
    );
  const files = [...new Set(items.map((item) => item.path))].sort(compareText).flatMap((path) => {
    const blob = blobs.get(path);
    return blob ? [{ path, blob }] : [];
  });
  const fingerprint = createHash('sha256')
    .update(JSON.stringify({ version: 1, files, locations }))
    .digest('hex');
  return { fingerprint, files };
}

function changedEvidenceFiles(previous, current) {
  const oldFiles = new Map((previous?.files ?? []).map(({ path, blob }) => [path, blob]));
  const newFiles = new Map(current.files.map(({ path, blob }) => [path, blob]));
  return [...new Set([...oldFiles.keys(), ...newFiles.keys()])]
    .filter((path) => oldFiles.get(path) !== newFiles.get(path))
    .sort(compareText);
}

/** Builds the dashboard view model. Pure: identical inputs give identical output. */
export function buildReport({ repo, manifest, manifestInfo, scan, scanError, prs }) {
  const warnings = [...(scan?.warnings ?? [])];
  if (scanError) warnings.push(`Code scan failed: ${scanError}`);
  warnings.push(...manifestInfo.errors);

  const { fluent, overrides, coreaiUses } = collect(scan);
  const roots = componentGroups(
    [...fluent, ...overrides].map((item) => item.part).concat(Object.keys(manifest.components)),
    manifest.standaloneComponents,
  );
  const pullRequests = (prs?.pullRequests ?? []).filter((pr) => OPEN_PR.has(pr.status));
  const ignored = new Map(
    manifest.ignored.map((entry) => [`${entry.component}:${entry.type}`, entry]),
  );

  const row = (type) => (group) => {
    const parts = new Set(group.items.map((item) => item.part));
    parts.add(group.name);
    const names = new Set([...parts].map((name) => name.toLowerCase()));
    const linked = new Set(manifest.components[group.name]?.prs ?? []);
    const entry = ignored.get(`${group.name}:${type}`);
    const evidence = evidenceFor(group.items, scan);
    const evidenceChanged = entry && entry.evidence?.fingerprint !== evidence.fingerprint;
    const resurfaced = evidenceChanged
      ? {
          reason: entry.reason,
          by: entry.by,
          date: entry.date,
          baselineMissing: !entry.evidence?.fingerprint,
          changedFiles: entry.evidence?.fingerprint
            ? changedEvidenceFiles(entry.evidence, evidence)
            : [],
        }
      : undefined;
    return {
      name: group.name,
      type,
      parts: [...parts].filter((part) => part !== group.name).sort(compareText),
      count: group.items.length,
      files: fileCount(group.items),
      locations: [...group.items].sort(byPath).slice(0, MAX_LOCATIONS),
      prs: pullRequests
        .filter(
          (pr) =>
            linked.has(pr.number) || pr.declares?.some((name) => names.has(name.toLowerCase())),
        )
        .map(({ number, title, url, status }) => ({ number, title, url, status })),
      evidence,
      ignored:
        entry && !evidenceChanged
          ? { reason: entry.reason, by: entry.by, date: entry.date }
          : undefined,
      resurfaced,
    };
  };
  const order = (a, b) => b.files - a.files || b.count - a.count || compareText(a.name, b.name);
  const fluentRows = groupRows(fluent, roots).map(row('fluent')).sort(order);
  const overrideRows = groupRows(overrides, roots).map(row('override')).sort(order);
  const active = (rows) => rows.filter((item) => !item.ignored);
  const activeFluent = active(fluentRows);
  const activeOverrides = active(overrideRows);
  const fluentComponentUses = activeFluent.reduce((sum, item) => sum + item.count, 0);

  return {
    repo,
    manifest: {
      exists: manifestInfo.exists,
      path: manifestInfo.path,
      portal: manifest.portal,
      targetBranch: manifest.targetBranch,
      prLabel: manifest.prLabel,
    },
    freshness: {
      code: scan
        ? {
            commit: scan.commit,
            shortCommit: scan.commit.slice(0, 7),
            commitDate: scan.commitDate,
            ref: scan.ref,
            scannedAt: scan.scannedAt,
            stale: Boolean(scanError),
            filesScanned: scan.files.length,
          }
        : { stale: true, error: scanError ?? 'Not scanned yet.' },
      prs: prs
        ? { available: prs.available, checkedAt: prs.checkedAt, error: prs.error }
        : { available: false, error: 'Not checked yet.' },
    },
    coreaiVersions: scan?.installed?.['@coreai-ds/react-components'] ?? [],
    warnings,
    totals: {
      fluentComponents: activeFluent.length,
      fluentUses: activeFluent.reduce((sum, item) => sum + item.count, 0),
      overrideComponents: activeOverrides.length,
      overrides: activeOverrides.reduce((sum, item) => sum + item.count, 0),
      coreaiUses,
      percentCoreai:
        coreaiUses + fluentComponentUses
          ? Math.round((coreaiUses / (coreaiUses + fluentComponentUses)) * 100)
          : 100,
      ignored:
        fluentRows.length + overrideRows.length - activeFluent.length - activeOverrides.length,
      openPrs: pullRequests.length,
      notAssessed: scan?.notAssessed?.length ?? 0,
    },
    fluent: activeFluent,
    overrides: activeOverrides,
    ignored: [...fluentRows, ...overrideRows].filter((item) => item.ignored),
    notAssessed: scan?.notAssessed ?? [],
  };
}

export function statusReportMarkdown(report) {
  const { totals, freshness } = report;
  const section = (title, rows, empty) => [
    `## ${title}`,
    '',
    ...(rows.length
      ? rows.map(
          (item) =>
            `- **${item.name}**: ${plural(item.count, item.type === 'fluent' ? 'use' : 'override')} in ${plural(item.files, 'file')}` +
            (item.prs.length ? ` (${item.prs.map((pr) => `#${pr.number}`).join(', ')} open)` : '') +
            (item.resurfaced
              ? ` (previously ignored: ${item.resurfaced.reason}; evidence changed${item.resurfaced.changedFiles.length ? ` in ${item.resurfaced.changedFiles.join(', ')}` : ''})`
              : ''),
        )
      : [empty]),
    '',
  ];
  const lines = [
    `# CoreAI status: ${report.manifest.portal}`,
    '',
    `${plural(totals.fluentComponents, 'component')} still use Fluent directly, and ` +
      `${plural(totals.overrideComponents, 'component')} have style overrides. ` +
      `${totals.percentCoreai}% of component uses come from CoreAI.`,
    '',
    `Scanned \`${freshness.code.shortCommit ?? 'not scanned'}\` on ${freshness.code.ref ?? 'unknown branch'}` +
      (freshness.code.stale ? ' (out of date)' : '') +
      '.',
    '',
    ...section('Still using Fluent', report.fluent, 'None. Everything comes from CoreAI.'),
    ...section('Style overrides', report.overrides, 'None found.'),
  ];
  if (report.ignored.length) {
    lines.push(
      '## Ignored',
      '',
      ...report.ignored.map(
        (item) =>
          `- **${item.name}** (${item.type === 'fluent' ? 'Fluent' : 'overrides'}): ${item.ignored.reason}`,
      ),
      '',
    );
  }
  if (report.warnings.length) {
    lines.push('## Warnings', '', ...report.warnings.map((warning) => `- ${warning}`), '');
  }
  return lines.join('\n');
}

export function componentDetails(report, name) {
  const requested = typeof name === 'string' ? name.trim() : '';
  if (!requested) throw new Error('Provide a component name.');
  const lower = requested.toLowerCase();
  const all = [...report.fluent, ...report.overrides, ...report.ignored];
  const match = all.find(
    (item) =>
      item.name.toLowerCase() === lower || item.parts.some((part) => part.toLowerCase() === lower),
  );
  const rows = match ? all.filter((item) => item.name === match.name) : [];
  if (!rows.length) {
    return {
      component: requested,
      found: false,
      message: `${requested} has no Fluent imports or style overrides in the scanned code.`,
      freshness: report.freshness,
    };
  }
  return {
    component: rows[0].name,
    found: true,
    fluent: rows.find((item) => item.type === 'fluent'),
    overrides: rows.find((item) => item.type === 'override'),
    freshness: report.freshness,
  };
}
