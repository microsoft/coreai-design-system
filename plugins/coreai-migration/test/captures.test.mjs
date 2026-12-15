// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  componentEvidenceBrief,
  componentEvidenceDirectory,
  captureBrief,
  captureDirectory,
  readComponentEvidenceResult,
  readCaptureResult,
} from '../extensions/coreai-migration/lib/captures.mjs';
import { createMigrationService } from '../extensions/coreai-migration/lib/service.mjs';
import { scanSource } from '../extensions/coreai-migration/lib/source-scan.mjs';
import { createStore } from '../extensions/coreai-migration/lib/store.mjs';

const COMMIT = 'a'.repeat(40);

async function migratedRepo(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'coreai-capture-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  const store = createStore(root, path.join(root, 'cache'));
  const files = {
    'src/settings.tsx': `import { Button } from '@coreai-ds/react-components';\nconst a = <Button />;`,
    'src/b.tsx': `import { Label } from '@fluentui/react-components';\nconst b = <Label />;`,
  };
  const findings = Object.fromEntries(
    Object.entries(files).map(([file, text]) => [file, scanSource(file, text)]),
  );
  await store.write('scan-latest.json', {
    commit: COMMIT,
    commitDate: '2026-12-10T00:00:00Z',
    ref: 'origin/main',
    scannedAt: new Date().toISOString(),
    files: Object.keys(files).map((file, index) => ({ path: file, blob: `blob${index}` })),
    findings,
    notAssessed: [],
    installed: { '@coreai-ds/react-components': ['0.12.0'] },
  });
  return { root, store };
}

test('requestCapture asks for sign-in once, saves it, and stays pending until a newer result', async (t) => {
  const { root, store } = await migratedRepo(t);
  const service = createMigrationService(root, { store });

  await assert.rejects(service.requestCapture({ component: 'Label' }), /isn't awaiting/);
  await assert.rejects(service.requestCapture({ component: 'Button' }), /gets past sign-in/);

  const prompt = await service.requestCapture({ component: 'Button', auth: 'fixtures' });
  assert.match(prompt, /Capture Button before and after/);
  assert.match(prompt, /test fixtures and mock data/);
  assert.match(prompt, /src\/settings\.tsx/);
  const manifest = JSON.parse(
    await readFile(path.join(root, '.github', 'coreai-migration.json'), 'utf8'),
  );
  assert.deepEqual(manifest.preview, { auth: 'fixtures' });

  let state = (await service.report()).captures.Button;
  assert.equal(state.pending, true);
  await assert.rejects(service.requestCapture({ component: 'Button' }), /already being captured/);

  const directory = captureDirectory(store.directory, 'Button');
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, '01-settings-before.png'), 'png');
  await writeFile(path.join(directory, '01-settings-after.png'), 'png');
  await writeFile(
    path.join(directory, 'result.json'),
    JSON.stringify({
      status: 'ready',
      completedAt: new Date(Date.now() + 1000).toISOString(),
      after: { ref: 'origin/main', commit: COMMIT },
      shots: [
        { page: 'Settings', before: '01-settings-before.png', after: '01-settings-after.png' },
      ],
    }),
  );
  state = (await service.report()).captures.Button;
  assert.equal(state.pending, undefined);
  assert.equal(state.result.status, 'ready');
  const image = await service.captureImage('Button', '01-settings-after.png');
  assert.equal(image.type, 'image/png');
  await assert.rejects(service.captureImage('Button', 'result.json'), /Unknown screenshot/);

  // The portal's saved sign-in choice is reused without asking again.
  assert.match(await service.requestCapture({ component: 'Button' }), /Capture Button/);
});

test('component work screenshots stay pinned to the current commit and never attach or verify', async (t) => {
  const { root, store } = await migratedRepo(t);
  const service = createMigrationService(root, { store });

  await assert.rejects(
    service.requestComponentEvidence({ component: 'Label' }),
    /gets past sign-in/,
  );
  const prompt = await service.requestComponentEvidence({
    component: 'Label',
    auth: 'fixtures',
  });
  assert.match(prompt, /Capture Label work screenshots/);
  assert.match(prompt, /current UI/);
  assert.match(prompt, /Don't change product code, commit, push, or attach screenshots/);

  const directory = componentEvidenceDirectory(store.directory, 'Label');
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, '01-settings.png'), 'png');
  await writeFile(
    path.join(directory, 'result.json'),
    JSON.stringify({
      status: 'ready',
      completedAt: new Date(Date.now() + 1000).toISOString(),
      commit: COMMIT,
      shots: [{ page: 'Settings', route: '/settings', image: '01-settings.png' }],
    }),
  );
  const state = (await service.report()).componentEvidence.Label;
  assert.equal(state.result.status, 'ready');
  assert.deepEqual(state.result.shots[0], {
    page: 'Settings',
    route: '/settings',
    image: '01-settings.png',
    note: undefined,
  });
  assert.equal(
    (await service.componentEvidenceImage('Label', '01-settings.png')).type,
    'image/png',
  );
  await assert.rejects(
    service.componentEvidenceImage('Label', '../secret.png'),
    /Unknown screenshot/,
  );
});

