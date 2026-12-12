// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { exec } from 'node:child_process';

const COREAI_NPM_PACKAGE = '@coreai-ds/react-components';
export const LATEST_VERSION_URL = 'https://registry.npmjs.org/@coreai-ds%2freact-components/latest';
const STABLE_VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function compareStableVersions(left, right) {
  if (!STABLE_VERSION.test(left) || !STABLE_VERSION.test(right)) return undefined;
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

export function runNpm(cwd, args, { timeout = 20000 } = {}) {
  return new Promise((resolve, reject) => {
    // npm is a .cmd shim on Windows, which Node only runs through a shell.
    // Callers pass fixed arguments, so no user input reaches the shell.
    exec(
      ['npm', ...args].join(' '),
      { cwd, timeout, windowsHide: true },
      (error, stdout, stderr) => {
        if (error)
          reject(
            new Error(
              String(stderr || error.message)
                .trim()
                .split('\n')
                .at(-1),
            ),
          );
        else resolve(stdout);
      },
    );
  });
}

function stableVersion(value) {
  if (typeof value !== 'string' || !STABLE_VERSION.test(value)) {
    throw new Error('The npm latest tag did not return a stable version.');
  }
  return value;
}

/**
 * Reads the npm `latest` tag through the portal's npm configuration first, so
 * private registries and proxies apply, then falls back to the public registry.
 */
export async function fetchLatestVersion({
  root,
  run = runNpm,
  fetchImpl = globalThis.fetch,
} = {}) {
  const checkedAt = new Date().toISOString();
  const errors = [];
  if (root) {
    try {
      const output = await run(root, ['view', COREAI_NPM_PACKAGE, 'dist-tags.latest', '--json']);
      return { version: stableVersion(JSON.parse(output)), checkedAt, source: 'npm' };
    } catch (error) {
      errors.push(`npm view: ${error.message}`);
    }
  }
  try {
    const response = await fetchImpl(LATEST_VERSION_URL, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { version } = await response.json();
    return { version: stableVersion(version), checkedAt, source: 'registry' };
  } catch (error) {
    errors.push(`registry: ${error.message}`);
  }
  return { checkedAt, error: `Could not read the npm latest version (${errors.join('; ')}).` };
}

export function upgradeAvailability({
  versions,
  latest,
  codeStale,
  manifestErrors = [],
  request,
  now = new Date(),
}) {
  const installed = versions.installed;
  const reasons = [];
  const target = latest?.version;
  const comparisons = installed.map((version) => compareStableVersions(version, target ?? ''));
  const complete =
    installed.length > 0 && comparisons.every((value) => value !== undefined && value >= 0);
  const pending =
    request &&
    !(
      installed.length &&
      installed.every(
        (version) => (compareStableVersions(version, request.targetVersion) ?? -1) >= 0,
      )
    )
      ? request
      : undefined;
  const checkedAt = Date.parse(latest?.checkedAt ?? '');

  if (manifestErrors.length)
    reasons.push('Resolve the migration manifest errors before requesting an upgrade.');
  if (codeStale) reasons.push('Refresh the code scan before requesting an upgrade.');
  if (latest?.error) reasons.push(latest.error);
  else if (!target || compareStableVersions(target, target) === undefined) {
    reasons.push('The latest stable npm version is unknown. Refresh to check it.');
  } else if (!Number.isFinite(checkedAt) || now.getTime() - checkedAt > MAX_AGE_MS) {
    reasons.push('The npm version check is out of date. Refresh before requesting an upgrade.');
  }
  if (!installed.length)
    reasons.push('No installed CoreAI package version was found in the lockfile.');
  else if (installed.some((version) => compareStableVersions(version, version) === undefined)) {
    reasons.push('An installed version is not a stable release. Review its upgrade manually.');
  } else if (complete)
    reasons.push('All installed CoreAI versions are already at or above this release.');
  else if (comparisons.some((value) => value > 0)) {
    reasons.push(
      'Some installed CoreAI versions are newer than this release. Review the mixed versions manually.',
    );
  }
  if (pending) reasons.push('An upgrade has already been requested. Check its worktree session.');

  const warnings = [];
  if (versions.documented && target && versions.documented !== target) {
    warnings.push(
      `The documentation describes ${versions.documented}; npm latest is ${target}. Check compatibility before updating.`,
    );
  }
  return {
    canStart: reasons.length === 0,
    targetVersion: target,
    latest,
    pending,
    reasons,
    warnings,
  };
}

export function upgradeBrief({ report, targetVersion, skillsDir }) {
  return [
    `Upgrade @coreai-ds/react-components to exactly ${targetVersion} in this repository.`,
    'The user confirmed creating or reusing a tracking issue and opening a linked draft pull request after successful validation.',
    `Scanned installed versions: ${report.versions.installed.join(', ')}.`,
    `Evidence: commit ${report.freshness.code.commit} on ${report.freshness.code.ref}. Recheck the current checkout.`,
    '',
    `Follow the migration-only coreai-migration-upgrade skill. If unavailable, read ${skillsDir}/coreai-migration-upgrade/SKILL.md.`,
    'Repository and user guidance still applies; this does not replace existing issue, PR, package-management, or validation workflows.',
    'First search for an existing open CoreAI upgrade issue and PR for this exact target version. Reuse an unambiguous match; ask if multiple candidates match. Do not duplicate or take over another branch.',
    'Recheck the npm latest tag. If it differs from the confirmed version, stop and ask instead of changing the target.',
    'Update only the CoreAI dependency declarations (including npm aliases) and the associated lockfile entries using the existing package manager. Do not rename imports or migrate components.',
    'Stop and ask about peer dependency conflicts, missing APIs, visual or behavior changes, and any required wider upgrade. Do not force installs or weaken validation.',
    'Create or reuse the tracking issue before editing. Run the required targeted checks. Only after they succeed, commit, push this worktree branch, and open a draft PR linked with Closes #<issue>.',
    'If checks fail or cannot run, report the blocker on the issue and in the conversation; do not claim success or open the PR.',
    'If publication times out or has unknown delivery, inspect the remote before retrying. Never blindly repeat issue or PR creation.',
    'Return the real issue and PR URLs, the old and new versions, the validation results, and any limitations. Do not merge.',
  ].join('\n');
}
