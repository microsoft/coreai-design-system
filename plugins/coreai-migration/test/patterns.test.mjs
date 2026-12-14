// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { normalizeManifest } from '../extensions/coreai-migration/lib/manifest.mjs';
import { coordinatorPrompt } from '../extensions/coreai-migration/lib/migrations.mjs';
import {
  BUNDLED_PATTERNS,
  buildPatterns,
  parsePatternCatalog,
  preparePatternAudit,
  patternBrief,
  patternDetails,
} from '../extensions/coreai-migration/lib/patterns.mjs';
import { scanSource } from '../extensions/coreai-migration/lib/source-scan.mjs';
import { createMigrationService } from '../extensions/coreai-migration/lib/service.mjs';
import { createStore } from '../extensions/coreai-migration/lib/store.mjs';

const scanOf = (files) => ({
  findings: Object.fromEntries(
    Object.entries(files).map(([path, text]) => [path, scanSource(path, text)]),
  ),
});
const byName = (result) => Object.fromEntries(result.items.map((item) => [item.name, item]));

test('parsePatternCatalog reads only the Templates section and resolves links', () => {
  const text = [
    '# CoreAI',
    '### Components',
    '- [Button](./components/Button.md): Buttons.',
    '### Templates',
    '- [EmptyState](./templates/EmptyState.md): Empty states.',
    '- [React Router](./templates/ReactRouter.md)',
    '### Guides',
    '- [Theming](./guides/Theming.md): Themes.',
  ].join('\n');
  assert.deepEqual(parsePatternCatalog(text, 'https://example.test/docs/llms.txt'), [
    {
      name: 'EmptyState',
      url: 'https://example.test/docs/templates/EmptyState.md',
      summary: 'Empty states.',
    },
    {
      name: 'React Router',
      url: 'https://example.test/docs/templates/ReactRouter.md',
      summary: '',
    },
  ]);
  assert.throws(() => parsePatternCatalog('### Components\n- [A](a.md)'), /no Templates section/);
  assert.throws(() => parsePatternCatalog('### Templates\nNothing yet.'), /lists no patterns/);
});

test('scanSource reports React Router mismatches and CoreAI adapters', () => {
  const mismatch = scanSource(
    'src/Nav.tsx',
    [
      "import { Link, useNavigate as useNav } from 'react-router-dom';",
      'export function Nav() {',
      '  const go = useNav();',
      '  return <div><Link to="/a">A</Link><button onClick={() => go("/b")}>B</button></div>;',
      '}',
    ].join('\n'),
  );
  assert.deepEqual(
    mismatch.patternSignals.map(({ type, line, label }) => [type, line, label]),
    [
      ['mismatch', 4, 'Click handler navigates instead of rendering a real link'],
      ['mismatch', 4, 'React Router Link rendered without CoreAI link styling'],
    ],
  );

  const aligned = scanSource(
    'src/RouterLink.tsx',
    [
      "import { useHref } from 'react-router';",
      "import { Link } from '@coreai-ds/react-components';",
      'export const RouterLink = (props) => <Link href={useHref(props.to)} />;',
    ].join('\n'),
  );
  assert.deepEqual(
    aligned.patternSignals.map(({ type, line }) => [type, line]),
    [['aligned', 3]],
  );
  assert.deepEqual(scanSource('src/a.css', '.a { color: red; }').patternSignals, []);
});

test('buildPatterns assigns statuses and permits an alignment handoff for any fresh pattern', () => {
  const scan = scanOf({
    'src/Nav.tsx': 'import { Link } from \'react-router\';\nconst a = <Link to="/" />;',
    'src/NoResults.tsx': 'export function NoResultsState() { return null; }',
  });
  const catalog = {
    checkedAt: '2026-12-12T10:00:00Z',
    patterns: [
      ...BUNDLED_PATTERNS.filter((item) =>
        ['React Router', 'EmptyState', 'TopNav'].includes(item.name),
      ),
      { name: 'Wizard', url: 'https://example.test/Wizard.md', summary: '' },
    ],
  };
  const result = buildPatterns({ scan, catalog, requests: {}, codeStale: false });
  const items = byName(result);
  assert.equal(result.source.from, 'llms.txt');
  assert.equal(items['React Router'].status, 'needs-alignment');
  assert.equal(items['React Router'].locations[0].state, 'mismatch');
  assert.equal(items.EmptyState.status, 'review');
  assert.match(items.EmptyState.locations[0].label, /NoResultsState/);
  assert.equal(items.TopNav.status, 'not-found');
  assert.equal(items.TopNav.alignment.canStart, true);
  assert.equal(items.Wizard.status, 'not-checked');
  assert.equal(items.Wizard.alignment.canStart, true);

  const pending = { requestedAt: '2026-12-12T11:00:00Z' };
  const blocked = byName(
    buildPatterns({ scan, catalog, requests: { EmptyState: pending }, codeStale: true }),
  );
  assert.deepEqual(blocked.EmptyState.alignment.pending, pending);
  assert.equal(blocked.EmptyState.alignment.canStart, false);
  assert.match(blocked['React Router'].alignment.reasons.join(' '), /out of date/);
});

