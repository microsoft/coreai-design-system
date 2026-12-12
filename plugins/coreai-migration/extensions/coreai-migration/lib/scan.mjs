// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { listTree, readBlobs, resolveTarget } from './git.mjs';
import { scopeKey, scopeMatcher } from './manifest.mjs';
import {
  RULES_VERSION,
  extensionOf,
  isScannable,
  legacyDeclaration,
  parseLockfileVersions,
  scanSource,
} from './source-scan.mjs';

const LOCKFILE = /(?:^|\/)(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock)$/;
const PACKAGE_JSON = /(?:^|\/)package\.json$/;
const MAX_FILE_BYTES = 1024 * 1024;

function cacheKey(entry) {
  return `${entry.blob}${extensionOf(entry.path)}`;
}

/**
 * Scans the target branch commit. Findings are cached by blob hash, so only
 * files whose contents changed since the last scan are read and parsed.
 */
export async function scanCommit({ root, manifest, store, fetch = true }) {
  const target = await resolveTarget(root, manifest.targetBranch, { fetch });
  const scope = scopeKey(manifest.scope);
  const previous = await store.read('scan-latest.json');
  if (
    previous?.commit === target.sha &&
    previous.rulesVersion === RULES_VERSION &&
    previous.scopeKey === scope
  ) {
    return { scan: { ...previous, warnings: target.warnings }, reused: true, readFiles: 0 };
  }

  const inScope = scopeMatcher(manifest.scope);
  const tree = await listTree(root, target.sha);
  const files = tree.filter((entry) => isScannable(entry.path) && inScope(entry.path));
  const lockfiles = tree.filter(
    (entry) => LOCKFILE.test(entry.path) && !entry.path.includes('node_modules/'),
  );
  const packageJsons = tree.filter(
    (entry) => PACKAGE_JSON.test(entry.path) && !entry.path.includes('node_modules/'),
  );

  const stored = await store.read('file-cache.json');
  const cache = stored?.rulesVersion === RULES_VERSION ? stored.entries : {};
  const missing = files.filter((entry) => !cache[cacheKey(entry)]);
  const blobs = await readBlobs(root, [
    ...missing.map((entry) => entry.blob),
    ...lockfiles.map((entry) => entry.blob),
    ...packageJsons.map((entry) => entry.blob),
  ]);

  const entries = {};
  const notAssessed = [];
  for (const entry of files) {
    const key = cacheKey(entry);
    if (cache[key]) {
      entries[key] = cache[key];
      continue;
    }
    const content = blobs.get(entry.blob);
    if (!content) {
      notAssessed.push({ path: entry.path, reason: 'Could not read file contents.' });
      continue;
    }
    if (content.length > MAX_FILE_BYTES) {
      entries[key] = { skipped: 'File is larger than 1 MB.' };
    } else if (content.includes(0)) {
      entries[key] = { skipped: 'Binary file.' };
    } else {
      try {
        entries[key] = scanSource(entry.path, content.toString('utf8'));
      } catch (error) {
        entries[key] = { skipped: `Could not scan: ${error.message}` };
      }
    }
  }

  const findings = {};
  for (const entry of files) {
    const result = entries[cacheKey(entry)];
    if (!result) continue;
    if (result.skipped) notAssessed.push({ path: entry.path, reason: result.skipped });
    else findings[entry.path] = result;
  }

  const installed = {};
  for (const entry of lockfiles) {
    const content = blobs.get(entry.blob);
    if (!content) continue;
    for (const [name, versions] of Object.entries(
      parseLockfileVersions(entry.path, content.toString('utf8')),
    )) {
      installed[name] = [...new Set([...(installed[name] ?? []), ...versions])].sort();
    }
  }

  const legacyDeclarations = {};
  for (const entry of packageJsons) {
    const content = blobs.get(entry.blob);
    const declared = content ? legacyDeclaration(content.toString('utf8')) : undefined;
    if (declared !== undefined) {
      legacyDeclarations[entry.path.replace(/\/?package\.json$/, '')] = declared;
    }
  }

  const scan = {
    commit: target.sha,
    commitDate: target.date,
    ref: target.ref,
    rulesVersion: RULES_VERSION,
    scopeKey: scope,
    scannedAt: new Date().toISOString(),
    files: files.map(({ path, blob }) => ({ path, blob })),
    findings,
    notAssessed,
    installed,
    legacyDeclarations,
  };
  await store.write('file-cache.json', { rulesVersion: RULES_VERSION, entries });
  await store.write('scan-latest.json', scan);
  return { scan: { ...scan, warnings: target.warnings }, reused: false, readFiles: missing.length };
}
