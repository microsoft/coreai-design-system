// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adaptFluentAccessibilitySpec,
  demoteHeadings,
  readComponentDefaults,
  readStyleOverrides,
} from '../scripts/ComponentDetails.mjs';

test('component details read CoreAI defaults and literal style overrides', () => {
  assert.deepEqual(
    readComponentDefaults(
      'Button.ts',
      "export const Button = withComponentDefaults(FluentButton, { shape: 'circular', size: 2 });",
    ),
    [
      { prop: 'shape', value: 'circular' },
      { prop: 'size', value: '2' },
    ],
  );
  assert.deepEqual(
    readStyleOverrides(
      'Button.styles.ts',
      `export const useStyles = makeStyles({
        root: {
          minWidth: '40px',
          padding: tokens.spacingHorizontalM,
          ':hover': { color: 'var(--colorBrandForeground1)', '::after': { content: '""' } },
        },
      });`,
    ),
    [
      { part: 'root', selector: '', property: 'minWidth', value: '40px' },
      {
        part: 'root',
        selector: ':hover',
        property: 'color',
        value: 'var(--colorBrandForeground1)',
      },
    ],
  );
});

test('Fluent accessibility specs keep readable Markdown without MDX chrome', () => {
  const markdown = adaptFluentAccessibilitySpec(
    'import { Meta } from \'@storybook/addon-docs/blocks\';\n\n<Meta title="x" />\n\n# Button accessibility\n\nPress <kbd>Enter</kbd> to activate.\n',
  );
  assert.doesNotMatch(markdown, /import|<Meta|^# /m);
  assert.match(markdown, /Press `Enter` to activate\./);
});

test('agent Markdown nests generated tab headings without touching code fences', () => {
  assert.equal(
    demoteHeadings('## Variants\n\n```md\n## not a heading\n```\n### Part'),
    '### Variants\n\n```md\n## not a heading\n```\n#### Part',
  );
});
