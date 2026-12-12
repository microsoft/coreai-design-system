// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import test from 'node:test';
import { coordinatorPrompt } from '../extensions/coreai-migration/lib/migrations.mjs';
import {
  BUNDLED_PATTERNS,
  buildPatterns,
  parsePatternCatalog,
  patternBrief,
  patternDetails,
} from '../extensions/coreai-migration/lib/patterns.mjs';
import { scanSource } from '../extensions/coreai-migration/lib/source-scan.mjs';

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

test('buildPatterns assigns statuses and blocks alignment when nothing can be done', () => {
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
  assert.equal(items.TopNav.alignment.canStart, false);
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