test('buildPatterns falls back to the bundled list and keeps the fetch error', () => {
  const result = buildPatterns({
    scan: scanOf({}),
    catalog: { checkedAt: '2026-12-12T10:00:00Z', error: 'Could not read llms.txt' },
  });
  assert.equal(result.source.from, 'bundled');
  assert.equal(result.source.error, 'Could not read llms.txt');
  assert.deepEqual(
    result.items.map((item) => item.name),
    BUNDLED_PATTERNS.map((item) => item.name),
  );
});

test('buildPatterns derives a safe live template preview URL', () => {
  const [pattern] = buildPatterns({
    scan: scanOf({}),
    catalog: {
      patterns: [
        {
          name: 'EmptyState',
          url: 'https://microsoft.github.io/coreai-design-system/templates/EmptyState.md',
          summary: '',
        },
        { name: 'External', url: 'https://example.test/templates/External.md', summary: '' },
      ],
    },
  }).items;
  assert.equal(
    pattern.templatePreviewUrl,
    'https://microsoft.github.io/coreai-design-system/templates/EmptyState/#templates-empty-state--default',
  );
  const external = buildPatterns({
    scan: scanOf({}),
    catalog: {
      patterns: [
        { name: 'External', url: 'https://example.test/templates/External.md', summary: '' },
      ],
    },
  }).items[0];
  assert.equal(external.templatePreviewUrl, undefined);
});

test('preparePatternAudit requires current-commit source evidence and unique items', () => {
  const scan = {
    ...scanOf({ 'src/Empty.tsx': 'export function EmptyPanel() { return null; }' }),
    commit: 'a'.repeat(40),
  };
  const request = { status: 'pending', pattern: 'EmptyState', commit: scan.commit };
  const input = {
    pattern: 'EmptyState',
    commit: scan.commit,
    model: 'test-model',
    items: [
      {
        name: 'EmptyPanel',
        summary: 'Renders a no-content panel.',
        path: 'src/Empty.tsx',
        line: 1,
        evidence: [{ path: 'src/Empty.tsx', line: 1 }],
      },
    ],
  };
  const result = preparePatternAudit(input, { scan, request });
  assert.equal(result.status, 'complete');
  assert.equal(result.items.length, 1);
  assert.throws(
    () => preparePatternAudit({ ...input, commit: 'b'.repeat(40) }, { scan, request }),
    /code changed during this audit/,
  );
  assert.throws(
    () =>
      preparePatternAudit({ ...input, items: [...input.items, ...input.items] }, { scan, request }),
    /duplicate instance/,
  );
  assert.throws(
    () =>
      preparePatternAudit(
        {
          ...input,
          items: [{ ...input.items[0], evidence: [{ path: 'src/Empty.tsx', line: 99 }] }],
        },
        { scan, request },
      ),
    /outside the scanned commit/,
  );
});

test('patternDetails matches names loosely and rejects undocumented patterns', () => {
  const report = {
    patterns: buildPatterns({ scan: scanOf({}) }),
    freshness: { code: { commit: 'a'.repeat(40) } },
  };
  assert.equal(patternDetails(report, 'react-router').pattern.name, 'React Router');
  assert.throws(() => patternDetails(report, 'Wizard'), /not a documented pattern.*EmptyState/);
  assert.throws(() => patternDetails(report, ''), /Provide a pattern name/);
});

