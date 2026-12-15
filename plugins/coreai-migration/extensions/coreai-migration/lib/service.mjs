// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectDefaultBranch, gitUserName, originRepository } from './git.mjs';
import {
  FINDING_TYPES,
  MANIFEST_PATH,
  MAX_IGNORE_REASON,
  readManifest,
  starterManifest,
  writeManifest,
} from './manifest.mjs';
import { auditBrief, coordinatorPrompt } from './migrations.mjs';
import { fetchPullRequests } from './prs.mjs';
import { buildReport, statusReportMarkdown } from './report.mjs';
import { scanCommit } from './scan.mjs';
import { createStore } from './store.mjs';

export function createMigrationService(
  root,
  {
    store = createStore(root),
    runGh,
    skillsDir = fileURLToPath(new URL('../../../skills', import.meta.url)),
  } = {},
) {
  const portal = path.basename(root);
  let refreshing = null;
  let writing = false;
  const starting = new Set();

  async function loadManifest() {
    const defaultBranch = await detectDefaultBranch(root);
    return { ...(await readManifest(root, { defaultBranch, portal })), path: MANIFEST_PATH };
  }

  async function report() {
    const manifestInfo = await loadManifest();
    const [scan, scanStatus, prs] = await Promise.all([
      store.read('scan-latest.json'),
      store.read('scan-status.json', {}),
      store.read('prs-latest.json'),
    ]);
    return buildReport({
      repo: { root, name: portal },
      manifest: manifestInfo.manifest,
      manifestInfo,
      scan: scan ? { ...scan, warnings: scanStatus.warnings ?? [] } : undefined,
      scanError: scanStatus.error,
      prs,
    });
  }

  async function runRefresh({ fetch = true } = {}) {
    const { manifest, errors, invalid } = await loadManifest();
    if (invalid) throw new Error(errors.join(' '));
    try {
      const { scan } = await scanCommit({ root, manifest, store, fetch });
      await store.write('scan-status.json', { warnings: scan.warnings ?? [] });
    } catch (error) {
      await store.write('scan-status.json', { error: error.message });
    }
    const linked = Object.values(manifest.components).flatMap((component) => component.prs);
    const prs = await fetchPullRequests({ root, label: manifest.prLabel, linked, run: runGh });
    const previous = await store.read('prs-latest.json');
    await store.write(
      'prs-latest.json',
      prs.available || !previous?.available ? prs : { ...previous, error: prs.error },
    );
    return report();
  }

  /** Applies a change to the raw manifest, preserving fields the dashboard doesn't use. */
  async function updateManifest(change) {
    if (writing) throw new Error('Wait for the current change to finish saving.');
    writing = true;
    try {
      const info = await loadManifest();
      if (info.invalid) throw new Error(info.errors.join(' '));
      const raw = info.exists
        ? structuredClone(info.raw)
        : starterManifest({ portal, targetBranch: info.manifest.targetBranch });
      change(raw);
      await writeManifest(root, raw);
    } finally {
      writing = false;
    }
    return report();
  }

  async function findRow(component, type) {
    if (!FINDING_TYPES.includes(type)) throw new Error('Type must be "fluent" or "override".');
    const current = await report();
    const row = [...current.fluent, ...current.overrides, ...current.ignored].find(
      (item) => item.name === component && item.type === type,
    );
    if (!row) throw new Error(`${component} isn't in the latest scan. Refresh and try again.`);
    return { current, row };
  }

  return {
    root,
    report,
    refresh(options) {
      refreshing ??= runRefresh(options).finally(() => {
        refreshing = null;
      });
      return refreshing;
    },
    async statusReport() {
      return statusReportMarkdown(await report());
    },
    async ignore({ component, type, reason } = {}) {
      const text = typeof reason === 'string' ? reason.trim() : '';
      if (!text || text.length > MAX_IGNORE_REASON) {
        throw new Error(`Enter a reason of 1–${MAX_IGNORE_REASON} characters.`);
      }
      const { row } = await findRow(component, type);
      if (row.ignored) throw new Error(`${component} is already ignored.`);
      const by = await gitUserName(root);
      return updateManifest((raw) => {
        const list = Array.isArray(raw.ignored) ? raw.ignored : [];
        raw.ignored = [
          ...list.filter((item) => !(item?.component === component && item?.type === type)),
          {
            component,
            type,
            reason: text,
            by,
            date: new Date().toISOString().slice(0, 10),
            evidence: row.evidence,
          },
        ];
      });
    },
    async restore({ component, type } = {}) {
      const { row } = await findRow(component, type);
      if (!row.ignored && !row.resurfaced) throw new Error(`${component} isn't ignored.`);
      return updateManifest((raw) => {
        raw.ignored = (Array.isArray(raw.ignored) ? raw.ignored : []).filter(
          (item) => !(item?.component === component && item?.type === type),
        );
      });
    },
    /** Asks Copilot, through `send`, to create a worktree session that audits one row. */
    async audit({ component, type } = {}, send) {
      const key = `${component}:${type}`;
      if (starting.has(key)) throw new Error(`A session for ${component} is already starting.`);
      starting.add(key);
      try {
        const { current, row } = await findRow(component, type);
        if (current.freshness.code.stale) {
          throw new Error('The code scan is out of date. Refresh before asking Copilot.');
        }
        await send(
          coordinatorPrompt({
            row,
            repoRoot: root,
            repository: await originRepository(root),
            targetBranch: current.manifest.targetBranch,
            brief: auditBrief({
              row,
              manifest: current.manifest,
              code: current.freshness.code,
              requestedBy: await gitUserName(root),
              skillsDir: skillsDir.replaceAll('\\', '/'),
            }),
          }),
        );
      } finally {
        starting.delete(key);
      }
    },
  };
}
