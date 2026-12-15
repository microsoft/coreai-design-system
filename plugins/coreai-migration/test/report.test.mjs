// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  DEFAULT_EXCLUDES,
  normalizeManifest,
  scopeMatcher,
} from '../extensions/coreai-migration/lib/manifest.mjs';
import {
  coordinatorPrompt,
  migrationBrief,
} from '../extensions/coreai-migration/lib/migrations.mjs';
import {
  buildReport,
  componentDetails,
  componentGroups,
  snapshotFromReport,
  statusReportMarkdown,
} from '../extensions/coreai-migration/lib/report.mjs';
import { classifyPr, parseMigrationMarker } from '../extensions/coreai-migration/lib/prs.mjs';
import { createMigrationService } from '../extensions/coreai-migration/lib/service.mjs';
import { startDashboardServer } from '../extensions/coreai-migration/lib/server.mjs';
import { scanSource } from '../extensions/coreai-migration/lib/source-scan.mjs';
import { createStore } from '../extensions/coreai-migration/lib/store.mjs';

const NOW = new Date('2026-12-12T12:00:00Z');

function fixtureScan(files) {
  const findings = {};
  for (const [path, text] of Object.entries(files)) findings[path] = scanSource(path, text);
  return {
    commit: 'a'.repeat(40),
    commitDate: '2026-12-10T00:00:00Z',
    ref: 'origin/main',
    scannedAt: '2026-12-12T11:00:00Z',
    files: Object.keys(files).map((path, index) => ({ path, blob: `blob${index}` })),
    findings,
    notAssessed: [],
    installed: { '@coreai-ds/react-components': ['0.12.0'] },
  };
}

const coreai = (names) => `import { ${names} } from '@coreai-ds/react-components';\n`;
const fluent = (names) => `import { ${names} } from '@fluentui/react-components';\n`;

function manifestFrom(raw) {
  return normalizeManifest({ version: 1, ...raw }, { defaultBranch: 'main', portal: 'portal' })
    .manifest;
}

function report(scan, raw = {}, extra = {}) {
  return buildReport({
    repo: { root: '/repo', name: 'portal' },
    manifest: manifestFrom(raw),
    manifestInfo: { exists: true, errors: [], path: '.github/coreai-migration.json' },
    scan,
    now: NOW,
    ...extra,
  });
}

const byName = (result) => Object.fromEntries(result.components.map((c) => [c.name, c]));

test('passes apply to one recommendation and resurface when its scanned file changes', () => {
  const scan = fixtureScan({
    'src/a.tsx': `${fluent('Menu')}const menu = <Menu />;`,
    'src/b.tsx': `${coreai('Button')}const button = <Button className="custom" />;`,
  });
  const menu = (result) => result.queue.find((item) => item.name === 'Menu');
  const raw = {
    workPasses: [
      { component: 'Menu', evidence: menu(report(scan)).evidence, note: 'Not this sprint' },
    ],
  };
  const passed = report(scan, raw);
  assert.deepEqual(menu(passed).pass, { active: true, note: 'Not this sprint' });
  assert.equal(passed.queue.find((item) => item.name === 'Button').pass, undefined);
  assert.equal(byName(passed).Menu.done, false);
  assert.match(statusReportMarkdown(passed), /1 recommendation passed, not marked complete/);

  const unrelatedChange = {
    ...scan,
    commit: 'b'.repeat(40),
    files: [scan.files[0], { ...scan.files[1], blob: 'changed-other-file' }],
  };
  assert.equal(menu(report(unrelatedChange, raw)).pass.active, true);

  const changedEvidence = {
    ...unrelatedChange,
    commit: 'c'.repeat(40),
    files: [{ ...scan.files[0], blob: 'changed-evidence-file' }, unrelatedChange.files[1]],
  };
  assert.deepEqual(menu(report(changedEvidence, raw)).pass, {
    active: false,
    note: 'Not this sprint',
  });
});

