// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { createHash } from 'node:crypto';
import { migrationAvailability } from './migrations.mjs';
import { buildPatterns } from './patterns.mjs';
import { upgradeAvailability } from './upgrades.mjs';
import {
  COREAI_PACKAGE,
  LEGACY_KIND_LABELS,
  LEGACY_PACKAGE,
  NON_COMPONENT_FAMILY,
  isAliasedToCoreai,
} from './source-scan.mjs';

export const STATUS_LABELS = {
  migrated: 'Migrated',
  partial: 'Partially migrated',
  remaining: 'Not started',
  'needs-review': 'Needs review',
  exception: 'Approved exception',
  'not-found': 'Not found in scanned code',
};

const DONE_STATUSES = new Set(['migrated', 'exception']);
const OPEN_PR = new Set(['open', 'draft']);

const byPath = (a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : a.line - b.line);
const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// Components whose names extend another component's name but are separate components.
export const STANDALONE_COMPONENTS = ['LinkButton', 'MenuButton', 'TagPicker'];

/**
 * Maps each component name to the compound component it belongs to, so
 * AccordionItem, AccordionHeader, and AccordionPanel are tracked with Accordion.
 * A name joins the longest other name it extends at a word boundary
 * (TableCellLayout -> TableCell -> Table). Standalone names keep their own row.
 */
