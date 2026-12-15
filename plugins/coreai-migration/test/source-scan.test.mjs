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
  assert.equal(classifyPackage('@fluentui/react-charts'), null, 'CoreAI does not re-export charts');
  assert.equal(classifyPackage('@fluentui/react-datepicker-compat'), null);
  assert.equal(classifyPackage('@fluentui/react-migration-v8-v9'), null);
  assert.equal(classifyPackage('react'), null);
});

test('records JSX uses per family, honoring aliases and namespaces, and skips local components', () => {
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
  assert.deepEqual(
    findings.usages.map((usage) => `${usage.family}:${usage.kind}:${usage.line}`),
    ['Card:coreai:6', 'Button:coreai:7', 'Badge:fluent-direct:8', 'Dialog:legacy-coreai:9'],
  );
});

test('flags className and style on the element itself, not on nested render props or plain elements', () => {
  const findings = scanSource(
    'src/Toolbar.tsx',
    [
      "import { Button, Tooltip } from '@coreai-ds/react-components';",
      'const a = <Button className={styles.root} />;',
      'const b = <Button style={{ color: "red" }} />;',
      'const c = <Tooltip content={<span className="x" />} relationship="label" />;',
      'const d = <Button\n  appearance="subtle"\n  className="y"\n/>;',
      'const e = <div className="layout" />;',
    ].join('\n'),
  );
  assert.deepEqual(
    findings.usages.map((usage) => [usage.family, usage.line, usage.styled]),
    [
      ['Button', 2, ['className']],
      ['Button', 3, ['style']],
      ['Tooltip', 4, undefined],
      ['Button', 5, ['className']],
    ],
  );
});

test('finds Fluent internal .fui-* selectors in CSS and in style objects, but not in comments', () => {
  const css = scanSource(
    'src/page.module.css',
    '/* .fui-Card */\n.root :global(.fui-Button__icon) { color: red; }\n.root .fui-AccordionHeader { }',
  );
  assert.deepEqual(css.selectors, [
    { line: 2, family: 'Button', selector: '.fui-Button__icon' },
    { line: 3, family: 'AccordionHeader', selector: '.fui-AccordionHeader' },
  ]);
  const code = scanSource(
    'src/styles.ts',
    "// '& .fui-Old'\nconst useStyles = makeStyles({ root: { '& .fui-Input__input': { padding: 0 } } });",
  );
  assert.deepEqual(code.selectors, [{ line: 2, family: 'Input', selector: '.fui-Input__input' }]);
});

test('ignores comments, type-only imports, and prop types', () => {
  const findings = scanSource(
    'src/types.tsx',
    [
      "import type { ButtonProps } from '@fluentui/react-components';",
      "import { InfoLabelProps, DialogState, InputOnChangeData } from '@coreai-ds/react-components';",
      "// import { Button } from '@fluentui/react-components';",
      '/* <Button /> */',
      'const ref = useRef<HTMLDivElement>(null);',
    ].join('\n'),
  );
  assert.deepEqual(findings.usages, []);
  assert.deepEqual(findings.selectors, []);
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
      [NON_COMPONENT_FAMILY, 'import', 1],
      [NON_COMPONENT_FAMILY, 'import', 1],
      ['Button', 're-export', 2],
    ],
  );
});

test('reads installed CoreAI versions from npm, pnpm, and yarn lockfiles', () => {
  assert.deepEqual(
    parseLockfileVersions(
      'package-lock.json',
      JSON.stringify({
        packages: {
          'node_modules/@coreai-ds/react-components': { version: '0.12.1' },
          'node_modules/@fluentui/react-components': { version: '9.70.0' },
        },
      }),
    ),
    { '@coreai-ds/react-components': ['0.12.1'] },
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

test('detects an npm alias of the retired package from the nearest declaring package.json', () => {
  const deps = (spec) => JSON.stringify({ dependencies: { '@coreai/fluentui-react': spec } });
  assert.equal(legacyDeclaration(deps('npm:@coreai-ds/react-components@0.12.1')), true);
  assert.equal(legacyDeclaration(deps('^0.11.0')), false);
  assert.equal(legacyDeclaration('not json'), undefined);
  const declarations = { '': false, portal: true };
  assert.equal(isAliasedToCoreai('portal/src/deep/a.tsx', declarations), true);
  assert.equal(isAliasedToCoreai('tools/b.tsx', declarations), false);
});
