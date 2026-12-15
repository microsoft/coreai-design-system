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

const DONE_DEFINITIONS = new Set(['merged', 'merged-and-verified']);
export const PATTERN_DECISIONS = new Set(['matches', 'not-this-pattern']);
export const PREVIEW_AUTH = new Set(['fixtures', 'signed-in']);
export const MAX_WORK_PASS_NOTE = 1000;

export function starterManifest({ portal, targetBranch }) {
  return {
    $schema: MANIFEST_SCHEMA_URL,
    version: 1,
    portal,
    targetBranch,
    definitionOfDone: 'merged-and-verified',
    prLabel: 'coreai-migration',
    scope: { include: [], exclude: DEFAULT_EXCLUDES },
    components: {},
    mappings: {},
    exceptions: [],
  };
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const stringOr = (value, fallback) =>
  typeof value === 'string' && value.trim() ? value : fallback;
const stringList = (value) =>
  Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item) : [];

/** Validates a manifest, dropping invalid fields and reporting why. */
export function normalizeManifest(raw, { defaultBranch, portal }) {
  const errors = [];
  if (!isObject(raw)) {
    return {
      manifest: starterManifest({ portal, targetBranch: defaultBranch }),
      errors: ['The manifest must be a JSON object.'],
    };
  }
  if (raw.version !== 1) errors.push('Unsupported "version"; expected 1.');
  let definitionOfDone = raw.definitionOfDone ?? 'merged-and-verified';
  if (!DONE_DEFINITIONS.has(definitionOfDone)) {
    errors.push('"definitionOfDone" must be "merged" or "merged-and-verified".');
    definitionOfDone = 'merged-and-verified';
  }
  const scope = isObject(raw.scope) ? raw.scope : {};
  const components = {};
  for (const [name, value] of Object.entries(isObject(raw.components) ? raw.components : {})) {
    if (!isObject(value)) {
      errors.push(`Component "${name}" must be an object.`);
      continue;
    }
    const priority = Number.isFinite(value.priority) ? value.priority : undefined;
    if (value.priority !== undefined && priority === undefined) {
      errors.push(`Component "${name}" has a non-numeric priority.`);
    }
    components[name] = {
      owner: stringOr(value.owner, undefined),
      priority,
      workItem: stringOr(value.workItem, undefined),
      notes: stringOr(value.notes, undefined),
      prs: Array.isArray(value.prs) ? value.prs.filter((pr) => Number.isInteger(pr)) : [],
      blockedBy: Array.isArray(value.blockedBy)
        ? value.blockedBy
            .filter(isObject)
            .map((item) => ({ reason: stringOr(item.reason, 'Blocked'), url: item.url }))
        : [],
      verified: isObject(value.verified)
        ? {
            by: stringOr(value.verified.by, 'Unknown'),
            date: value.verified.date,
            note: stringOr(value.verified.note, undefined),
          }
        : undefined,
      reviewNotes: Array.isArray(value.reviewNotes) ? value.reviewNotes.filter(isObject) : [],
    };
  }
  const mappings = {};
  for (const [name, value] of Object.entries(isObject(raw.mappings) ? raw.mappings : {})) {
    if (isObject(value) && typeof value.coreai === 'string' && /^[A-Z]/.test(value.coreai)) {
      mappings[name] = { ...value };
    } else {
      errors.push(`Mapping "${name}" needs a "coreai" component name.`);
    }
  }
  const exceptions = [];
  for (const [index, value] of (Array.isArray(raw.exceptions) ? raw.exceptions : []).entries()) {
    if (!isObject(value) || typeof value.component !== 'string' || !value.reason) {
      errors.push(`Exception ${index + 1} needs "component" and "reason".`);
      continue;
    }
    exceptions.push({ ...value, files: stringList(value.files) });
  }
  const patternReviews = [];
  for (const [index, value] of (Array.isArray(raw.patternReviews)
    ? raw.patternReviews
    : []
  ).entries()) {
    if (
      !isObject(value) ||
      ![value.pattern, value.path, value.name].every((item) => typeof item === 'string' && item) ||
      !PATTERN_DECISIONS.has(value.decision)
    ) {
      errors.push(
        `Pattern review ${index + 1} needs "pattern", "path", "name", and a "decision" of "matches" or "not-this-pattern".`,
      );
      continue;
    }
    patternReviews.push({ ...value });
  }
  const preview = {};
  const workPasses = [];
  const passedComponents = new Set();
  if (raw.workPasses !== undefined && !Array.isArray(raw.workPasses)) {
    errors.push('"workPasses" must be an array.');
  }
  for (const [index, value] of (Array.isArray(raw.workPasses) ? raw.workPasses : []).entries()) {
    if (
      !isObject(value) ||
      typeof value.component !== 'string' ||
      !value.component.trim() ||
      passedComponents.has(value.component) ||
      typeof value.evidence !== 'string' ||
      !/^[a-f0-9]{64}$/.test(value.evidence) ||
      typeof value.note !== 'string' ||
      !value.note.trim() ||
      value.note.trim().length > MAX_WORK_PASS_NOTE
    ) {
      errors.push(
        `Work pass ${index + 1} needs a unique component, evidence fingerprint, and note (up to ${MAX_WORK_PASS_NOTE} characters).`,
      );
      continue;
    }
    workPasses.push({ ...value, note: value.note.trim() });
    passedComponents.add(value.component);
  }
  if (raw.preview !== undefined) {
    if (!isObject(raw.preview)) errors.push('"preview" must be an object.');
    else {
      if (raw.preview.auth !== undefined && !PREVIEW_AUTH.has(raw.preview.auth)) {
        errors.push('"preview.auth" must be "fixtures" or "signed-in".');
      } else if (raw.preview.auth) preview.auth = raw.preview.auth;
      for (const key of ['command', 'url', 'notes']) {
        const value = stringOr(raw.preview[key], undefined);
        if (value) preview[key] = value;
      }
    }
  }
  return {
    manifest: {
      ...raw,
      version: 1,
      portal: stringOr(raw.portal, portal),
      targetBranch: stringOr(raw.targetBranch, defaultBranch),
      definitionOfDone,
      prLabel: stringOr(raw.prLabel, 'coreai-migration'),
      scope: {
        include: stringList(scope.include),
        exclude: scope.exclude === undefined ? DEFAULT_EXCLUDES : stringList(scope.exclude),
      },
      components,
      mappings,
      exceptions,
      patternReviews,
      workPasses,
      standaloneComponents: stringList(raw.standaloneComponents),
      preview,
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
