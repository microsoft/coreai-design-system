// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  controlId,
  destinationCategory,
  errorCategory,
  referrerCategory,
  resourceType,
  scrollMilestone,
  scrollPercent,
  sitePath,
} from '../src/telemetry/privacy.mjs';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(appRoot, file), 'utf8');
const origin = 'https://microsoft.github.io';
const basePath = '/coreai-design-system/';

// Minimal element stand-in: supports `tag`, `#id`, `[attr]`, `[attr="value"]` and
// `[attr^="prefix"]` selectors, including comma-separated lists.
function element(tagName, attributes = {}, parent = null, textContent = '') {
  const node = {
    tagName: tagName.toUpperCase(),
    textContent,
    parent,
    getAttribute: (name) => (name in attributes ? attributes[name] : null),
    matches(selector) {
      return selector.split(',').some((part) => {
        const s = part.trim();
        if (s.startsWith('#')) return attributes.id === s.slice(1);
        const attribute = /^\[([a-z-]+)(?:(\^?=)"([^"]*)")?\]$/.exec(s);
        if (attribute) {
          const [, name, operator, value] = attribute;
          if (!(name in attributes)) return false;
          if (!operator) return true;
          return operator === '=' ? attributes[name] === value : attributes[name].startsWith(value);
        }
        return node.tagName === s.toUpperCase();
      });
    },
    closest(selector) {
      for (let current = node; current; current = current.parent)
        if (current.matches(selector)) return current;
      return null;
    },
  };
  return node;
}

test('control IDs prefer explicit names and never read element text', () => {
  const main = element('main');
  const named = element('div', { 'data-telemetry': 'copy/Starter Prompt' }, main);
  const button = element('button', {}, named, 'jane@example.com secret');
  assert.equal(controlId(button, { basePath, currentOrigin: origin }), 'copy/starter-prompt');

  const unnamed = element('button', { id: 'fui-r12' }, main, 'Delete account 12345');
  const id = controlId(unnamed, { basePath, currentOrigin: origin });
  assert.equal(id, 'main/button');
  assert.doesNotMatch(id, /delete|12345|fui/);
});

test('link control IDs keep only the site path or the destination category', () => {
  const nav = element('nav');
  const internal = element(
    'a',
    { href: '/coreai-design-system/components/Button/?token=abc#usage' },
    nav,
  );
  assert.equal(
    controlId(internal, { basePath, currentOrigin: origin }),
    'navigation/link/components/button/',
  );
  const external = element('a', { href: 'https://github.com/someone/private?x=1' }, nav);
  assert.equal(controlId(external, { basePath, currentOrigin: origin }), 'navigation/link/github');
  const anchor = element('a', { href: '#private-heading' }, nav);
  assert.equal(controlId(anchor, { basePath, currentOrigin: origin }), 'navigation/link/anchor');
  const radio = element('input', { type: 'radio', value: 'jane@example.com' }, nav);
  assert.equal(controlId(radio, { basePath, currentOrigin: origin }), 'navigation/input-radio');
  const example = element('div', { 'data-example-id': 'button-default' });
  const inside = element('button', {}, example);
  assert.equal(
    controlId(inside, { basePath, currentOrigin: origin }),
    'example:button-default/button',
  );
});

test('referrers, destinations and paths are reduced to coarse values', () => {
  assert.equal(referrerCategory('', origin), 'none');
  assert.equal(
    referrerCategory('https://www.bing.com/search?q=private+words', origin),
    'search-engine',
  );
  assert.equal(referrerCategory(`${origin}/coreai-design-system/faq/`, origin), 'internal');
  assert.equal(referrerCategory('https://intranet.example.com/team/page?id=7', origin), 'other');
  assert.equal(destinationCategory('mailto:someone@example.com', origin), 'email');
  assert.equal(destinationCategory('https://www.npmjs.com/package/x', origin), 'npm');
  assert.equal(sitePath('/coreai-design-system/llms.txt?src=x#top', basePath), '/llms.txt');
  assert.equal(resourceType('/components/Button.md'), 'md');
  assert.equal(resourceType('/components/Button/'), 'html');
});

test('errors are reduced to a standard category without message or stack', () => {
  const error = new TypeError('token=abc123 failed for jane@example.com');
  assert.equal(errorCategory(error), 'typeerror');
  const custom = Object.assign(new Error('secret'), { name: 'Secret jane@example.com' });
  assert.equal(errorCategory(custom), 'error');
  assert.equal(errorCategory('raw message'), 'string');
  assert.equal(errorCategory({ reason: 'x' }), 'non-error');
});

test('scroll depth is a bounded percentage with fixed milestones', () => {
  assert.equal(scrollPercent(0, 500, 2000), 25);
  assert.equal(scrollPercent(1500, 500, 2000), 100);
  assert.equal(scrollPercent(0, 800, 400), 100);
  assert.equal(scrollPercent(0, 0, 0), 0);
  assert.equal(scrollMilestone(74), 50);
  assert.equal(scrollMilestone(10), 0);
});

test('the browser client is opt-in, cookieless and storage-free', () => {
  const client = read('src/telemetry/client.ts');
  assert.match(client, /telemetryEnabled = connectionString !== ''/);
  for (const setting of [
    'disableCookiesUsage: true',
    'isStorageUseDisabled: true',
    'enableSessionStorageBuffer: false',
    'disableExceptionTracking: true',
    'enableUnhandledPromiseRejectionTracking: false',
    'disableAjaxTracking: true',
    'disableFetchTracking: true',
  ])
    assert.ok(client.includes(setting), setting);
  assert.match(client, /delete base\.refUri/);
  assert.match(client, /trace\.name = operation/);
  assert.ok(
    client.indexOf('utlDisableStorage();') < client.indexOf('new ApplicationInsights('),
    'storage is disabled before the SDK initializes',
  );
});

test('search telemetry sends counts, never the query', () => {
  const tree = read('src/reference-proof/NavigationTree.tsx');
  const calls = [...tree.matchAll(/trackEvent\(TELEMETRY_EVENTS\.search\w+,\s*\{([^}]*)\}/g)];
  assert.equal(calls.length, 2);
  for (const [, properties] of calls) assert.doesNotMatch(properties, /query|needle|excerpt/);
});

test('session replay tools are not loaded', () => {
  const sources = fs
    .readdirSync(path.join(appRoot, 'src'), { recursive: true })
    .filter((file) => /\.(tsx?|mjs)$/.test(file))
    .map((file) => read(path.join('src', file)))
    .join('\n');
  assert.doesNotMatch(sources, /clarity\.ms|hotjar|fullstory/i);
});
