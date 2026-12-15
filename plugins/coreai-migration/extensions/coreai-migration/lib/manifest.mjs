// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

export const MANIFEST_PATH = '.github/coreai-migration.json';
export const MANIFEST_SCHEMA_URL =
  'https://raw.githubusercontent.com/microsoft/coreai-design-system/main/plugins/coreai-migration/schema/coreai-migration.schema.json';

export const DEFAULT_EXCLUDES = [
  '**/node_modules/**',
  '**/dist/**',
  '**/build/**',
  '**/coverage/**',
  '**/*.test.*',
  '**/*.spec.*',
  '**/__tests__/**',
  '**/*.stories.*',
];

export const FINDING_TYPES = ['fluent', 'override'];
export const MAX_IGNORE_REASON = 500;

export function starterManifest({ portal, targetBranch }) {
  return {
    $schema: MANIFEST_SCHEMA_URL,
    version: 1,
    portal,
    targetBranch,
    prLabel: 'coreai-migration',
    scope: { include: [], exclude: DEFAULT_EXCLUDES },
    components: {},
    ignored: [],
  };
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const stringOr = (value, fallback) =>
  typeof value === 'string' && value.trim() ? value : fallback;
const stringList = (value) =>
  Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item) : [];

/**
 * Validates a manifest, dropping invalid fields and reporting why. Fields the
 * dashboard doesn't use are left in the raw file untouched.
 */
export function normalizeManifest(raw, { defaultBranch, portal }) {
  const errors = [];
  if (!isObject(raw)) {
    return {
      manifest: starterManifest({ portal, targetBranch: defaultBranch }),
      errors: ['The manifest must be a JSON object.'],
    };
  }
  if (raw.version !== 1) errors.push('Unsupported "version"; expected 1.');
  const scope = isObject(raw.scope) ? raw.scope : {};
  const components = {};
  for (const [name, value] of Object.entries(isObject(raw.components) ? raw.components : {})) {
    if (!isObject(value)) {
      errors.push(`Component "${name}" must be an object.`);
      continue;
    }
    components[name] = {
      prs: Array.isArray(value.prs) ? value.prs.filter((pr) => Number.isInteger(pr)) : [],
    };
  }
  const ignored = [];
  const seen = new Set();
  if (raw.ignored !== undefined && !Array.isArray(raw.ignored)) {
    errors.push('"ignored" must be an array.');
  }
  for (const [index, value] of (Array.isArray(raw.ignored) ? raw.ignored : []).entries()) {
    const key = isObject(value) ? `${value.component}\u0000${value.type}` : '';
    if (
      !isObject(value) ||
      typeof value.component !== 'string' ||
      !value.component.trim() ||
      !FINDING_TYPES.includes(value.type) ||
      typeof value.reason !== 'string' ||
      !value.reason.trim() ||
      seen.has(key)
    ) {
      errors.push(
        `Ignored entry ${index + 1} needs a unique "component" and "type" ("fluent" or "override") with a "reason".`,
      );
      continue;
    }
    seen.add(key);
    const evidence =
      isObject(value.evidence) &&
      /^[a-f0-9]{64}$/.test(value.evidence.fingerprint) &&
      Array.isArray(value.evidence.files)
        ? {
            fingerprint: value.evidence.fingerprint,
            files: value.evidence.files.filter(
              (file) =>
                isObject(file) &&
                typeof file.path === 'string' &&
                file.path &&
                typeof file.blob === 'string' &&
                file.blob,
            ),
          }
        : undefined;
    ignored.push({
      component: value.component,
      type: value.type,
      reason: value.reason.trim(),
      by: stringOr(value.by, undefined),
      date: stringOr(value.date, undefined),
      evidence,
    });
  }
  return {
    manifest: {
      version: 1,
      portal: stringOr(raw.portal, portal),
      targetBranch: stringOr(raw.targetBranch, defaultBranch),
      prLabel: stringOr(raw.prLabel, 'coreai-migration'),
      scope: {
        include: stringList(scope.include),
        exclude: scope.exclude === undefined ? DEFAULT_EXCLUDES : stringList(scope.exclude),
      },
      components,
      ignored,
      standaloneComponents: stringList(raw.standaloneComponents),
    },
    errors,
  };
}

export async function readManifest(root, defaults) {
  const file = path.join(root, MANIFEST_PATH);
  let text;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return {
      exists: false,
      errors: [],
      manifest: starterManifest({ portal: defaults.portal, targetBranch: defaults.defaultBranch }),
    };
  }
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    return {
      exists: true,
      errors: [`${MANIFEST_PATH} is not valid JSON: ${error.message}`],
      manifest: starterManifest({ portal: defaults.portal, targetBranch: defaults.defaultBranch }),
      invalid: true,
    };
  }
  return { exists: true, raw, ...normalizeManifest(raw, defaults) };
}

/** Writes decisions back to the raw manifest so unknown fields are preserved. */
export async function writeManifest(root, raw) {
  const file = path.join(root, MANIFEST_PATH);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(raw, null, 2)}\n`, 'utf8');
}

function globToRegExp(pattern) {
  let source = '';
  const normalized = pattern.replace(/^\.\//, '');
  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    if (ch === '*' && normalized[i + 1] === '*') {
      const slash = normalized[i + 2] === '/';
      source += slash ? '(?:.*/)?' : '.*';
      i += slash ? 2 : 1;
    } else if (ch === '*') source += '[^/]*';
    else if (ch === '?') source += '[^/]';
    else source += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  if (normalized.endsWith('/')) source += '.*';
  else if (!/[*?]/.test(normalized)) source += '(?:/.*)?';
  return new RegExp(`^${source}$`);
}

export function scopeMatcher(scope) {
  const include = scope.include.map(globToRegExp);
  const exclude = scope.exclude.map(globToRegExp);
  return (file) =>
    (!include.length || include.some((pattern) => pattern.test(file))) &&
    !exclude.some((pattern) => pattern.test(file));
}

export function scopeKey(scope) {
  return JSON.stringify({ include: scope.include, exclude: scope.exclude });
}