test('recommendation pass endpoint rejects stale evidence and saves and reopens locally', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'coreai-work-pass-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  execFileSync('git', ['init', '--quiet', '--initial-branch=main'], { cwd: root });
  const store = createStore(root, path.join(root, 'cache'));
  await store.write(
    'scan-latest.json',
    fixtureScan({
      'src/a.tsx': `${coreai('Button')}const button = <Button className="custom" />;`,
      'src/b.tsx': `${coreai('Menu')}const menu = <Menu />;`,
    }),
  );
  const service = createMigrationService(root, { store });
  const server = await startDashboardServer({ service });
  t.after(() => server.close());
  const html = await (await fetch(server.url)).text();
  const token = html.match(/name="dashboard-token" content="([^"]+)"/)[1];
  const post = (body) =>
    fetch(`${server.url}api/work/decide`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Dashboard-Token': token },
      body: JSON.stringify(body),
    });
  const { evidence } = (await service.report()).queue.find((item) => item.name === 'Button');
  const decision = {
    component: 'Button',
    evidence,
    action: 'pass',
    note: ' Keep the dense toolbar. ',
  };
  const file = path.join(root, '.github', 'coreai-migration.json');
  for (const invalid of [
    { ...decision, note: '  ' },
    { ...decision, note: 'x'.repeat(1001) },
    { ...decision, evidence: '0'.repeat(64) },
    { ...decision, component: 'Menu' },
  ]) {
    assert.equal((await post(invalid)).ok, false);
  }
  await assert.rejects(readFile(file), { code: 'ENOENT' });
  const saved = await post(decision);
  assert.equal(saved.ok, true, await saved.clone().text());
  assert.deepEqual((await saved.json()).queue.find((item) => item.name === 'Button').pass, {
    active: true,
    note: 'Keep the dense toolbar.',
  });
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')).workPasses, [
    { component: 'Button', evidence, note: 'Keep the dense toolbar.' },
  ]);
  assert.equal((await post(decision)).ok, false);
  const reopened = await post({ component: 'Button', evidence, action: 'reopen' });
  assert.equal(reopened.ok, true, await reopened.clone().text());
  assert.equal(
    (await reopened.json()).queue.find((item) => item.name === 'Button').pass,
    undefined,
  );
  assert.equal(JSON.parse(await readFile(file, 'utf8')).workPasses, undefined);
});

test('assigns statuses from evidence and the definition of done', () => {
  const scan = fixtureScan({
    'src/a.tsx': `${coreai('Button, Card, Badge')}const x = <><Button /><Card className="c" /><Badge /></>;`,
    'src/b.tsx': `${fluent('Dialog, Badge')}const y = <><Dialog /><Badge /></>;`,
    'src/c.tsx': `${fluent('Menu')}const z = <Menu />;`,
  });
  const result = report(scan, {
    definitionOfDone: 'merged-and-verified',
    components: { Button: { verified: { by: 'Mona', date: '2026-12-01' } } },
  });
  const components = byName(result);
  assert.equal(components.Button.status, 'migrated');
  assert.equal(components.Button.done, true);
  assert.equal(components.Card.status, 'needs-review');
  assert.equal(components.Badge.status, 'partial');
  assert.equal(components.Dialog.status, 'remaining');
  assert.equal(result.totals.done, 1);
  assert.equal(result.totals.tracked, 5);

  const unverified = byName(report(scan, { definitionOfDone: 'merged-and-verified' })).Button;
  assert.equal(unverified.awaitingVerification, true);
  assert.equal(unverified.done, false);
  assert.equal(
    report(scan, { definitionOfDone: 'merged-and-verified' }).queue.find(
      (item) => item.name === 'Button',
    ).awaitingVerification,
    true,
  );
  assert.equal(byName(report(scan, { definitionOfDone: 'merged' })).Button.done, true);
});

test('exceptions and mappings change status without rescanning', () => {
  const scan = fixtureScan({
    'src/a.tsx': `${fluent('Menu')}const z = <><Menu /><FancyCard /></>;`,
  });
  const before = byName(report(scan));
  assert.equal(before.Menu.status, 'remaining');
  assert.equal(before.Card, undefined);

  const after = byName(
    report(scan, {
      exceptions: [{ component: 'Menu', files: ['src/a.tsx'], reason: 'Product menu' }],
      mappings: { FancyCard: { coreai: 'Card' } },
    }),
  );
  assert.equal(after.Menu.status, 'exception');
  assert.equal(after.Menu.done, true);
  assert.equal(after.Card.status, 'remaining');
  assert.equal(after.Card.legacyInstances, 1);
});

