// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { startDashboardServer } from '../extensions/coreai-migration/lib/server.mjs';
import { createMigrationService } from '../extensions/coreai-migration/lib/service.mjs';
import { createStore } from '../extensions/coreai-migration/lib/store.mjs';
import {
  fetchLatestVersion,
  upgradeAvailability,
} from '../extensions/coreai-migration/lib/upgrades.mjs';

const now = new Date('2026-12-12T12:00:00Z');
const latest = { version: '0.12.1', checkedAt: now.toISOString() };
const versions = { installed: ['0.12.0'], documented: '0.12.1' };

test('only offers a stable forward upgrade with fresh version and scan evidence', () => {
  const availability = (changes = {}) =>
    upgradeAvailability({ versions, latest, codeStale: false, now, ...changes });
  assert.equal(availability().canStart, true);
  for (const changes of [
    { codeStale: true },
    { manifestErrors: ['Invalid target branch'] },
    { latest: undefined },
    { latest: { ...latest, error: 'Registry unavailable' } },
    { latest: { ...latest, version: '0.13.0-beta.1' } },
    { latest: { ...latest, checkedAt: '2026-12-10T12:00:00Z' } },
    { latest: { ...latest, checkedAt: 'invalid' } },
    { versions: { installed: [] } },
    { versions: { installed: ['0.12.1'] } },
    { versions: { installed: ['0.13.0'] } },
    { versions: { installed: ['0.11.0', '0.13.0'] } },
    { versions: { installed: ['0.12.0-beta.1'] } },
  ]) {
    const result = availability(changes);
    assert.equal(result.canStart, false, JSON.stringify(changes));
    assert.ok(result.reasons.length);
  }
  assert.equal(availability({ versions: { installed: ['0.9.9', '0.10.0'] } }).canStart, true);
  assert.equal(
    availability({ versions: { ...versions, documented: '0.11.0' } }).warnings.length,
    1,
  );
});

test('pending requests survive unknown versions and clear only when the target is installed', () => {
  const request = { targetVersion: '0.12.1', requestedAt: now.toISOString() };
  for (const installed of [[], ['0.12.0'], ['0.12.0', '0.12.1'], ['unknown']]) {
    const result = upgradeAvailability({ versions: { installed }, latest, request, now });
    assert.deepEqual(result.pending, request);
    assert.equal(result.canStart, false);
  }
  for (const installed of [['0.12.1'], ['0.13.0']]) {
    assert.equal(
      upgradeAvailability({ versions: { installed }, latest, request, now }).pending,
      undefined,
    );
  }
});

test('npm latest lookup uses the portal npm config, then the public registry', async () => {
  const unreachable = async () => {
    throw new Error('TLS handshake failure');
  };
  const viaNpm = await fetchLatestVersion({
    root: '/portal',
    run: async (cwd, args) => {
      assert.equal(cwd, '/portal');
      assert.deepEqual(args, ['view', '@coreai-ds/react-components', 'dist-tags.latest', '--json']);
      return '"0.12.1"\n';
    },
    fetchImpl: unreachable,
  });
  assert.deepEqual([viaNpm.version, viaNpm.source], ['0.12.1', 'npm']);

  const viaRegistry = await fetchLatestVersion({
    root: '/portal',
    run: unreachable,
    fetchImpl: async () => ({ ok: true, json: async () => ({ version: '0.12.1' }) }),
  });
  assert.deepEqual([viaRegistry.version, viaRegistry.source], ['0.12.1', 'registry']);

  const prerelease = await fetchLatestVersion({
    root: '/portal',
    run: async () => '"0.13.0-beta.1"',
    fetchImpl: unreachable,
  });
  assert.equal(prerelease.version, undefined);
  assert.match(prerelease.error, /npm view: .*stable version.*registry: TLS handshake failure/);
});

