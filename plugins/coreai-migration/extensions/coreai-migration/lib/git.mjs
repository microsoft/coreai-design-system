// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { execFile, spawn } from 'node:child_process';

const GIT_ENV = { ...process.env, GIT_TERMINAL_PROMPT: '0' };

export function git(cwd, args, { timeout = 120000 } = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      'git',
      args,
      { cwd, env: GIT_ENV, timeout, maxBuffer: 512 * 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        if (error) {
          error.message = `git ${args[0]} failed: ${String(stderr || error.message).trim()}`;
          reject(error);
        } else {
          resolve(stdout);
        }
      },
    );
  });
}

export async function findRepoRoot(directory) {
  return (await git(directory, ['rev-parse', '--show-toplevel'])).trim();
}

export async function detectDefaultBranch(root) {
  try {
    const ref = (await git(root, ['symbolic-ref', '--quiet', 'refs/remotes/origin/HEAD'])).trim();
    if (ref) return ref.replace(/^refs\/remotes\/origin\//, '');
  } catch {
    // No origin HEAD; fall back to the checked-out branch.
  }
  try {
    const branch = (await git(root, ['rev-parse', '--abbrev-ref', 'HEAD'])).trim();
    if (branch && branch !== 'HEAD') return branch;
  } catch {
    // Fall through.
  }
  return 'main';
}

/**
 * Resolves the commit to scan. Prefers origin/<branch> so the dashboard reports
 * merged work rather than the local checkout.
 */
export async function resolveTarget(root, branch, { fetch = true } = {}) {
  const warnings = [];
  if (fetch) {
    try {
      await git(root, ['fetch', '--quiet', 'origin', branch], { timeout: 30000 });
    } catch {
      warnings.push(
        `Could not fetch origin/${branch}. Showing the most recently fetched commit instead.`,
      );
    }
  }
  for (const ref of [`refs/remotes/origin/${branch}`, `refs/heads/${branch}`]) {
    let sha;
    try {
      sha = (await git(root, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`])).trim();
    } catch {
      continue;
    }
    if (!sha) continue;
    const date = (await git(root, ['show', '-s', '--format=%cI', sha])).trim();
    return { ref: ref.replace(/^refs\/(?:remotes|heads)\//, ''), sha, date, warnings };
  }
  throw new Error(`Branch "${branch}" was not found locally or on origin.`);
}

export async function listTree(root, sha) {
  const output = await git(root, ['ls-tree', '-r', '-z', '--full-tree', sha]);
  const entries = [];
  for (const record of output.split('\0')) {
    if (!record) continue;
    const tab = record.indexOf('\t');
    const [, type, blob] = record.slice(0, tab).split(' ');
    if (type === 'blob') entries.push({ path: record.slice(tab + 1), blob });
  }
  return entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

/** Reads many blobs through a single `git cat-file --batch` process. */
export function readBlobs(root, blobs) {
  const unique = [...new Set(blobs)];
  if (!unique.length) return Promise.resolve(new Map());
  return new Promise((resolve, reject) => {
    const child = spawn('git', ['cat-file', '--batch'], {
      cwd: root,
      env: GIT_ENV,
      windowsHide: true,
    });
    const chunks = [];
    let stderr = '';
    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`git cat-file failed: ${stderr.trim()}`));
        return;
      }
      const buffer = Buffer.concat(chunks);
      const result = new Map();
      let offset = 0;
      for (const blob of unique) {
        const headerEnd = buffer.indexOf(10, offset);
        const header = buffer.toString('utf8', offset, headerEnd).split(' ');
        offset = headerEnd + 1;
        if (header[1] === 'missing') continue;
        const size = Number(header[2]);
        result.set(blob, buffer.subarray(offset, offset + size));
        offset += size + 1;
      }
      resolve(result);
    });
    child.stdin.end(`${unique.join('\n')}\n`);
  });
}

export async function isPathModified(root, path) {
  try {
    return Boolean((await git(root, ['status', '--porcelain', '--', path])).trim());
  } catch {
    return false;
  }
}

export async function gitUserName(root) {
  try {
    return (await git(root, ['config', 'user.name'])).trim() || 'Unknown reviewer';
  } catch {
    return 'Unknown reviewer';
  }
}

/** Returns `owner/repo` (prefixed with the host when it isn't github.com) for origin, or undefined. */
export async function originRepository(root) {
  try {
    const url = (await git(root, ['remote', 'get-url', 'origin'])).trim();
    const match = url.match(
      /^(?:[a-z+]+:\/\/)?(?:[^@/]+@)?([^/:]+)[:/]([^/]+\/[^/]+?)(?:\.git)?\/?$/i,
    );
    if (!match) return undefined;
    const [, host, repository] = match;
    return host.toLowerCase() === 'github.com' ? repository : `${host}/${repository}`;
  } catch {
    return undefined;
  }
}
