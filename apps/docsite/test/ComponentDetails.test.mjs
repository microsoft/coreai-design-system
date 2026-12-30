// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adaptFluentAccessibilitySpec,
  componentOrigin,
  demoteHeadings,
  fluentAccessibilityPractices,
  fluentSourceLinks,
  readComponentDefaults,
  readStyleHookTargets,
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

test('Fluent best practices keep only accessibility items, including wrapped bullets', () => {
  assert.equal(
    fluentAccessibilityPractices(
      "## Best practices\n\n### Do\n\n- Validate entries before closing.\n- **Use `aria-label` on the input:**\n  so screen readers know its purpose.\n\n### Don't\n\n- Don't use more than three buttons.\n",
    ),
    '### Do\n\n- **Use `aria-label` on the input:** so screen readers know its purpose.',
  );
});

test('agent Markdown nests generated tab headings without touching code fences', () => {
  assert.equal(
    demoteHeadings('## Variants\n\n```md\n## not a heading\n```\n### Part'),
    '### Variants\n\n```md\n## not a heading\n```\n#### Part',
  );
});

test('component origin separates CoreAI, customized and stock Fluent components', () => {
  const styleHookTargets = readStyleHookTargets(
    'export const coreAIStyleHooks = {\n  useCardStyles_unstable: useCard,\n  useMenuPopoverStyles_unstable: useMenu,\n};',
  );
  assert.deepEqual(styleHookTargets, ['Card', 'MenuPopover']);
  const fluentExports = new Set(['Button', 'Card', 'Menu', 'Slider']);
  const origin = (name, customizedFile) =>
    componentOrigin({ name, customizedFile, styleHookTargets, fluentExports });
  assert.equal(origin('CodeBlock'), 'coreai');
  assert.equal(origin('Button', 'Button.tsx'), 'customized');
  assert.equal(origin('Card'), 'customized');
  assert.equal(origin('Menu'), 'customized');
  assert.equal(origin('Slider'), 'fluent');
});

test('Fluent source links resolve relative paths at the pinned commit', () => {
  const blob = 'https://github.com/microsoft/fluentui/blob/abc';
  assert.equal(
    fluentSourceLinks(
      '[a](packages/x/y.ts#L3) [b](./Other.mdx) [c](#story) [d](https://e.dev) [f](/root)',
      'packages/x/stories/src/Input/InputA11y.md',
      'abc',
    ),
    `[a](${blob}/packages/x/y.ts#L3) [b](${blob}/packages/x/stories/src/Input/Other.mdx) [c](#story) [d](https://e.dev) [f](/root)`,
  );
});