test('capture results only reference image files saved in the capture folder', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'coreai-capture-result-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  assert.equal(await readCaptureResult(directory), undefined);
  await writeFile(path.join(directory, 'a-before.png'), 'png');
  await writeFile(path.join(directory, 'a-after.png'), 'png');
  await writeFile(
    path.join(directory, 'result.json'),
    JSON.stringify({
      status: 'ready',
      shots: [
        { page: 'Escapes', before: '../secret.png', after: 'a-after.png' },
        { page: 'Missing', before: 'a-before.png', after: 'missing.png' },
        { page: 'Home', before: 'a-before.png', after: 'a-after.png' },
      ],
      pr: { number: 4, url: 'https://evil.example/pr/4' },
    }),
  );
  const result = await readCaptureResult(directory);
  assert.deepEqual(
    result.shots.map((shot) => shot.page),
    ['Home'],
  );
  assert.equal(result.pr, undefined);

  await writeFile(path.join(directory, 'result.json'), JSON.stringify({ status: 'ready' }));
  assert.equal((await readCaptureResult(directory)).status, 'failed');
});

test('component evidence results accept only saved images and safe skipped paths', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'coreai-component-evidence-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  assert.equal(await readComponentEvidenceResult(directory), undefined);
  await writeFile(path.join(directory, 'settings.png'), 'png');
  await writeFile(
    path.join(directory, 'result.json'),
    JSON.stringify({
      status: 'ready',
      commit: COMMIT,
      shots: [
        { page: 'Unsafe', image: '../secret.png' },
        { page: 'Missing', image: 'missing.png' },
        { page: 'Settings', image: 'settings.png' },
      ],
      skipped: [{ path: 'src/a.tsx', reason: 'Route unavailable' }, { reason: 'No path' }],
    }),
  );
  const result = await readComponentEvidenceResult(directory);
  assert.deepEqual(
    result.shots.map((shot) => shot.page),
    ['Settings'],
  );
  assert.deepEqual(result.skipped, [{ path: 'src/a.tsx', reason: 'Route unavailable' }]);
});

test('component evidence brief is pinned to current source and local only', () => {
  const brief = componentEvidenceBrief({
    component: {
      name: 'Label',
      locations: [{ path: 'src/settings.tsx', line: 2, label: 'Fluent Label' }],
    },
    manifest: { preview: { auth: 'fixtures', command: 'npm run dev' } },
    code: { commit: COMMIT, ref: 'origin/main' },
    request: { requestedAt: '2026-12-12T00:00:00Z', requestedBy: 'Test' },
    outputDir: 'C:\\cache\\component-evidence\\Label',
  });
  assert.match(brief, /current implementation/);
  assert.match(brief, /src\/settings\.tsx:2/);
  assert.match(brief, /Capture this commit only/);
  assert.match(brief, /don't change product code, commit, push, or attach screenshots/i);
  assert.match(brief, /test fixtures and mock data/);
});

test('capture brief picks the before commit and PR from the linked pull requests', () => {
  const component = {
    name: 'Button',
    prs: [{ number: 12, status: 'merged' }],
    locations: [{ state: 'coreai', path: 'src/a.tsx', line: 3, label: 'Button' }],
  };
  const brief = captureBrief({
    component,
    manifest: { preview: { auth: 'signed-in', command: 'npm run dev' } },
    code: { commit: COMMIT, ref: 'origin/main' },
    request: { requestedAt: '2026-12-12T00:00:00Z', requestedBy: 'Test' },
    outputDir: 'C:\\cache\\captures\\Button',
  });
  assert.match(brief, /first parent of the merge commit of #12/);
  assert.match(brief, /gh pr comment --attach/);
  assert.match(brief, /ask me to sign in there/);
  assert.match(brief, /npm run dev/);
  assert.match(brief, /C:\/cache\/captures\/Button/);
  assert.match(brief, /Don't mark Button as verified/);
});

test('capture brief compares an open PR against its own base, not the target branch', () => {
  const brief = captureBrief({
    component: {
      name: 'Label',
      prs: [
        { number: 12, status: 'merged' },
        { number: 31, status: 'draft', branch: 'octo/migrate-label' },
      ],
      locations: [],
    },
    manifest: { preview: { auth: 'fixtures' } },
    code: { commit: COMMIT, ref: 'origin/main' },
    request: { requestedAt: '2026-12-12T00:00:00Z' },
    outputDir: '/cache/captures/Label',
  });
  assert.match(brief, /After: the head commit of #31 \(octo\/migrate-label\)/);
  assert.match(brief, /git fetch origin pull\/31\/head/);
  assert.match(brief, /Before: the merge base of #31's base branch/);
  assert.match(brief, /"after":\{"ref":"pull\/31\/head","commit":"<headRefOid>"\}/);
  assert.match(brief, /#31's description with gh pr edit --attach/);
  assert.doesNotMatch(brief, new RegExp(COMMIT));
});
