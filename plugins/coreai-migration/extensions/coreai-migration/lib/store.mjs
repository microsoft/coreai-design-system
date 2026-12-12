// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';

export function dataRoot() {
  const copilotHome = process.env.COPILOT_HOME || path.join(homedir(), '.copilot');
  return path.join(copilotHome, 'extensions', 'coreai-migration', 'artifacts');
}

/** Per-repository cache. Keyed by the repository path, never by canvas panel. */
export function createStore(repoRoot, root = dataRoot()) {
  const normalized = path.resolve(repoRoot).replaceAll('\\', '/');
  const key = createHash('sha256')
    .update(process.platform === 'win32' ? normalized.toLowerCase() : normalized)
    .digest('hex')
    .slice(0, 16);
  const directory = path.join(root, `${path.basename(normalized)}-${key}`);

  return {
    directory,
    async read(name, fallback = undefined) {
      try {
        return JSON.parse(await readFile(path.join(directory, name), 'utf8'));
      } catch (error) {
        if (error.code === 'ENOENT' || error instanceof SyntaxError) return fallback;
        throw error;
      }
    },
    async write(name, value) {
      await mkdir(directory, { recursive: true });
      const file = path.join(directory, name);
      const temporary = `${file}.${process.pid}.tmp`;
      await writeFile(temporary, JSON.stringify(value), 'utf8');
      await rename(temporary, file);
    },
  };
}
