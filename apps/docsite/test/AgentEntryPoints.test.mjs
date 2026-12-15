// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CANONICAL_BASE,
  publishedAgentPrompt,
  publishedSkillLinks,
  resolveAgentBase,
  rewriteAgentLinks,
  tagSiteLinks,
  withSource,
} from '../scripts/AgentEntryPoints.mjs';

const proxy = 'https://coreai-ds.azurewebsites.net/coreai-design-system/';

test('the agent base defaults to GitHub Pages and only accepts a matching HTTPS path', () => {
  assert.equal(resolveAgentBase(''), CANONICAL_BASE);
  assert.equal(resolveAgentBase(undefined), CANONICAL_BASE);
  assert.equal(resolveAgentBase('https://coreai-ds.azurewebsites.net/coreai-design-system'), proxy);
  assert.throws(() => resolveAgentBase('http://coreai-ds.azurewebsites.net/coreai-design-system/'));
  assert.throws(() => resolveAgentBase('https://coreai-ds.azurewebsites.net/'));
});

test('source tags go before fragments and never replace an existing tag', () => {
  assert.equal(withSource('/a/b.md', 'llms'), '/a/b.md?src=llms');
  assert.equal(withSource('/a/b.md#x', 'llms'), '/a/b.md?src=llms#x');
  assert.equal(withSource('/a/b.md?v=1', 'llms'), '/a/b.md?v=1&src=llms');
  assert.equal(withSource('/a/b.md?src=skill', 'llms'), '/a/b.md?src=skill');
});

test('absolute docsite links are tagged, rebased and keep trailing punctuation', () => {
  const text = `Base URL: ${CANONICAL_BASE}\nRead ${CANONICAL_BASE}llms.txt. Then [intro](${CANONICAL_BASE}overview/Introduction.md#working-with-agents).`;
  assert.equal(
    rewriteAgentLinks(text, 'skill'),
    `Base URL: ${CANONICAL_BASE}\nRead ${CANONICAL_BASE}llms.txt?src=skill. Then [intro](${CANONICAL_BASE}overview/Introduction.md?src=skill#working-with-agents).`,
  );
  assert.equal(
    rewriteAgentLinks(`${CANONICAL_BASE}version.json`, 'prompt', proxy),
    `${proxy}version.json?src=prompt`,
  );
  assert.equal(
    rewriteAgentLinks('https://github.com/microsoft/x', 'skill'),
    'https://github.com/microsoft/x',
  );
});

test('host-relative llms.txt links keep their path and gain a source tag', () => {
  const base = '/coreai-design-system/';
  assert.equal(
    tagSiteLinks(
      `- [Button](${base}components/Button.md): x\n- [Fluent](https://github.com/microsoft/fluentui)`,
      base,
      'llms',
    ),
    `- [Button](${base}components/Button.md?src=llms): x\n- [Fluent](https://github.com/microsoft/fluentui)`,
  );
});

test('rebased prompts and skills name GitHub Pages as the fallback', () => {
  const prompt = `Check ${CANONICAL_BASE}version.json first.\n\nMy task: [describe it]\n`;
  assert.equal(
    publishedAgentPrompt(prompt),
    `Check ${CANONICAL_BASE}version.json?src=starter-prompt first.\n\nMy task: [describe it]`,
  );
  assert.equal(
    publishedAgentPrompt(prompt, proxy),
    `Check ${proxy}version.json?src=starter-prompt first. If coreai-ds.azurewebsites.net is unreachable, use ${CANONICAL_BASE} instead.\n\nMy task: [describe it]`,
  );

  const skill = `Base URL: ${CANONICAL_BASE}\n- Start here: ${CANONICAL_BASE}llms.txt\n`;
  assert.equal(
    publishedSkillLinks(skill),
    `Base URL: ${CANONICAL_BASE}\n- Start here: ${CANONICAL_BASE}llms.txt?src=skill\n`,
  );
  assert.equal(
    publishedSkillLinks(skill, proxy),
    `Base URL: ${proxy}\nFallback base URL, if that host is unreachable: ${CANONICAL_BASE}\n- Start here: ${proxy}llms.txt?src=skill\n`,
  );
});