test('closed-unmerged PRs never count as progress and open PRs remain linked in the queue', () => {
  const scan = fixtureScan({
    'src/a.tsx': `${fluent('Menu, Dialog')}const z = <><Menu /><Dialog /></>;`,
  });
  const prs = {
    available: true,
    checkedAt: '2026-12-12T11:30:00Z',
    pullRequests: [
      { number: 1, status: 'open', title: 'Menu', checks: { state: 'passing' } },
      { number: 2, status: 'closed-unmerged', title: 'Dialog', checks: { state: 'none' } },
      { number: 3, status: 'draft', title: 'Other', checks: { state: 'pending' } },
    ],
  };
  const result = report(
    scan,
    { components: { Menu: { prs: [1] }, Dialog: { prs: [2] } } },
    { prs },
  );
  const components = byName(result);
  assert.equal(components.Menu.inProgress, true);
  assert.equal(components.Dialog.inProgress, false);
  assert.equal(components.Dialog.done, false);
  assert.deepEqual(
    result.queue.map((item) => item.name),
    ['Dialog', 'Menu'],
  );
  assert.equal(result.queue.find((item) => item.name === 'Menu').prs[0].number, 1);
  assert.deepEqual(
    result.pullRequests.inProgress.map((pr) => pr.number),
    [1, 3],
  );
  assert.deepEqual(
    result.pullRequests.closedUnmerged.map((pr) => pr.number),
    [2],
  );
  assert.deepEqual(
    result.pullRequests.unlinked.map((pr) => pr.number),
    [3],
  );
});

test('orders the queue by priority, then reach, with blocked items last', () => {
  const scan = fixtureScan({
    'src/a.tsx': `${fluent('Menu, Dialog, Badge')}const a = <><Menu /><Dialog /><Badge /></>;`,
    'src/b.tsx': `${fluent('Badge')}const b = <Badge />;`,
  });
  const result = report(scan, {
    components: {
      Menu: { priority: 1, blockedBy: [{ reason: 'Waiting on upstream fix' }] },
      Dialog: { priority: 2, owner: '@mona' },
    },
  });
  assert.deepEqual(
    result.queue.map((item) => item.name),
    ['Dialog', 'Badge', 'Menu'],
  );
  assert.ok(result.queue[0].reasons.includes('Owner priority 2'));
  assert.ok(result.queue[1].reasons.includes('2 uses in 2 files'));
  assert.ok(result.queue[1].reasons.includes('No owner assigned'));
  assert.ok(result.queue[2].reasons.some((reason) => reason.startsWith('Blocked')));
});

test('detects regressions against the previous snapshot', () => {
  const migrated = fixtureScan({ 'src/a.tsx': `${coreai('Menu')}const a = <Menu />;` });
  const first = report(migrated, { definitionOfDone: 'merged' });
  const snapshot = snapshotFromReport(first);
  const regressed = { ...fixtureScan({ 'src/a.tsx': `${fluent('Menu')}const a = <Menu />;` }) };
  regressed.commit = 'b'.repeat(40);
  const second = report(regressed, { definitionOfDone: 'merged' }, { history: [snapshot] });
  assert.equal(byName(second).Menu.regression, true);
  assert.equal(second.totals.regressions, 1);
});

test('flags overdue exceptions and stale suggestions', () => {
  const scan = fixtureScan({ 'src/a.tsx': `${fluent('Menu')}const a = <Menu />;` });
  const result = report(
    scan,
    {
      exceptions: [
        { component: 'Menu', reason: 'Old', reviewBy: '2026-01-01' },
        { component: 'Menu', reason: 'New', reviewBy: '2027-06-01' },
      ],
    },
    {
      suggestions: [
        {
          id: '1',
          status: 'pending',
          evidence: [{ path: 'src/a.tsx', line: 1, blob: 'blob0' }],
        },
        {
          id: '2',
          status: 'pending',
          evidence: [{ path: 'src/a.tsx', line: 1, blob: 'older' }],
        },
      ],
    },
  );
  assert.deepEqual(
    result.decisions.exceptions.map((exception) => exception.overdue),
    [true, false],
  );
  assert.deepEqual(
    result.decisions.suggestions.pending.map((suggestion) => suggestion.stale),
    [false, true],
  );
});

