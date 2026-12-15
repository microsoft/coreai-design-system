// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { normalizeManifest } from '../extensions/coreai-migration/lib/manifest.mjs';
import { auditBrief } from '../extensions/coreai-migration/lib/migrations.mjs';
import {
  buildReport,
  componentDetails,
  statusReportMarkdown,
} from '../extensions/coreai-migration/lib/report.mjs';
import { createMigrationService } from '../extensions/coreai-migration/lib/service.mjs';
import { createStore } from '../extensions/coreai-migration/lib/store.mjs';

const defaults = { defaultBranch: 'main', portal: 'fixture' };
const manifestOf = (raw = {}) =>
  normalizeManifest({ version: 1, targetBranch: 'main', ...raw }, defaults);

const scan = {
  commit: 'a'.repeat(40),
  commitDate: '2026-01-01T00:00:00Z',
  ref: 'origin/main',
  scannedAt: '2026-01-01T00:00:00Z',
  files: [
    { path: 'src/a.tsx', blob: 'blob-a' },
    { path: 'src/b.tsx', blob: 'blob-b' },
    { path: 'src/c.css', blob: 'blob-c' },
  ],
  findings: {
    'src/a.tsx': {
      usages: [
        { family: 'Accordion', kind: 'fluent-direct', line: 3, via: 'jsx' },
        { family: 'AccordionItem', kind: 'fluent-direct', line: 4, via: 'jsx' },
        { family: 'Button', kind: 'coreai', line: 5, via: 'jsx', styled: ['className'] },
        { family: 'Styling and utility imports', kind: 'fluent-direct', line: 1, via: 'import' },
      ],
      selectors: [],
    },
    'src/b.tsx': {
      usages: [
        { family: 'Button', kind: 'coreai', line: 2, via: 'jsx' },
        { family: 'Card', kind: 'legacy-coreai', line: 3, via: 'jsx' },
      ],
      selectors: [],
    },
    'src/c.css': {
      usages: [],
      selectors: [{ line: 1, family: 'AccordionHeader', selector: '.fui-AccordionHeader__button' }],
    },
  },
  legacyDeclarations: { '': true },
  installed: { '@coreai-ds/react-components': ['0.12.1'] },
  notAssessed: [],
};

const prs = {
  available: true,
  checkedAt: '2026-01-01T00:00:00Z',
  pullRequests: [
    { number: 7, title: 'Accordion', url: 'u7', status: 'draft', declares: ['Accordion'] },
    { number: 8, title: 'Old', url: 'u8', status: 'merged', declares: ['Accordion'] },
    { number: 9, title: 'Button', url: 'u9', status: 'open', declares: [] },
  ],
};

function report(raw, overrides = {}) {
  const info = manifestOf(raw);
  return buildReport({
    repo: { root: '/repo', name: 'fixture' },
    manifest: info.manifest,
    manifestInfo: { ...info, exists: true },
    scan,
    prs,
    ...overrides,
  });
}

test('lists components still using Fluent, grouping parts and skipping non-component imports', () => {
  const result = report();
  assert.deepEqual(
    result.fluent.map((row) => [row.name, row.parts, row.count, row.files]),
    [['Accordion', ['AccordionItem'], 2, 1]],
  );
  assert.equal(result.fluent[0].locations[0].label, 'Fluent UI v9');
  assert.equal(result.totals.fluentComponents, 1);
  assert.equal(result.totals.fluentUses, 2);
  // The aliased retired package counts as CoreAI, so Card isn't listed.
  assert.ok(!result.fluent.some((row) => row.name === 'Card'));
  assert.equal(result.totals.percentCoreai, 60);
});

test('lists style overrides from component props and .fui-* selectors', () => {
  const result = report();
  assert.deepEqual(
    result.overrides.map((row) => [row.name, row.locations.map((item) => item.label)]),
    [
      ['Accordion', ['.fui-AccordionHeader__button selector']],
      ['Button', ['className on <Button>']],
    ],
  );
});

