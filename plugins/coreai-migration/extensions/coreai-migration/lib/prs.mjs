// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { execFile } from 'node:child_process';

const FIELDS =
  'number,title,url,state,isDraft,mergedAt,closedAt,updatedAt,author,reviewDecision,statusCheckRollup,labels,headRefName,body';
const FAILING = new Set(['FAILURE', 'ERROR', 'TIMED_OUT', 'CANCELLED', 'ACTION_REQUIRED']);
const PASSING = new Set(['SUCCESS', 'NEUTRAL', 'SKIPPED']);

const TOKEN_VARIABLES = ['GH_TOKEN', 'GITHUB_TOKEN'];
const AUTH_FAILURE = /\b401\b|Bad credentials|token .* is invalid/i;

function execGh(cwd, args, env, timeout) {
  return new Promise((resolve, reject) => {
    execFile(
      'gh',
      args,
      { cwd, env, timeout, maxBuffer: 64 * 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        if (error) {
          const detail = String(stderr || error.message).trim();
          reject(new Error(error.code === 'ENOENT' ? 'GitHub CLI (gh) is not installed.' : detail));
        } else {
          resolve(stdout);
        }
      },
    );
  });
}

export async function runGh(cwd, args, { timeout = 30000 } = {}) {
  // A global GH_HOST overrides gh's host detection from the repository remote,
  // which breaks PR lookups for GitHub Enterprise portals.
  const env = { ...process.env };
  delete env.GH_HOST;
  try {
    return await execGh(cwd, args, env, timeout);
  } catch (error) {
    // gh also sends GH_TOKEN to *.ghe.com hosts, so a github.com token there
    // hides a valid stored sign-in. Retry once with the stored sign-in.
    if (!AUTH_FAILURE.test(error.message) || !TOKEN_VARIABLES.some((name) => env[name])) {
      throw error;
    }
    for (const name of TOKEN_VARIABLES) delete env[name];
    return execGh(cwd, args, env, timeout);
  }
}

export function summarizeChecks(rollup) {
  let failing = 0;
  let pending = 0;
  let passing = 0;
  for (const check of Array.isArray(rollup) ? rollup : []) {
    const result = String(check.conclusion || check.state || '').toUpperCase();
    const status = String(check.status || '').toUpperCase();
    if (FAILING.has(result)) failing += 1;
    else if (PASSING.has(result)) passing += 1;
    else if (result === 'PENDING' || (status && status !== 'COMPLETED') || !result) pending += 1;
  }
  const total = failing + pending + passing;
  const state = failing ? 'failing' : pending ? 'pending' : total ? 'passing' : 'none';
  return { state, failing, pending, passing, total };
}

/**
 * Reads the component names a migration PR declares with a
 * "CoreAI-Migration: Accordion, Label" line in its description.
 */
export function parseMigrationMarker(body) {
  const names = [];
  for (const match of String(body ?? '').matchAll(/^\s*CoreAI-Migration:\s*(.+?)\s*$/gim)) {
    for (const name of match[1].split(',')) {
      const trimmed = name.trim();
      if (/^[A-Z][\w$]*$/.test(trimmed)) names.push(trimmed);
    }
  }
  return [...new Set(names)];
}

export function classifyPr(raw) {
  const state = String(raw.state).toUpperCase();
  const status =
    state === 'MERGED'
      ? 'merged'
      : state === 'CLOSED'
        ? 'closed-unmerged'
        : raw.isDraft
          ? 'draft'
          : 'open';
  return {
    number: raw.number,
    title: raw.title,
    url: raw.url,
    status,
    author: raw.author?.login,
    updatedAt: raw.updatedAt,
    mergedAt: raw.mergedAt ?? undefined,
    closedAt: raw.closedAt ?? undefined,
    review: raw.reviewDecision || 'NONE',
    checks: summarizeChecks(raw.statusCheckRollup),
    labels: (raw.labels ?? []).map((label) => label.name).sort(),
    branch: raw.headRefName || undefined,
    declares: parseMigrationMarker(raw.body),
  };
}

/**
 * Reads PRs carrying the migration label plus PRs linked from the manifest.
 * Matching never guesses from titles or branch names; a PR links itself to a
 * component only through the manifest or an explicit CoreAI-Migration line.
 */
export async function fetchPullRequests({ root, label, linked, run = runGh }) {
  const checkedAt = new Date().toISOString();
  try {
    const labelled = JSON.parse(
      await run(root, [
        'pr',
        'list',
        '--state',
        'all',
        '--label',
        label,
        '--limit',
        '200',
        '--json',
        FIELDS,
      ]),
    );
    const byNumber = new Map(labelled.map((raw) => [raw.number, raw]));
    const errors = [];
    for (const number of [...new Set(linked)].sort((a, b) => a - b)) {
      if (byNumber.has(number)) continue;
      try {
        byNumber.set(
          number,
          JSON.parse(await run(root, ['pr', 'view', String(number), '--json', FIELDS])),
        );
      } catch (error) {
        errors.push(`PR #${number}: ${error.message}`);
      }
    }
    return {
      available: true,
      checkedAt,
      label,
      errors,
      pullRequests: [...byNumber.values()].map(classifyPr).sort((a, b) => a.number - b.number),
    };
  } catch (error) {
    return { available: false, checkedAt, label, error: error.message, pullRequests: [] };
  }
}