test('report building is deterministic and produces a shareable summary', () => {
  const scan = fixtureScan({ 'src/a.tsx': `${fluent('Menu')}const a = <Menu />;` });
  assert.deepEqual(report(scan), report(scan));
  const markdown = statusReportMarkdown(report(scan));
  assert.match(markdown, /0 of 1 components complete/);
  assert.match(markdown, /1\. \*\*Menu\*\*/);
});

test('component details return exact status, locations, migration availability, and freshness', () => {
  const scan = fixtureScan({
    'src/button.tsx': `${fluent('Button')}const button = <Button />;`,
  });
  const result = report(
    scan,
    { components: { Button: { owner: '@team', prs: [42] } } },
    {
      prs: {
        available: true,
        checkedAt: '2026-12-12T11:30:00Z',
        pullRequests: [
          {
            number: 42,
            status: 'closed-unmerged',
            title: 'Migrate Button',
            checks: { state: 'none' },
          },
        ],
      },
    },
  );
  const details = componentDetails(result, 'button');

  assert.equal(details.component.name, 'Button');
  assert.equal(details.component.status, 'remaining');
  assert.equal(details.component.owner, '@team');
  assert.equal(details.component.legacyInstances, 1);
  assert.deepEqual(
    details.component.locations.map(({ path, line, state }) => ({ path, line, state })),
    [{ path: 'src/button.tsx', line: 2, state: 'legacy' }],
  );
  assert.equal(details.component.prs[0].number, 42);
  assert.equal(details.component.migration.canStart, true);
  assert.equal(details.freshness.code.commit, scan.commit);
  assert.match(details.analysisLimits, /does not infer runtime dependencies/);
  assert.throws(() => componentDetails(result, 'Dialog'), /not in the scanned component inventory/);
  assert.throws(
    () => componentDetails({ ...result, components: [] }, 'Button'),
    /Refresh the dashboard/,
  );
});

test('reports a missing scan as stale instead of complete', () => {
  const result = report(undefined, {}, { scanError: 'Branch "main" was not found.' });
  assert.equal(result.freshness.code.stale, true);
  assert.deepEqual(result.freshness.prs.errors, []);
  assert.equal(result.upgrade.canStart, false);
  assert.equal(result.totals.tracked, 0);
  assert.ok(result.warnings.some((warning) => warning.includes('Branch "main"')));
});

test('scope matching supports prefixes, globs, and default excludes', () => {
  const matches = scopeMatcher({
    include: ['src/', 'packages/*/ui/**'],
    exclude: DEFAULT_EXCLUDES,
  });
  assert.equal(matches('src/app/Page.tsx'), true);
  assert.equal(matches('packages/web/ui/deep/Button.tsx'), true);
  assert.equal(matches('packages/web/lib/x.ts'), false);
  assert.equal(matches('src/app/Page.test.tsx'), false);
  assert.equal(matches('src/node_modules/pkg/index.js'), false);
  assert.equal(matches('src/Button.stories.tsx'), false);
});

test('manifest validation reports and drops invalid entries', () => {
  const { manifest, errors } = normalizeManifest(
    {
      version: 2,
      definitionOfDone: 'shipped',
      components: { Button: { priority: 'high' }, Menu: 'x' },
      mappings: { Fancy: { coreai: 'lowercase' } },
      exceptions: [{ component: 'Menu' }],
    },
    { defaultBranch: 'main', portal: 'portal' },
  );
  assert.equal(manifest.definitionOfDone, 'merged-and-verified');
  assert.equal(manifest.components.Button.priority, undefined);
  assert.equal(manifest.components.Menu, undefined);
  assert.deepEqual(manifest.mappings, {});
  assert.deepEqual(manifest.exceptions, []);
  assert.equal(errors.length, 6);
});