test('links only open PRs, from the manifest or a CoreAI-Migration line', () => {
  const result = report({ components: { Button: { prs: [9] } } });
  assert.deepEqual(
    result.fluent.find((row) => row.name === 'Accordion').prs.map((pr) => pr.number),
    [7],
  );
  assert.deepEqual(
    result.overrides.find((row) => row.name === 'Button').prs.map((pr) => pr.number),
    [9],
  );
  assert.equal(result.totals.openPrs, 2);
});

test('ignored rows move to the ignored list and stop counting', () => {
  const baseline = report().overrides.find((row) => row.name === 'Button').evidence;
  const result = report({
    ignored: [
      { component: 'Button', type: 'override', reason: 'Brand spacing', evidence: baseline },
    ],
  });
  assert.deepEqual(
    result.overrides.map((row) => row.name),
    ['Accordion'],
  );
  assert.deepEqual(
    result.ignored.map((row) => [row.name, row.type, row.ignored.reason]),
    [['Button', 'override', 'Brand spacing']],
  );
  assert.equal(result.totals.overrides, 1);
  assert.equal(result.totals.ignored, 1);
});

test('resurfaces an ignored finding when one of its evidence files changes', () => {
  const baseline = report().overrides.find((row) => row.name === 'Button').evidence;
  const changedScan = structuredClone(scan);
  changedScan.files.find((file) => file.path === 'src/a.tsx').blob = 'updated-blob-a';
  const result = report(
    {
      ignored: [
        { component: 'Button', type: 'override', reason: 'Brand spacing', evidence: baseline },
      ],
    },
    { scan: changedScan },
  );
  const button = result.overrides.find((row) => row.name === 'Button');
  assert.equal(button.ignored, undefined);
  assert.deepEqual(button.resurfaced, {
    reason: 'Brand spacing',
    by: undefined,
    date: undefined,
    baselineMissing: false,
    changedFiles: ['src/a.tsx'],
  });
  assert.equal(result.totals.ignored, 0);
  assert.match(
    statusReportMarkdown(result),
    /previously ignored: Brand spacing; evidence changed in src\/a\.tsx/,
  );
});

test('surfaces legacy ignore decisions without an evidence baseline for review', () => {
  const result = report({
    ignored: [{ component: 'Button', type: 'override', reason: 'Brand spacing' }],
  });
  const button = result.overrides.find((row) => row.name === 'Button');
  assert.equal(button.ignored, undefined);
  assert.equal(button.resurfaced.baselineMissing, true);
  assert.deepEqual(button.resurfaced.changedFiles, []);
});

test('rejects invalid or duplicate ignore entries', () => {
  const { manifest, errors } = manifestOf({
    ignored: [
      { component: 'Button', type: 'override', reason: 'ok' },
      { component: 'Button', type: 'override', reason: 'dup' },
      { component: 'Card', type: 'other', reason: 'bad type' },
      { component: 'Menu', type: 'fluent' },
    ],
  });
  assert.equal(manifest.ignored.length, 1);
  assert.equal(errors.length, 3);
});

test('finds a component by its name or one of its parts', () => {
  const result = report();
  const details = componentDetails(result, 'accordionitem');
  assert.equal(details.component, 'Accordion');
  assert.equal(details.fluent.count, 2);
  assert.equal(details.overrides.count, 1);
  assert.equal(componentDetails(result, 'Dialog').found, false);
});

