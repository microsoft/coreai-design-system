// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { extractStorySource } from '../scripts/sources/StorySource.mjs';
import {
  descriptionComment,
  readStoryDescriptions,
} from '../scripts/sources/StoryDescriptions.mjs';
import { publicMarkdown } from '../scripts/sources/PublicMarkdown.mjs';

async function fixture(t, files) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'docsite-stories-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await fs.writeFile(path.join(root, name), content);
  }
  return root;
}

test('story source inlines local dependencies and rewrites Fluent imports to CoreAI', async (t) => {
  const root = await fixture(t, {
    'Button.stories.tsx': [
      "import * as React from 'react';",
      "import { Button, type ButtonProps } from '@fluentui/react-components';",
      "import { label } from './shared';",
      'const icon = <span />;',
      'export const Primary = (props: ButtonProps) => <Button {...props} icon={icon}>{label}</Button>;',
      "Primary.args = { appearance: 'primary' };",
    ].join('\n'),
    'shared.ts': "export const label = 'Save';\nexport const unused = 1;",
  });
  const { snippet, requirements } = await extractStorySource(
    {
      id: 'button--primary',
      implementationFile: 'Button.stories.tsx',
      implementationExport: 'Primary',
    },
    { root },
  );
  assert.deepEqual(requirements, ['@coreai-ds/react-components', 'react']);
  assert.match(snippet, /import \{ Button \} from "@coreai-ds\/react-components";/);
  assert.match(snippet, /import type \{ ButtonProps \} from "@coreai-ds\/react-components";/);
  assert.match(snippet, /import \* as React from 'react';/);
  // Dependencies lose their export modifiers; the story keeps its export and args.
  assert.match(snippet, /^const label = 'Save';$/m);
  assert.match(snippet, /^const icon = <span \/>;$/m);
  assert.match(snippet, /^export const Primary = /m);
  assert.match(snippet, /Primary\.args = \{ appearance: 'primary' \};/);
  assert.doesNotMatch(snippet, /unused|@fluentui/);
});

test('story source rejects examples that depend on Storybook or have no render', async (t) => {
  const root = await fixture(t, {
    'Leaky.stories.tsx': [
      "import { fn } from '@storybook/test';",
      'export const Leaky = () => <button onClick={fn()} />;',
      'export const Meta = { args: {} };',
    ].join('\n'),
  });
  const story = (implementationExport) => ({
    id: 'leaky',
    implementationFile: 'Leaky.stories.tsx',
    implementationExport,
  });
  await assert.rejects(extractStorySource(story('Leaky'), { root }), /Storybook-only dependency/);
  await assert.rejects(extractStorySource(story('Meta'), { root }), /has no explicit render/);
});

test('story descriptions prefer JSDoc and fall back to Storybook parameters', async (t) => {
  const root = await fixture(t, {
    'Field.stories.tsx': [
      'const meta = { parameters: { docs: { description: { component: "Collects input." } } } };',
      'export default meta;',
      '/** Shows a required field.\n * @summary Required */',
      'export const Required = () => null;',
      'export const Hint = () => null;',
      "Hint.parameters = { docs: { description: { story: ['Adds', 'a hint.'].join(' ') } } };",
    ].join('\n'),
  });
  const file = path.join(root, 'Field.stories.tsx');
  assert.deepEqual(await readStoryDescriptions(file), {
    description: 'Collects input.',
    summary: '',
  });
  assert.deepEqual(await readStoryDescriptions(file, 'Required'), {
    description: 'Shows a required field.',
    summary: 'Required',
  });
  assert.equal((await readStoryDescriptions(file, 'Hint')).description, 'Adds a hint.');
});

test('description comments escape comment terminators and stay empty without content', () => {
  assert.equal(descriptionComment({ description: '', summary: '' }), '');
  assert.equal(
    descriptionComment({ description: 'Ends */ early', summary: 'Short' }),
    '/**\n * Ends * / early\n * \n * @summary Short\n */',
  );
});

test('public Markdown removes private Azure DevOps links and makes Fluent story links absolute', () => {
  assert.equal(
    publicMarkdown(
      'See [the bug](https://contoso.visualstudio.com/project/_workitems/1) and [Card](?path=/docs/card).',
      '/repo/fluent-stories/Card.md',
    ).trim(),
    'See the bug and [Card](https://react.fluentui.dev/?path=/docs/card).',
  );
  assert.equal(publicMarkdown('[x](?path=/a)', '/repo/elsewhere/A.md'), '[x](?path=/a)');
});