test('npm latest lookup rejects HTTP errors, prereleases, and invalid metadata explicitly', async () => {
  const success = await fetchLatestVersion({
    fetchImpl: async () => ({ ok: true, json: async () => ({ version: '0.12.1' }) }),
  });
  assert.equal(success.version, '0.12.1');
  for (const fetchImpl of [
    async () => ({ ok: false, status: 503 }),
    async () => ({ ok: true, json: async () => ({ version: '0.13.0-beta.1' }) }),
    async () => ({ ok: true, json: async () => ({}) }),
    async () => {
      throw new Error('Timed out');
    },
  ]) {
    const result = await fetchLatestVersion({ fetchImpl });
    assert.equal(result.version, undefined);
    assert.match(result.error, /Could not read the npm latest version/);
  }
});

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'coreai-upgrade-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  const store = createStore(root, path.join(root, 'cache'));
  await store.write('scan-latest.json', {
    commit: 'a'.repeat(40),
    ref: 'main',
    scannedAt: new Date().toISOString(),
    files: [],
    findings: {},
    installed: { '@coreai-ds/react-components': ['0.12.0'] },
    notAssessed: [],
  });
  let version = '0.12.1';
  const fetchLatest = async () => ({ version, checkedAt: new Date().toISOString() });
  await store.write('latest-version.json', await fetchLatest());
  const service = createMigrationService(root, { store, fetchLatest });
  return {
    service,
    store,
    setVersion: (value) => {
      version = value;
    },
  };
}

test('upgrade handoff pins confirmation, persists deduplication, and requires explicit clearing', async (t) => {
  const { service, store, setVersion } = await fixture(t);
  assert.equal((await service.report()).upgrade.canStart, true);
  assert.equal(
    await store.read('upgrade-request.json'),
    undefined,
    'preview has no request side effects',
  );
  setVersion('0.12.2');
  await assert.rejects(service.requestUpgrade('0.12.1'), /version changed/);
  assert.equal(await store.read('upgrade-request.json'), undefined);
  setVersion('0.12.1');
  const prompt = await service.requestUpgrade('0.12.1');
  assert.match(prompt, /Name: Upgrade CoreAI to 0\.12\.1/);
  assert.match(prompt, /linked draft PR/);
  assert.match(prompt, /coreai-migration-upgrade/);
  assert.match(prompt, /First search for an existing open CoreAI upgrade issue and PR/);
  assert.match(prompt, /Do not rename imports or migrate components/);
  assert.match(prompt, /Only after they succeed, commit, push/);
  assert.equal((await store.read('upgrade-request.json')).targetVersion, '0.12.1');
  await assert.rejects(service.requestUpgrade('0.12.1'), /already been requested/);
  const reopened = createMigrationService(service.root, { store });
  assert.equal((await reopened.report()).upgrade.canStart, false);
  await service.clearUpgrade();
  assert.equal((await service.report()).upgrade.canStart, true);
});

test('loopback upgrade endpoint requires authentication and confirmation before handing off', async (t) => {
  const { service, store } = await fixture(t);
  const prompts = [];
  let failSend = false;
  const server = await startDashboardServer({
    service,
    startMigration: async (prompt) => {
      prompts.push(prompt);
      if (failSend) throw new Error('Delivery unknown');
    },
  });
  t.after(() => server.close());
  const html = await (await fetch(server.url)).text();
  const token = html.match(/name="dashboard-token" content="([^"]+)"/)[1];
  const start = (headers = {}, body = { targetVersion: '0.12.1' }) =>
    fetch(`${server.url}api/upgrades/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  assert.equal((await start()).status, 403);
  assert.equal(prompts.length, 0);
  assert.equal(await store.read('upgrade-request.json'), undefined);
  const headers = { 'X-Dashboard-Token': token };
  assert.equal((await start(headers, { targetVersion: '0.12.0' })).status, 400);
  assert.equal(prompts.length, 0);
  const response = await start(headers);
  assert.equal(response.status, 200);
  assert.match((await response.json()).message, /creation is not yet confirmed/);
  assert.equal(prompts.length, 1);
  assert.equal((await start(headers)).status, 400);
  assert.equal(prompts.length, 1);
  await service.clearUpgrade();
  failSend = true;
  const failed = await start(headers);
  assert.equal(failed.status, 400);
  assert.match((await failed.json()).error, /could not be confirmed/);
  assert.ok(
    await store.read('upgrade-request.json'),
    'unknown delivery must retain the duplicate guard',
  );
});