test('the import audit brief includes source evidence and requires approval before editing', () => {
  const row = report().fluent[0];
  const brief = auditBrief({
    row,
    manifest: { prLabel: 'coreai-migration' },
    code: { commit: scan.commit, ref: 'origin/main' },
    requestedBy: 'Test',
    skillsDir: '/skills',
  });
  assert.match(
    brief,
    /Audit the direct Fluent UI imports of Accordion and its parts \(AccordionItem\)/,
  );
  assert.match(brief, /src\/a\.tsx:3 \(Fluent UI v9\)/);
  assert.match(brief, /Do not edit files in the audit.*use ask_user/);
  assert.match(brief, /Don't commit, push, or open a pull request until asked/);
  assert.match(brief, /Group repeated locations when they share one root cause or one change/);
  assert.match(brief, /Sort the table from highest to lowest priority/);
  assert.match(brief, /documented alignment gap or concrete risk/);
  assert.match(brief, new RegExp(`current-state screenshot at commit ${scan.commit}`));
  assert.match(brief, /never sign in, use real credentials, or show customer data/);
  assert.match(
    brief,
    /"Fix now".*"Design review first".*"Keep as is".*"Defer".*"Need more evidence"/,
  );
  assert.match(brief, /Apply only groups explicitly marked "Fix now"/);
  assert.match(brief, /CoreAI-Migration: Accordion/);
  assert.match(brief, /Started from: CoreAI migration dashboard/);
});

test('ignoring and restoring write the manifest and preserve unknown fields', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'coreai-migration-ignore-'));
  const cacheRoot = await mkdtemp(path.join(tmpdir(), 'coreai-migration-cache-'));
  t.after(() => Promise.all([rm(root, { recursive: true }), rm(cacheRoot, { recursive: true })]));
  execFileSync('git', ['init', '--quiet', '--initial-branch=main'], { cwd: root });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: root });
  const store = createStore(root, cacheRoot);
  await store.write('scan-latest.json', scan);
  await store.write('prs-latest.json', prs);
  const { mkdir, writeFile } = await import('node:fs/promises');
  await mkdir(path.join(root, '.github'));
  await writeFile(
    path.join(root, '.github/coreai-migration.json'),
    JSON.stringify({ version: 1, targetBranch: 'main', custom: { keep: true } }),
  );
  const service = createMigrationService(root, { store });

  await assert.rejects(
    service.ignore({ component: 'Button', type: 'override', reason: ' ' }),
    /reason/,
  );
  const ignored = await service.ignore({
    component: 'Button',
    type: 'override',
    reason: 'Brand spacing',
  });
  assert.deepEqual(
    ignored.ignored.map((row) => row.name),
    ['Button'],
  );
  const saved = JSON.parse(
    await readFile(path.join(root, '.github/coreai-migration.json'), 'utf8'),
  );
  assert.deepEqual(saved.custom, { keep: true });
  assert.equal(saved.ignored[0].by, 'Test');
  assert.match(saved.ignored[0].evidence.fingerprint, /^[a-f0-9]{64}$/);
  assert.deepEqual(saved.ignored[0].evidence.files, [{ path: 'src/a.tsx', blob: 'blob-a' }]);

  const updatedScan = structuredClone(scan);
  updatedScan.files.find((file) => file.path === 'src/a.tsx').blob = 'updated-blob-a';
  await store.write('scan-latest.json', updatedScan);
  const resurfaced = await service.report();
  assert.ok(resurfaced.overrides.find((row) => row.name === 'Button').resurfaced);
  const cleared = await service.restore({ component: 'Button', type: 'override' });
  assert.equal(cleared.ignored.length, 0);
  assert.ok(cleared.overrides.some((row) => row.name === 'Button'));
  await service.ignore({
    component: 'Button',
    type: 'override',
    reason: 'Still intentional',
  });
  const restored = await service.restore({ component: 'Button', type: 'override' });
  assert.equal(restored.ignored.length, 0);
  assert.ok(restored.overrides.some((row) => row.name === 'Button'));

  const sent = [];
  await service.audit({ component: 'Button', type: 'override' }, async (prompt) =>
    sent.push(prompt),
  );
  assert.equal(sent.length, 1);
  assert.match(sent[0], /requested a read-only audit of Button.*They have not approved changes/);
  assert.match(sent[0], /<<<MIGRATION_BRIEF\nAudit the style overrides on Button/);
  assert.match(sent[0], /A className alone is not a problem/);
  assert.match(sent[0], /Report in this chat/);
  assert.match(sent[0], /Recommended fix.*Optional cleanup.*Keep as is.*Unknown/);
});
