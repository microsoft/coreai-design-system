// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  NON_COMPONENT_FAMILY,
  classifyPackage,
  isAliasedToCoreai,
  legacyDeclaration,
  parseLockfileVersions,
  scanSource,
} from '../extensions/coreai-migration/lib/source-scan.mjs';

test('classifies CoreAI, retired, Fluent v8, direct Fluent v9, and ignored packages', () => {
  assert.equal(classifyPackage('@coreai-ds/react-components'), 'coreai');
  assert.equal(classifyPackage('@coreai/fluentui-react'), 'legacy-coreai');
  assert.equal(classifyPackage('@fluentui/react'), 'fluent-v8');
  assert.equal(classifyPackage('@fluentui/react-components'), 'fluent-direct');
  assert.equal(classifyPackage('@fluentui/react-button'), 'fluent-direct');
  assert.equal(classifyPackage('@fluentui/react-icons'), null);
  assert.equal(classifyPackage('react'), null);
});

test('counts JSX uses per family, honoring aliases and namespaces', () => {
  const findings = scanSource(
    'src/Page.tsx',
    [
      "import { Button, Card as CoreCard } from '@coreai-ds/react-components';",
      "import * as Fluent from '@fluentui/react-components';",
      "import { Dialog } from '@coreai/fluentui-react';",
      'export function Page() {',
      '  return (',
      '    <CoreCard>',
      '      <Button appearance="primary">Save</Button>',
      '      <Fluent.Badge />',
      '      <Dialog open />',
      '      <FancyCard />',
      '    </CoreCard>',
      '  );',
      '}',
    ].join('\n'),
  );
  const families = findings.usages.map((usage) => `${usage.family}:${usage.kind}:${usage.line}`);
  assert.deepEqual(families, [
    'Card:coreai:6',
    'Button:coreai:7',
    'Badge:fluent-direct:8',
    'Dialog:legacy-coreai:9',
  ]);
  assert.deepEqual(findings.customUsages, [{ name: 'FancyCard', lines: [10] }]);
  assert.deepEqual(findings.definitions, [{ name: 'Page', line: 4 }]);
});

test('flags className and style on the element itself, not on nested render props', () => {
  const findings = scanSource(
    'src/Toolbar.tsx',
    [
      "import { Button, Tooltip } from '@coreai-ds/react-components';",
      'const a = <Button className={styles.root} />;',
      'const b = <Button style={{ color: "red" }} />;',
      'const c = <Tooltip content={<span className="x" />} relationship="label" />;',
      'const d = <Button\n  appearance="subtle"\n  className="y"\n/>;',
    ].join('\n'),
  );
  const flags = findings.usages.map((usage) => [usage.family, usage.line, usage.attrs]);
  assert.deepEqual(flags, [
    ['Button', 2, { className: true, style: false }],
    ['Button', 3, { className: false, style: true }],
    ['Tooltip', 4, { className: false, style: false }],
    ['Button', 5, { className: true, style: false }],
  ]);
});

test('ignores comments, type-only imports, prop types, and TypeScript generics', () => {
  const findings = scanSource(
    'src/types.tsx',
    [
      "import type { ButtonProps } from '@fluentui/react-components';",
      "import { InfoLabelProps, DialogState } from '@coreai-ds/react-components';",
      "// import { Button } from '@fluentui/react-components';",
      '/* <Button /> */',
      'const ref = useRef<HTMLDivElement>(null);',
      'const list: Array<Item> = [];',
      "const url = 'https://example.com'; // <Link />",
    ].join('\n'),
  );
  assert.deepEqual(findings.usages, []);
  assert.deepEqual(findings.customUsages, []);
});

test('records imports without JSX use, non-component APIs, and re-exports', () => {
  const findings = scanSource(
    'src/index.ts',
    [
      "import { makeStyles, tokens } from '@fluentui/react-components';",
      "export { Button, type ButtonProps } from '@fluentui/react-components';",
    ].join('\n'),
  );
  assert.deepEqual(
    findings.usages.map((usage) => [usage.family, usage.via, usage.line]),
    [
      ['Button', 're-export', 2],
      [NON_COMPONENT_FAMILY, 'import', 1],
      [NON_COMPONENT_FAMILY, 'import', 1],
    ].sort((a, b) => a[2] - b[2] || a[0].localeCompare(b[0])),
  );
});

test('finds hard-coded colors in strings and CSS but not private fields', () => {
  const code = scanSource(
    'src/styles.ts',
    "const s = { color: '#ff0000', background: 'rgba(0, 0, 0, 0.5)' };\nclass A { #fade = 1; }",
  );
  assert.deepEqual(code.colors, [
    { line: 1, value: '#ff0000' },
    { line: 1, value: 'rgba(0' },
  ]);
  const css = scanSource('src/a.module.css', '/* #000 */\n.a { color: #fff; }');
  assert.deepEqual(css.colors, [{ line: 2, value: '#fff' }]);
});

test('scanning is deterministic', () => {
  const text = "import { Button } from '@coreai-ds/react-components';\nconst a = <Button />;";
  assert.deepEqual(scanSource('a.tsx', text), scanSource('a.tsx', text));
});

test('reads installed versions from npm, pnpm, and yarn lockfiles', () => {
  const npm = JSON.stringify({
    packages: {
      'node_modules/@coreai-ds/react-components': { version: '0.12.1' },
      'node_modules/@fluentui/react-components': { version: '9.70.0' },
    },
  });
  assert.deepEqual(parseLockfileVersions('package-lock.json', npm), {
    '@coreai-ds/react-components': ['0.12.1'],
    '@fluentui/react-components': ['9.70.0'],
  });
  assert.deepEqual(
    parseLockfileVersions(
      'package-lock.json',
      JSON.stringify({
        packages: {
          'node_modules/@coreai-ds/react-components': {
            resolved: 'packages/react-components',
            link: true,
          },
          'packages/react-components': { version: '0.12.3' },
        },
      }),
    ),
    { '@coreai-ds/react-components': ['0.12.3'] },
    'linked workspace packages report the workspace version',
  );
  assert.deepEqual(
    parseLockfileVersions('pnpm-lock.yaml', "  '@coreai-ds/react-components@0.12.0':\n"),
    { '@coreai-ds/react-components': ['0.12.0'] },
  );
  assert.deepEqual(
    parseLockfileVersions(
      'yarn.lock',
      '"@coreai-ds/react-components@^0.12.0":\n  version "0.12.2"\n',
    ),
    { '@coreai-ds/react-components': ['0.12.2'] },
  );
});

test('detects an npm alias of the retired package and resolves it from the nearest declaring package.json', () => {
  const deps = (spec) => JSON.stringify({ dependencies: { '@coreai/fluentui-react': spec } });
  assert.equal(legacyDeclaration(deps('npm:@coreai-ds/react-components@0.12.1')), true);
  assert.equal(legacyDeclaration(deps('^0.11.0')), false);
  assert.equal(legacyDeclaration(JSON.stringify({ dependencies: { react: '19.0.0' } })), undefined);
  assert.equal(legacyDeclaration('not json'), undefined);

  const declarations = { '': false, portal: true };
  assert.equal(isAliasedToCoreai('portal/src/deep/a.tsx', declarations), true);
  assert.equal(isAliasedToCoreai('tools/b.tsx', declarations), false);
  assert.equal(isAliasedToCoreai('c.tsx', {}), false);
});