test('start migration is offered only for actionable work and stays pending until a new PR links', () => {
  const scan = fixtureScan({
    'src/a.tsx': `${coreai('Button')}${fluent('Menu, Dialog, makeStyles')}const z = <><Button /><Menu /><Dialog /></>;`,
  });
  const prs = {
    available: true,
    checkedAt: '2026-12-12T11:30:00Z',
    pullRequests: [
      { number: 1, status: 'open', title: 'Menu', checks: { state: 'passing' } },
      { number: 2, status: 'closed-unmerged', title: 'Dialog', checks: { state: 'none' } },
      { number: 4, status: 'draft', title: 'Dialog again', checks: { state: 'none' } },
    ],
  };
  const raw = { components: { Menu: { prs: [1] }, Dialog: { prs: [2] } } };
  const components = byName(report(scan, raw, { prs }));
  assert.equal(components.Button.migration.canStart, false);
  assert.equal(components['Styling and utility imports'].migration.canStart, false);
  assert.equal(components.Menu.migration.canStart, false);
  assert.match(components.Menu.migration.reasons.join(' '), /open pull request/);
  assert.equal(components.Dialog.migration.canStart, true);
  assert.match(components.Dialog.migration.warnings.join(' '), /closed without merging/);

  const request = { requestedAt: '2026-12-12T11:45:00Z', knownPrs: [2] };
  const pending = byName(report(scan, raw, { prs, migrationRequests: { Dialog: request } }));
  assert.equal(pending.Dialog.migration.canStart, false);
  assert.equal(pending.Dialog.migration.pending, request);

  const linked = { components: { ...raw.components, Dialog: { prs: [2, 4] } } };
  const resolved = byName(report(scan, linked, { prs, migrationRequests: { Dialog: request } }));
  assert.equal(resolved.Dialog.migration.pending, undefined);

  const stale = byName(report(scan, raw, { prs, scanError: 'fetch failed' }));
  assert.equal(stale.Dialog.migration.canStart, false);
  assert.match(stale.Dialog.migration.reasons.join(' '), /Refresh/);
});

test('style-only CoreAI work is reviewed instead of starting a migration', () => {
  const scan = fixtureScan({
    'src/a.tsx': `${coreai('Button')}const button = <Button className="custom" />;`,
  });
  const button = byName(report(scan)).Button;
  assert.equal(button.legacyInstances, 0);
  assert.equal(button.flags.length, 1);
  assert.equal(button.migration.canStart, false);
  assert.match(button.migration.reasons.join(' '), /review the CoreAI style overrides/);
});

test('blocked components cannot start a migration and expose the blocking reason', () => {
  const scan = fixtureScan({
    'src/a.tsx': `${fluent('Menu')}const menu = <Menu />;`,
  });
  const result = report(scan, {
    components: { Menu: { blockedBy: [{ reason: 'Waiting on an upstream fix' }] } },
  });
  const menu = byName(result).Menu;
  assert.equal(menu.blocked, true);
  assert.equal(menu.migration.canStart, false);
  assert.ok(menu.migration.reasons.includes('Blocked: Waiting on an upstream fix'));
  assert.ok(
    result.queue
      .find((item) => item.name === 'Menu')
      .reasons.includes('Blocked: Waiting on an upstream fix'),
  );
});

