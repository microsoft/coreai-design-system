// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { normalizeManifest } from '../extensions/coreai-migration/lib/manifest.mjs';
import { scanCommit } from '../extensions/coreai-migration/lib/scan.mjs';
import { createStore } from '../extensions/coreai-migration/lib/store.mjs';

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

async function write(root, file, content) {
  await mkdir(path.dirname(path.join(root, file)), { recursive: true });
  await writeFile(path.join(root, file), content);
}

async function fixtureRepo() {
  const root = await mkdtemp(path.join(tmpdir(), 'coreai-migration-repo-'));
  git(root, 'init', '--quiet', '--initial-branch=main');
  git(root, 'config', 'user.email', 'test@example.com');
  git(root, 'config', 'user.name', 'Test');
  git(root, 'config', 'commit.gpgsign', 'false');
  git(root, 'config', 'core.autocrlf', 'false');
  await write(
    root,
    'src/a.tsx',
    "import { Button } from '@fluentui/react-components';\nexport const A = () => <Button />;\n",
  );
  await write(
    root,
    'src/b.tsx',
    "import { Card } from '@coreai-ds/react-components';\nexport const B = () => <Card />;\n",
  );
  await write(root, 'src/a.test.tsx', "import { Menu } from '@fluentui/react';\n");
  await write(
    root,
    'package-lock.json',
    JSON.stringify({
      packages: { 'node_modules/@coreai-ds/react-components': { version: '0.12.0' } },
    }),
  );
  git(root, 'add', '.');
  git(root, 'commit', '--quiet', '-m', 'initial');
  return root;
}

const manifest = normalizeManifest(
  { version: 1, targetBranch: 'main' },
  { defaultBranch: 'main', portal: 'fixture' },
).manifest;

const comparable = (scan) => ({
  commit: scan.commit,
  files: scan.files,
  findings: scan.findings,
  installed: scan.installed,
  notAssessed: scan.notAssessed,
});

test('scans the committed tree incrementally and deterministically', async (t) => {
  const root = await fixtureRepo();
  const cacheRoot = await mkdtemp(path.join(tmpdir(), 'coreai-migration-cache-'));
  t.after(() => Promise.all([rm(root, { recursive: true }), rm(cacheRoot, { recursive: true })]));
  const store = createStore(root, cacheRoot);

  const first = await scanCommit({ root, manifest, store, fetch: false });
  assert.equal(first.reused, false);
  assert.equal(first.readFiles, 2);
  assert.deepEqual(
    first.scan.files.map((file) => file.path),
    ['src/a.tsx', 'src/b.tsx'],
  );
  assert.deepEqual(first.scan.installed, { '@coreai-ds/react-components': ['0.12.0'] });

  const repeat = await scanCommit({ root, manifest, store, fetch: false });
  assert.equal(repeat.reused, true);
  assert.deepEqual(comparable(repeat.scan), comparable(first.scan));

  await write(
    root,
    'src/a.tsx',
    "import { Button } from '@coreai-ds/react-components';\nexport const A = () => <Button />;\n",
  );
  await write(root, 'src/c.tsx', "import { Menu } from '@fluentui/react';\n");
  const uncommitted = await scanCommit({ root, manifest, store, fetch: false });
  assert.equal(uncommitted.reused, true, 'uncommitted changes must not affect the scan');

  git(root, 'add', '.');
  git(root, 'commit', '--quiet', '-m', 'migrate button');
  const incremental = await scanCommit({ root, manifest, store, fetch: false });
  assert.equal(incremental.readFiles, 2, 'only the changed and new files are read');

  const freshStore = createStore(root, await mkdtemp(path.join(cacheRoot, 'fresh-')));
  const full = await scanCommit({ root, manifest, store: freshStore, fetch: false });
  assert.equal(full.readFiles, 3);
  assert.deepEqual(comparable(incremental.scan), comparable(full.scan));
});

test('reports a missing target branch instead of scanning something else', async (t) => {
  const root = await fixtureRepo();
  const cacheRoot = await mkdtemp(path.join(tmpdir(), 'coreai-migration-cache-'));
  t.after(() => Promise.all([rm(root, { recursive: true }), rm(cacheRoot, { recursive: true })]));
  await assert.rejects(
    scanCommit({
      root,
      manifest: { ...manifest, targetBranch: 'release' },
      store: createStore(root, cacheRoot),
      fetch: false,
    }),
    /Branch "release" was not found/,
  );
});