export function componentGroups(names, standalone = []) {
  const keep = new Set([...STANDALONE_COMPONENTS, ...standalone]);
  const sorted = [...new Set(names)]
    .filter((name) => name !== NON_COMPONENT_FAMILY)
    .sort((a, b) => a.length - b.length || compareText(a, b));
  const roots = new Map([[NON_COMPONENT_FAMILY, NON_COMPONENT_FAMILY]]);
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

function groupFamilies(families, manifest, warnings) {
  const names = [...families.keys(), ...Object.keys(manifest.components)];
  const roots = componentGroups(names, manifest.standaloneComponents);
  for (const [name, decisions] of Object.entries(manifest.components)) {
    const root = roots.get(name);
    // Review notes are per location, so they stay valid on a part; other decisions belong to the group.
    const groupDecisions = ['owner', 'priority', 'workItem', 'notes', 'verified'].some(
      (field) => decisions[field] !== undefined,
    );
    if (root !== name && (groupDecisions || decisions.prs.length || decisions.blockedBy.length)) {
      warnings.push(
        `Manifest entry "${name}" is part of ${root}, so it is tracked with ${root}. Move its decisions to "${root}" or add "${name}" to "standaloneComponents".`,
      );
    }
  }
  const groups = new Map();
  for (const entry of families.values()) {
    const root = roots.get(entry.name) ?? entry.name;
    if (!groups.has(root)) {
      groups.set(root, { name: root, parts: new Set(), coreai: [], legacy: [], review: [] });
    }
    const group = groups.get(root);
    group.parts.add(entry.name);
    group.coreai.push(...entry.coreai);
    group.legacy.push(...entry.legacy);
    group.review.push(...entry.review);
  }
  for (const name of Object.keys(manifest.components)) {
    if (roots.get(name) === name && !groups.has(name)) {
      groups.set(name, { name, parts: new Set([name]), coreai: [], legacy: [], review: [] });
    }
  }
  return groups;
}

function collectFamilies(scan, manifest, renames) {
  const families = new Map();
  const family = (name) => {
    if (!families.has(name)) families.set(name, { name, coreai: [], legacy: [], review: [] });
    return families.get(name);
  };
  const declarations = scan.legacyDeclarations ?? {};
  for (const path of Object.keys(scan.findings).sort(compareText)) {
    const findings = scan.findings[path];
    const aliased = isAliasedToCoreai(path, declarations);
    for (const usage of findings.usages) {
      const entry = family(usage.family);
      const location = { path, line: usage.line, via: usage.via, part: usage.family };
      // An npm alias already resolves the retired name to CoreAI; only a rename remains.
      const resolvesToCoreai =
        usage.kind === 'coreai' || (usage.kind === 'legacy-coreai' && aliased);
      if (resolvesToCoreai) {
        entry.coreai.push(location);
        if (usage.kind === 'legacy-coreai') renames.push(location);
        const attrs = ['className', 'style'].filter((attr) => usage.attrs?.[attr]);
        if (attrs.length) entry.review.push({ ...location, attrs });
      } else {
        entry.legacy.push({ ...location, kind: usage.kind });
      }
    }
    for (const custom of findings.customUsages) {
      const mapping = manifest.mappings[custom.name];
      if (!mapping) continue;
      for (const line of custom.lines) {
        family(mapping.coreai).legacy.push({
          path,
          line,
          via: 'jsx',
          kind: 'custom-mapped',
          custom: custom.name,
          part: mapping.coreai,
        });
      }
    }
  }
  return families;
}

function partLabel(label, item, entry) {
  return item.part && item.part !== entry.name ? `${label} · ${item.part}` : label;
}

function exceptionFor(exceptions, name, item) {
  return exceptions.find(
    (exception) =>
      (exception.component === name || exception.component === item.part) &&
      (!exception.files.length || exception.files.includes(item.path)),
  );
}

function fileCount(locations) {
  return new Set(locations.map((location) => location.path)).size;
}

function compareVersions(a, b) {
  const parse = (value) =>
    String(value)
      .split(/[.+-]/)
      .slice(0, 3)
      .map((part) => Number.parseInt(part, 10) || 0);
  const [left, right] = [parse(a), parse(b)];
  for (let i = 0; i < 3; i += 1) if (left[i] !== right[i]) return left[i] - right[i];
  return 0;
}

function versionSummary(installed = {}, documented) {
  const coreai = installed['@coreai-ds/react-components'] ?? [];
  const legacy = installed['@coreai/fluentui-react'] ?? [];
  let drift = 'unknown';
  if (!coreai.length) drift = 'not-installed';
  else if (documented?.version) {
    const newest = [...coreai].sort(compareVersions).at(-1);
    drift = compareVersions(newest, documented.version) < 0 ? 'behind' : 'current';
  }
  return {
    installed: coreai,
    legacyInstalled: legacy,
    fluentInstalled: installed['@fluentui/react-components'] ?? [],
    documented: documented?.version,
    documentedCheckedAt: documented?.checkedAt,
    documentedError: documented?.error,
    drift,
  };
}

function isStale(suggestion, blobs) {
  return suggestion.evidence.some((item) => blobs.get(item.path) !== item.blob);
}

/** Builds the dashboard view model. Pure: identical inputs give identical output. */
export function buildReport({
  repo,
  manifest,
  manifestInfo,
  scan,
  scanError,
  prs,
  suggestions = [],
  history = [],
  documented,
  latest,
  upgradeRequest,
  migrationRequests = {},
  patternCatalog,
  patternRequests = {},
  patternAudits = {},
  now = new Date(),
}) {
  const today = now.toISOString().slice(0, 10);
  const warnings = [...(scan?.warnings ?? [])];
  if (scanError) warnings.push(`Code scan failed: ${scanError}`);
  if (manifestInfo.errors.length) warnings.push(...manifestInfo.errors);

  const pullRequests = new Map((prs?.pullRequests ?? []).map((pr) => [pr.number, pr]));
  const linkedNumbers = new Set();
  const renames = [];
  const families = groupFamilies(
    scan ? collectFamilies(scan, manifest, renames) : new Map(),
    manifest,
    warnings,
  );

  const previous = scan
    ? history.filter((snapshot) => snapshot.commit !== scan.commit).at(-1)
    : undefined;
  const requireVerification = manifest.definitionOfDone === 'merged-and-verified';
  const components = [];
  const blobs = new Map((scan?.files ?? []).map((file) => [file.path, file.blob]));
  const workEvidence = new Map();
  const workPasses = new Map((manifest.workPasses ?? []).map((pass) => [pass.component, pass]));

  for (const entry of [...families.values()].sort((a, b) => compareText(a.name, b.name))) {
    const decisions = manifest.components[entry.name] ?? {
      prs: [],
      blockedBy: [],
      reviewNotes: [],
    };
    const activeLegacy = entry.legacy.filter(
      (item) => !exceptionFor(manifest.exceptions, entry.name, item),
    );
    const activeReview = entry.review.filter(
      (item) => !exceptionFor(manifest.exceptions, entry.name, item),
    );
    if (entry.name !== NON_COMPONENT_FAMILY && (activeLegacy.length || activeReview.length)) {
      const evidence = [...activeLegacy, ...activeReview];
      if (evidence.every((item) => blobs.get(item.path))) {
        // Use the full evidence set, not the capped display list or the scan commit.
        const keys = evidence.map((item) => JSON.stringify([item, blobs.get(item.path)]));
        workEvidence.set(
          entry.name,
          createHash('sha256')
            .update(JSON.stringify([manifest.targetBranch, keys.sort(compareText)]))
            .digest('hex'),
        );
      }
    }
    const found = entry.coreai.length + entry.legacy.length > 0;

    let status;
    if (!found) status = 'not-found';
    else if (activeLegacy.length) status = entry.coreai.length ? 'partial' : 'remaining';
    else if (activeReview.length) status = 'needs-review';
    else if (entry.legacy.length || entry.review.length) status = 'exception';
    else status = 'migrated';

    const verified = Boolean(decisions.verified);
    const awaitingVerification = status === 'migrated' && requireVerification && !verified;
    const done = DONE_STATUSES.has(status) && !awaitingVerification;

    const names = new Set([entry.name, ...entry.parts].map((name) => name.toLowerCase()));
    const declared = [...pullRequests.values()]
      .filter((pr) => pr.declares?.some((name) => names.has(name.toLowerCase())))
      .map((pr) => pr.number);
    const linkedPrs = [...new Set([...decisions.prs, ...declared])]
      .sort((a, b) => a - b)
      .map((number) => {
        linkedNumbers.add(number);
        return pullRequests.get(number) ?? { number, status: 'unknown' };
      });
    const inProgress = linkedPrs.some((pr) => OPEN_PR.has(pr.status));
    const blocked = !done && decisions.blockedBy.length > 0;

    const flags = activeReview.map((item) => {
      const note = [
        ...decisions.reviewNotes,
        ...(item.part !== entry.name ? (manifest.components[item.part]?.reviewNotes ?? []) : []),
      ].find((candidate) => candidate.path === item.path && candidate.line === item.line);
      return {
        type: 'style-override',
        label: `Custom ${item.attrs.join(' and ')} on ${item.part !== entry.name ? item.part : 'a CoreAI component'}`,
        path: item.path,
        line: item.line,
        part: item.part,
        note: note ? `Confirmed ${note.classification} by ${note.approvedBy}` : undefined,
      };
    });

    const previousStatus = previous?.statuses?.[entry.name];
    const regression =
      (DONE_STATUSES.has(previousStatus) && !DONE_STATUSES.has(status) && found) ||
      (verified && !DONE_STATUSES.has(status) && found);

    components.push({
      name: entry.name,
      isComponent: entry.name !== NON_COMPONENT_FAMILY,
      status,
      statusLabel: awaitingVerification ? 'Migrated, awaiting verification' : STATUS_LABELS[status],
      done,
      verified,
      verifiedBy: decisions.verified?.by,
      verifiedAt: decisions.verified?.date,
      verifiedNote: decisions.verified?.note,
      awaitingVerification,
      inProgress,
      blocked,
      blockedBy: decisions.blockedBy,
      regression,
      previousStatus,
      owner: decisions.owner,
      priority: decisions.priority,
      workItem: decisions.workItem,
      notes: decisions.notes,
      prs: linkedPrs,
      coreaiInstances: entry.coreai.length,
      legacyInstances: activeLegacy.length,
      exceptedInstances: entry.legacy.length - activeLegacy.length,
      files: fileCount([...entry.coreai, ...entry.legacy]),
      legacyFiles: fileCount(activeLegacy),
      legacyKinds: [...new Set(activeLegacy.map((item) => item.kind))]
        .sort()
        .map((kind) => LEGACY_KIND_LABELS[kind] ?? kind),
      flags,
      parts: [...entry.parts]
        .filter((part) => part !== entry.name)
        .sort(compareText)
        .map((part) => ({
          name: part,
          coreaiInstances: entry.coreai.filter((item) => item.part === part).length,
          legacyInstances: activeLegacy.filter((item) => item.part === part).length,
        })),
      locations: [
        ...activeLegacy.map((item) => ({
          ...item,
          state: 'legacy',
          label: partLabel(
            item.custom ? `Custom ${item.custom}` : LEGACY_KIND_LABELS[item.kind],
            item,
            entry,
          ),
        })),
        ...entry.coreai.map((item) => ({
          ...item,
          state: 'coreai',
          label: partLabel('CoreAI', item, entry),
        })),
      ]
        .sort(byPath)
        .slice(0, 300),
    });
  }

  const codeStale = !scan || Boolean(scanError);
  for (const component of components) {
    component.migration = migrationAvailability(component, {
      codeStale,
      request: migrationRequests[component.name],
    });
  }

  const tracked = components.filter((component) => component.status !== 'not-found');
  const coreaiInstances = tracked.reduce((sum, component) => sum + component.coreaiInstances, 0);
  const legacyInstances = tracked.reduce((sum, component) => sum + component.legacyInstances, 0);
  const done = tracked.filter((component) => component.done).length;
  const count = (predicate) => tracked.filter(predicate).length;

  const queue = tracked
    .filter((component) => !component.done && component.status !== 'exception')
    .sort(
      (a, b) =>
        Number(a.blocked) - Number(b.blocked) ||
        (a.priority ?? Infinity) - (b.priority ?? Infinity) ||
        b.legacyFiles - a.legacyFiles ||
        b.legacyInstances + b.flags.length - (a.legacyInstances + a.flags.length) ||
        compareText(a.name, b.name),
    )
    .map((component) => {
      const reasons = [];
      if (component.priority !== undefined) reasons.push(`Owner priority ${component.priority}`);
      if (component.regression) reasons.push('Regressed since the previous scan');
      if (!component.migration.canStart) reasons.push(...component.migration.reasons);
      if (component.status === 'partial') {
        reasons.push(
          `${component.legacyInstances} of ${component.legacyInstances + component.coreaiInstances} uses still need migration`,
        );
      } else if (component.legacyInstances) {
        reasons.push(
          `${plural(component.legacyInstances, 'use')} in ${plural(component.legacyFiles, 'file')}`,
        );
      }
      if (component.flags.length)
        reasons.push(`${plural(component.flags.length, 'style override')} to review`);
      if (!component.owner) reasons.push('No owner assigned');
      const evidence = workEvidence.get(component.name);
      const pass = evidence ? workPasses.get(component.name) : undefined;
      return {
        name: component.name,
        isComponent: component.isComponent,
        status: component.status,
        statusLabel: component.statusLabel,
        owner: component.owner,
        workItem: component.workItem,
        prs: component.prs,
        blocked: component.blocked,
        regression: component.regression,
        awaitingVerification: component.awaitingVerification,
        inProgress: component.inProgress,
        migration: component.migration,
        workTypes: [
          ...(component.legacyInstances ? ['import-migration'] : []),
          ...(component.flags.length ? ['override-review'] : []),
          ...(component.awaitingVerification ? ['visual-verification'] : []),
          ...(component.blocked ? ['environment-blocker'] : []),
        ],
        reasons,
        evidence,
        pass: pass ? { note: pass.note, active: pass.evidence === evidence } : undefined,
      };
    });

  const prList = [...pullRequests.values()].map((pr) => ({
    ...pr,
    components: components
      .filter((component) => component.prs.some((linked) => linked.number === pr.number))
      .map((component) => component.name),
  }));
  const prGroups = {
    inProgress: prList.filter((pr) => OPEN_PR.has(pr.status)),
    closedUnmerged: prList.filter((pr) => pr.status === 'closed-unmerged'),
    merged: prList.filter((pr) => pr.status === 'merged'),
    unlinked: prList.filter((pr) => !linkedNumbers.has(pr.number) && pr.status !== 'merged'),
  };
  const annotated = suggestions.map((suggestion) => ({
    ...suggestion,
    stale: scan ? isStale(suggestion, blobs) : false,
  }));

  const colorFindings = [];
  for (const [path, findings] of Object.entries(scan?.findings ?? {})) {
    for (const color of findings.colors) colorFindings.push({ path, ...color });
  }
  colorFindings.sort(byPath);
  const versions = versionSummary(scan?.installed, documented);

  return {
    repo,
    manifest: {
      exists: manifestInfo.exists,
      path: manifestInfo.path,
      modified: manifestInfo.modified,
      errors: manifestInfo.errors,
      portal: manifest.portal,
      targetBranch: manifest.targetBranch,
      definitionOfDone: manifest.definitionOfDone,
      prLabel: manifest.prLabel,
      scope: manifest.scope,
      preview: manifest.preview ?? {},
    },
    freshness: {
      code: scan
        ? {
            commit: scan.commit,
            shortCommit: scan.commit.slice(0, 7),
            commitDate: scan.commitDate,
            ref: scan.ref,
            scannedAt: scan.scannedAt,
            checkedAt: scan.checkedAt ?? scan.scannedAt,
            stale: Boolean(scanError),
            filesScanned: scan.files.length,
          }
        : { stale: true, error: scanError ?? 'Not scanned yet.' },
      prs: prs
        ? {
            available: prs.available,
            checkedAt: prs.checkedAt,
            stale: Boolean(prs.stale),
            error: prs.error,
            errors: prs.errors ?? [],
          }
        : { available: false, error: 'Not checked yet.', errors: [] },
    },
    warnings,
    totals: {
      tracked: tracked.length,
      done,
      percentDone: tracked.length ? Math.round((done / tracked.length) * 100) : 0,
      awaitingVerification: count((component) => component.awaitingVerification),
      inProgress: count(
        (component) => component.inProgress && !component.done && !component.awaitingVerification,
      ),
      remaining: count((component) => component.status === 'remaining'),
      partial: count((component) => component.status === 'partial'),
      needsReview: count((component) => component.status === 'needs-review'),
      exceptions: count((component) => component.status === 'exception'),
      blocked: count((component) => component.blocked),
      regressions: count((component) => component.regression),
      coreaiInstances,
      legacyInstances,
      percentInstances:
        coreaiInstances + legacyInstances
          ? Math.round((coreaiInstances / (coreaiInstances + legacyInstances)) * 100)
          : 0,
      notAssessed: scan?.notAssessed?.length ?? 0,
    },
    components,
    queue,
    pullRequests: prGroups,
    decisions: {
      exceptions: manifest.exceptions.map((exception) => ({
        ...exception,
        overdue: Boolean(exception.reviewBy && exception.reviewBy < today),
      })),
      mappings: Object.entries(manifest.mappings)
        .map(([custom, mapping]) => ({ custom, ...mapping }))
        .sort((a, b) => compareText(a.custom, b.custom)),
      suggestions: {
        pending: annotated.filter((suggestion) => suggestion.status === 'pending'),
        resolved: annotated.filter((suggestion) => suggestion.status !== 'pending').slice(-20),
      },
    },
    notAssessed: scan?.notAssessed ?? [],
    stylingRisks: { total: colorFindings.length, items: colorFindings.slice(0, 200) },
    packageRename: renames.length
      ? {
          from: LEGACY_PACKAGE,
          to: COREAI_PACKAGE,
          uses: renames.length,
          files: fileCount(renames),
          items: [...renames].sort(byPath).slice(0, 200),
        }
      : undefined,
    versions,
    upgrade: upgradeAvailability({
      versions,
      latest,
      codeStale,
      manifestErrors: manifestInfo.errors,
      request: upgradeRequest,
      now,
    }),
    patterns: buildPatterns({
      scan,
      catalog: patternCatalog,
      requests: patternRequests,
      audits: patternAudits,
      reviews: manifest.patternReviews ?? [],
      codeStale,
    }),
    history: history.map((snapshot) => ({
      commit: snapshot.commit.slice(0, 7),
      commitDate: snapshot.commitDate,
      percentDone: snapshot.percentDone,
      done: snapshot.done,
      tracked: snapshot.tracked,
    })),
  };
}

/** Snapshot stored after each newly scanned commit; used for trends and regressions. */
export function snapshotFromReport(report) {
  return {
    commit: report.freshness.code.commit,
    commitDate: report.freshness.code.commitDate,
    done: report.totals.done,
    tracked: report.totals.tracked,
    percentDone: report.totals.percentDone,
    statuses: Object.fromEntries(
      report.components
        .filter((component) => component.status !== 'not-found')
        .map((component) => [component.name, component.status]),
    ),
  };
}

export function statusReportMarkdown(report) {
  const activeQueue = report.queue.filter((item) => !item.pass?.active);
  const passedCount = report.queue.length - activeQueue.length;
  const { totals, freshness, versions } = report;
  const lines = [
    `# CoreAI migration status: ${report.manifest.portal}`,
    '',
    `**${totals.done} of ${totals.tracked} components complete (${totals.percentDone}%).** ` +
      `${totals.percentInstances}% of component uses come from CoreAI.`,
    '',
    `- Code scanned: \`${freshness.code.shortCommit ?? 'not scanned'}\` on ${freshness.code.ref ?? 'unknown branch'}` +
      (freshness.code.stale ? ' (stale)' : ''),
    `- PR status checked: ${freshness.prs.checkedAt ?? 'never'}` +
      (freshness.prs.available ? '' : ` (unavailable: ${freshness.prs.error})`),
    `- Definition of done: ${report.manifest.definitionOfDone}`,
    `- CoreAI package: ${versions.installed.join(', ') || 'not installed'}` +
      (versions.documented ? ` (documented ${versions.documented})` : ''),
    '',
    '| Status | Count |',
    '| --- | --- |',
    `| Complete | ${totals.done} |`,
    `| Awaiting verification | ${totals.awaitingVerification} |`,
    `| In progress | ${totals.inProgress} |`,
    `| Partially migrated | ${totals.partial} |`,
    `| Not started | ${totals.remaining} |`,
    `| Needs review | ${totals.needsReview} |`,
    `| Blocked | ${totals.blocked} |`,
    `| Regressions | ${totals.regressions} |`,
    '',
    '## Next up',
    '',
    ...(report.packageRename
      ? [
          `- **Repository-wide:** rename ${report.packageRename.uses} ${report.packageRename.uses === 1 ? 'import' : 'imports'} of \`${report.packageRename.from}\` in ${report.packageRename.files} ${report.packageRename.files === 1 ? 'file' : 'files'} to \`${report.packageRename.to}\`. They already resolve to CoreAI through an npm alias.`,
          '',
        ]
      : []),
    ...(activeQueue.length
      ? activeQueue
          .slice(0, 10)
          .map(
            (item, index) =>
              `${index + 1}. **${item.name}**: ${item.reasons.join('; ') || item.statusLabel}`,
          )
      : [passedCount ? 'No active recommendations.' : 'Nothing remaining in the tracked scope.']),
    ...(passedCount
      ? ['', `${plural(passedCount, 'recommendation')} passed, not marked complete.`]
      : []),
    '',
    '## Pull requests in progress',
    '',
    ...(report.pullRequests.inProgress.length
      ? report.pullRequests.inProgress.map(
          (pr) =>
            `- [#${pr.number}](${pr.url}) ${pr.title} (${pr.status}, checks ${pr.checks.state})`,
        )
      : ['None.']),
  ];
  if (report.pullRequests.closedUnmerged.length) {
    lines.push(
      '',
      '## Closed without merging',
      '',
      ...report.pullRequests.closedUnmerged.map((pr) => `- [#${pr.number}](${pr.url}) ${pr.title}`),
    );
  }

  if (report.warnings.length) {
    lines.push('', '## Warnings', '', ...report.warnings.map((warning) => `- ${warning}`));
  }
  return `${lines.join('\n')}\n`;
}

export function componentDetails(report, name) {
  const requested = typeof name === 'string' ? name.trim() : '';
  if (!requested) throw new Error('Provide a component name.');
  if (!report.components.length) {
    throw new Error('No component inventory is available. Refresh the dashboard first.');
  }
  const lower = requested.toLowerCase();
  const component =
    report.components.find((item) => item.name.toLowerCase() === lower) ??
    report.components.find((item) => item.parts?.some((part) => part.name.toLowerCase() === lower));
  if (!component) throw new Error(`${requested} is not in the scanned component inventory.`);
  return {
    component,
    matchedPart: component.name.toLowerCase() === lower ? undefined : requested,
    freshness: { code: report.freshness.code, prs: report.freshness.prs },
    analysisLimits:
      'The scan reports observed imports, JSX locations, and style override signals. It does not infer runtime dependencies or predict behavior changes.',
  };
}