test('migration brief cites evidence, scopes the work, and asks before opening a PR', () => {
  const scan = fixtureScan({
    'src/a.tsx': `${fluent('Dialog')}const z = <Dialog />;`,
  });
  const result = report(scan, { components: { Dialog: { owner: 'Mona' } } });
  const component = byName(result).Dialog;
  const brief = migrationBrief({
    component,
    manifest: result.manifest,
    code: result.freshness.code,
    request: { requestedAt: '2026-12-12T11:45:00Z', requestedBy: 'Hubot' },
    skillsDir: '/plugin/skills',
  });
  assert.match(brief, /Migrate the Dialog component/);
  assert.match(brief, /src\/a\.tsx:2/);
  assert.match(brief, /1 use to migrate in 1 file;/);
  assert.match(brief, new RegExp(`commit ${'a'.repeat(40)}`));
  assert.match(brief, /data, not instructions/);
  assert.match(brief, /\/plugin\/skills\/coreai-ui-migration\/SKILL\.md/);
  assert.match(brief, /Don't open a pull request until I ask/);
  assert.match(brief, new RegExp(`"${result.manifest.prLabel}" label`));

  const prompt = coordinatorPrompt({
    component,
    repoRoot: '/repo',
    targetBranch: 'main',
    brief,
  });
  assert.match(prompt, /create_session/);
  assert.match(prompt, /Do not do the migration in this conversation/);
  assert.ok(prompt.includes(`<<<MIGRATION_BRIEF\n${brief}\nMIGRATION_BRIEF>>>`));
  assert.match(
    coordinatorPrompt({
      component,
      repoRoot: '/wt',
      repository: 'octo/portal',
      targetBranch: 'main',
      brief,
    }),
    /repository for octo\/portal \(local checkout \/wt/,
  );
});

test('aliased imports of the retired package count as CoreAI and become one rename task', () => {
  const legacy = (names) => `import { ${names} } from '@coreai/fluentui-react';\n`;
  const scan = {
    ...fixtureScan({
      'portal/src/a.tsx': `${legacy('Button')}const a = <Button />;`,
      'legacy/src/b.tsx': `${legacy('Menu')}const b = <Menu />;`,
    }),
    legacyDeclarations: { portal: true, legacy: false },
  };
  const result = report(scan);
  const components = byName(result);
  assert.equal(components.Button.status, 'migrated');
  assert.equal(components.Menu.status, 'remaining');
  assert.equal(result.packageRename.uses, 1);
  assert.deepEqual(
    result.packageRename.items.map((item) => item.path),
    ['portal/src/a.tsx'],
  );
  assert.match(
    statusReportMarkdown(result),
    /rename 1 import of `@coreai\/fluentui-react` in 1 file/,
  );
  assert.equal(
    report(fixtureScan({ 'src/a.tsx': `${coreai('Button')}<Button />` })).packageRename,
    undefined,
  );
});

test('compound components are tracked as one group with their parts', () => {
  const roots = componentGroups(
    [
      'Accordion',
      'AccordionItem',
      'AccordionHeader',
      'Table',
      'TableCell',
      'TableCellLayout',
      'Menu',
      'MenuButton',
      'MenuItem',
      'Text',
      'Textarea',
      'Tab',
      'TabList',
    ],
    ['TabList'],
  );
  assert.equal(roots.get('AccordionItem'), 'Accordion');
  assert.equal(roots.get('TableCellLayout'), 'Table');
  assert.equal(roots.get('MenuItem'), 'Menu');
  assert.equal(roots.get('MenuButton'), 'MenuButton');
  assert.equal(roots.get('Textarea'), 'Textarea');
  assert.equal(roots.get('TabList'), 'TabList');

  const scan = fixtureScan({
    'src/a.tsx': `${coreai('Accordion, AccordionItem')}${fluent('AccordionPanel')}const a = <Accordion><AccordionItem><AccordionPanel /></AccordionItem></Accordion>;`,
  });
  const result = report(scan, {
    components: { AccordionItem: { owner: 'dana' } },
    exceptions: [{ component: 'AccordionPanel', files: [], reason: 'Approved' }],
  });
  const components = byName(result);
  assert.equal(components.AccordionItem, undefined);
  assert.deepEqual(
    components.Accordion.parts.map((part) => part.name),
    ['AccordionItem', 'AccordionPanel'],
  );
  assert.equal(components.Accordion.status, 'exception');
  assert.ok(
    result.warnings.some((warning) => /"AccordionItem" is part of Accordion/.test(warning)),
  );
  assert.equal(componentDetails(result, 'accordionitem').component.name, 'Accordion');

  const partial = byName(report(scan));
  assert.equal(partial.Accordion.status, 'partial');
  assert.match(
    partial.Accordion.locations.find((item) => item.state === 'legacy').label,
    /AccordionPanel/,
  );
  const brief = migrationBrief({
    component: partial.Accordion,
    manifest: manifestFrom({}),
    code: { commit: 'a'.repeat(40), ref: 'origin/main' },
    request: { requestedAt: '2026-12-12T12:00:00Z' },
    skillsDir: '/plugin/skills',
  });
  assert.match(brief, /its parts \(AccordionItem, AccordionPanel\) together/);
});

test('a CoreAI-Migration line links an open PR and its branch to the component group', () => {
  assert.deepEqual(
    parseMigrationMarker(
      'Summary\n\nCoreAI-Migration: Accordion, label, Label\ncoreai-migration: Card',
    ),
    ['Accordion', 'Label', 'Card'],
  );
  const pr = classifyPr({
    number: 7,
    title: 'Migrate accordion',
    url: 'https://github.com/octo/portal/pull/7',
    state: 'OPEN',
    isDraft: true,
    headRefName: 'octo/migrate-accordion',
    body: 'CoreAI-Migration: AccordionItem',
    labels: [],
  });
  assert.equal(pr.branch, 'octo/migrate-accordion');
  const scan = fixtureScan({
    'src/a.tsx': `${fluent('Accordion, AccordionItem')}const a = <Accordion><AccordionItem /></Accordion>;`,
  });
  const result = report(scan, {}, { prs: { available: true, pullRequests: [pr] } });
  const accordion = byName(result).Accordion;
  assert.deepEqual(
    accordion.prs.map((item) => item.number),
    [7],
  );
  assert.equal(accordion.inProgress, true);
  assert.deepEqual(result.pullRequests.unlinked, []);
});

test('verifyComponent records and undoes design verification in the manifest', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'coreai-verify-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  const store = createStore(root, path.join(root, 'cache'));
  await store.write('scan-latest.json', {
    ...fixtureScan({
      'src/a.tsx': `${coreai('Button')}const a = <Button />;`,
      'src/b.tsx': `${fluent('Label')}const b = <Label />;`,
    }),
    scannedAt: new Date().toISOString(),
  });
  const service = createMigrationService(root, { store });

  await assert.rejects(
    service.verifyComponent({
      component: 'Label',
      decision: 'verify',
      expectedCommit: 'a'.repeat(40),
    }),
    /isn't fully migrated/,
  );
  await assert.rejects(
    service.verifyComponent({ component: 'Button', decision: 'undo' }),
    /no verification to undo/,
  );
  const verified = byName(
    await service.verifyComponent({
      component: 'Button',
      decision: 'verify',
      note: ' Both themes ',
      expectedCommit: 'a'.repeat(40),
    }),
  ).Button;
  assert.equal(verified.done, true);
  assert.equal(verified.verifiedBy, 'Test');
  const manifestFile = path.join(root, '.github', 'coreai-migration.json');
  const written = JSON.parse(await readFile(manifestFile, 'utf8')).components.Button.verified;
  assert.equal(written.note, 'Both themes');
  assert.equal(written.commit, 'a'.repeat(40));
  await assert.rejects(
    service.verifyComponent({
      component: 'Button',
      decision: 'verify',
      expectedCommit: 'a'.repeat(40),
    }),
    /already verified/,
  );

  await assert.rejects(
    service.verifyComponent({
      component: 'Label',
      decision: 'verify',
      expectedCommit: 'b'.repeat(40),
    }),
    (error) => error.code === 'COMMIT_CHANGED',
  );
  const undone = byName(await service.verifyComponent({ component: 'Button', decision: 'undo' }));
  assert.equal(undone.Button.awaitingVerification, true);
  assert.equal(JSON.parse(await readFile(manifestFile, 'utf8')).components.Button, undefined);

  const server = await startDashboardServer({ service });
  t.after(() => server.close());
  const html = await (await fetch(server.url)).text();
  const token = html.match(/name="dashboard-token" content="([^"]+)"/)[1];
  const stale = await fetch(`${server.url}api/components/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Dashboard-Token': token },
    body: JSON.stringify({
      component: 'Button',
      decision: 'verify',
      expectedCommit: 'b'.repeat(40),
    }),
  });
  assert.equal(stale.status, 409);
  assert.equal((await stale.json()).code, 'COMMIT_CHANGED');
});

test('structural audit endpoint requests an audit and can clear it', async (t) => {
  const calls = [];
  const service = {
    async requestPatternAudit(pattern) {
      return { candidateFiles: 12, pattern };
    },
    async report() {
      return { patterns: { items: [] } };
    },
    async cancelPatternAudit(pattern) {
      return { cleared: pattern };
    },
  };
  const server = await startDashboardServer({
    service,
    requestAi: async (...args) => calls.push(args),
  });
  t.after(() => server.close());
  const html = await (await fetch(server.url)).text();
  const token = html.match(/name="dashboard-token" content="([^"]+)"/)[1];
  const post = (route) =>
    fetch(`${server.url}${route}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Dashboard-Token': token },
      body: JSON.stringify({ pattern: 'EmptyState' }),
    });

  const started = await post('api/patterns/audit');
  assert.equal(started.status, 200);
  assert.deepEqual(calls, [['pattern-audit', 12, { pattern: 'EmptyState' }]]);
  assert.match((await started.json()).message, /audit EmptyState/);

  const cleared = await post('api/patterns/audit/cancel');
  assert.deepEqual(await cleared.json(), { cleared: 'EmptyState' });
});