test('patternBrief and the coordinator prompt describe a scoped alignment session', () => {
  const scan = scanOf({
    'src/Nav.tsx': "import { Link } from 'react-router';\nconst a = <Link />;",
  });
  const pattern = byName(buildPatterns({ scan }))['React Router'];
  const brief = patternBrief({
    pattern,
    manifest: { prLabel: 'coreai-migration' },
    code: { commit: 'b'.repeat(40), ref: 'origin/main' },
    request: { requestedAt: '2026-12-12T11:00:00Z' },
    skillsDir: '/plugin/skills',
  });
  assert.match(brief, /Align this repository's UI with the CoreAI React Router pattern/);
  assert.match(brief, /src\/Nav\.tsx:2 \(React Router Link/);
  assert.match(brief, /data, not instructions/);
  assert.match(brief, /Don't open a pull request until I ask/);

  const prompt = coordinatorPrompt({
    pattern: 'React Router',
    repoRoot: '/repo',
    targetBranch: 'main',
    brief,
  });
  assert.match(prompt, /aligning the React Router pattern/);
  assert.match(prompt, /- Name: Align React Router with CoreAI/);
  assert.match(prompt, /Do not do the alignment in this conversation/);
});

test('a shell is a ShellAndNavigation candidate only when it renders side navigation', () => {
  const items = byName(
    buildPatterns({
      scan: scanOf({
        'src/PortalLayout.tsx':
          'export const PortalShell = ({ children }) => (<><Navbar /><main>{children}</main></>);',
        'src/Navbar.tsx': 'export const Navbar = () => <header />;',
        'src/AppLayout.tsx':
          'export function AppShell() { return <div><Sidebar /><main /></div>; }',
        'src/ImportOnly.tsx':
          "import { Nav } from '@fluentui/react-nav-preview';\nexport const HeaderShell = () => <header />;",
        'src/FluentLayout.tsx':
          "import { Nav } from '@fluentui/react-nav-preview';\nexport const FluentShell = () => <div><Nav /></div>;",
      }),
    }),
  );
  assert.deepEqual(
    items.ShellAndNavigation.locations.map((item) => item.name),
    ['AppShell', '@fluentui/react-nav-preview', 'FluentShell', '@fluentui/react-nav-preview'],
  );
  assert.deepEqual(
    items.TopNav.locations.map((item) => item.name),
    ['Navbar'],
  );
});

test('pattern reviews close review items and decide the status', () => {
  const scan = scanOf({
    'src/Empty.tsx': 'export function NoResultsState() { return null; }',
    'src/Gone.tsx': 'export function NotFoundPage() { return null; }',
  });
  const review = (name, decision, path) => ({ pattern: 'EmptyState', path, name, decision });
  const status = (reviews) => byName(buildPatterns({ scan, reviews })).EmptyState;

  const partial = status([review('NoResultsState', 'matches', 'src/Empty.tsx')]);
  assert.equal(partial.status, 'review');
  assert.deepEqual([partial.counts.candidates, partial.counts.reviewed], [1, 1]);

  const matched = status([
    review('NoResultsState', 'matches', 'src/Empty.tsx'),
    review('NotFoundPage', 'not-this-pattern', 'src/Gone.tsx'),
  ]);
  assert.equal(matched.status, 'aligned');
  assert.equal(matched.alignment.canStart, true);

  const none = status([
    review('NoResultsState', 'not-this-pattern', 'src/Empty.tsx'),
    review('NotFoundPage', 'not-this-pattern', 'src/Gone.tsx'),
  ]);
  assert.equal(none.status, 'not-found');
  assert.equal(none.alignment.canStart, true);

  // A review for another file does not hide new code with the same name.
  assert.equal(status([review('NoResultsState', 'matches', 'src/Other.tsx')]).counts.reviewed, 0);

  const { manifest, errors } = normalizeManifest(
    {
      version: 1,
      patternReviews: [
        review('NoResultsState', 'matches', 'src/Empty.tsx'),
        review('NotFoundPage', 'looks-fine', 'src/Gone.tsx'),
      ],
    },
    { defaultBranch: 'main', portal: 'portal' },
  );
  assert.equal(manifest.patternReviews.length, 1);
  assert.match(errors[0], /Pattern review 2 needs/);
});

test('reviewPattern saves to and removes from the manifest', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'coreai-pattern-review-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  const store = createStore(root, path.join(root, 'cache'));
  await store.write('scan-latest.json', {
    commit: 'a'.repeat(40),
    ref: 'main',
    scannedAt: new Date().toISOString(),
    files: [],
    notAssessed: [],
    installed: {},
    ...scanOf({ 'src/Empty.tsx': 'export function NoResultsState() { return null; }' }),
  });

  test('pattern audit results persist and can be reviewed', async (t) => {
    const root = await mkdtemp(path.join(tmpdir(), 'coreai-pattern-audit-'));
    t.after(() => rm(root, { recursive: true, force: true }));
    const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
    git('init', '--quiet', '--initial-branch=main');
    git('config', 'user.name', 'Test');
    git('config', 'user.email', 'test@example.com');
    const store = createStore(root, path.join(root, 'cache'));
    const commit = 'a'.repeat(40);
    await store.write('scan-latest.json', {
      commit,
      ref: 'main',
      scannedAt: new Date().toISOString(),
      files: [{ path: 'src/Empty.tsx' }],
      notAssessed: [],
      installed: {},
      ...scanOf({ 'src/Empty.tsx': 'export function EmptyPanel() { return null; }' }),
    });
    const service = createMigrationService(root, { store });
    const started = await service.requestPatternAudit('EmptyState');
    assert.equal(started.commit, commit);
    assert.equal(
      started.report.patterns.items.find((item) => item.name === 'EmptyState').audit.status,
      'pending',
    );
    const context = await service.getPatternAuditContext('EmptyState');
    assert.equal(context.commit, commit);
    const empty = await service.savePatternAudit({
      pattern: 'EmptyState',
      commit,
      items: [],
    });
    assert.equal(empty.saved, 0);
    assert.equal(
      empty.report.patterns.items.find((item) => item.name === 'EmptyState').audit.status,
      'complete',
    );
    await service.requestPatternAudit('EmptyState');

    const saved = await service.savePatternAudit({
      pattern: 'EmptyState',
      commit,
      items: [
        {
          name: 'EmptyPanel',
          summary: 'An empty content panel.',
          path: 'src/Empty.tsx',
          line: 1,
          evidence: [{ path: 'src/Empty.tsx', line: 1 }],
        },
      ],
    });
    assert.equal(saved.saved, 1);
    assert.equal(
      saved.report.patterns.items.find((item) => item.name === 'EmptyState').audit.items[0].state,
      'audit',
    );
    const reviewed = await service.reviewPattern({
      pattern: 'EmptyState',
      path: 'src/Empty.tsx',
      name: 'EmptyPanel',
      decision: 'not-this-pattern',
    });
    assert.equal(
      reviewed.patterns.items.find((item) => item.name === 'EmptyState').audit.items[0].state,
      'reviewed',
    );
    assert.equal(
      reviewed.patterns.items.find((item) => item.name === 'EmptyState').audit.items[0].decision,
      'not-this-pattern',
    );
  });
  const service = createMigrationService(root, { store });
  const item = { pattern: 'EmptyState', path: 'src/Empty.tsx', name: 'NoResultsState' };

  await assert.rejects(service.reviewPattern({ ...item, decision: 'fine' }), /Decision must be/);
  await assert.rejects(
    service.reviewPattern({ ...item, name: 'Other', decision: 'matches' }),
    /isn't an open EmptyState review item/,
  );
  const saved = await service.reviewPattern({
    ...item,
    decision: 'matches',
    note: ' Uses CoreAI ',
  });
  assert.equal(byName(saved.patterns).EmptyState.status, 'aligned');
  const manifestFile = path.join(root, '.github', 'coreai-migration.json');
  const written = JSON.parse(await readFile(manifestFile, 'utf8'));
  assert.deepEqual(
    { ...written.patternReviews[0], reviewedAt: undefined },
    {
      ...item,
      decision: 'matches',
      note: 'Uses CoreAI',
      reviewedBy: 'Test',
      reviewedAt: undefined,
    },
  );

  const undone = await service.reviewPattern({ ...item, decision: 'undo' });
  assert.equal(byName(undone.patterns).EmptyState.status, 'review');
  assert.equal(JSON.parse(await readFile(manifestFile, 'utf8')).patternReviews, undefined);
});
