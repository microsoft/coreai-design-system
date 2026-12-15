// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

// Deterministic, dependency-free source scanning. The same file contents and
// RULES_VERSION always produce the same findings. Bump RULES_VERSION whenever
// any rule below changes so cached findings are recomputed.

export const RULES_VERSION = '8';
export const COREAI_PACKAGE = '@coreai-ds/react-components';
export const LEGACY_PACKAGE = '@coreai/fluentui-react';
export const NON_COMPONENT_FAMILY = 'Styling and utility imports';

const CODE_EXTENSIONS = new Set(['.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.mts', '.cts']);
const JSX_EXTENSIONS = new Set(['.js', '.jsx', '.mjs', '.tsx']);
const STYLE_EXTENSIONS = new Set(['.css', '.scss']);

export const SOURCE_LABELS = {
  'legacy-coreai': 'Retired @coreai/fluentui-react',
  'fluent-v8': 'Fluent UI v8 (@fluentui/react)',
  'fluent-direct': 'Fluent UI v9',
};

export function extensionOf(path) {
  const match = /\.[^./\\]+$/.exec(path);
  return match ? match[0].toLowerCase() : '';
}

export function isScannable(path) {
  if (/\.d\.[cm]?ts$/i.test(path)) return false;
  const extension = extensionOf(path);
  return CODE_EXTENSIONS.has(extension) || STYLE_EXTENSIONS.has(extension);
}

// Fluent packages outside @fluentui/react-components, which CoreAI re-exports. They
// have no CoreAI equivalent, so importing them directly isn't migration work.
const OUTSIDE_COREAI =
  /^@fluentui\/react-(?:icons|charts?|charting|virtualizer|experiments|northstar[\w-]*|migration-[\w-]+|[\w-]+-(?:compat|preview))(?:\/|$)/;

export function classifyPackage(source) {
  if (source === COREAI_PACKAGE || source.startsWith(`${COREAI_PACKAGE}/`)) {
    return 'coreai';
  }
  if (source === LEGACY_PACKAGE || source.startsWith(`${LEGACY_PACKAGE}/`)) {
    return 'legacy-coreai';
  }
  if (OUTSIDE_COREAI.test(source)) return null;
  if (source === '@fluentui/react' || source.startsWith('@fluentui/react/')) {
    return 'fluent-v8';
  }
  if (/^@fluentui\/react-[a-z0-9-]+(?:\/.*)?$/.test(source)) {
    return 'fluent-direct';
  }
  return null;
}

// Replaces comments with spaces while preserving offsets and newlines so that
// later regular expressions report accurate line numbers.
export function stripComments(text) {
  const out = text.split('');
  let i = 0;
  let quote = null;
  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];
    if (quote) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === quote || (ch === '\n' && quote !== '`')) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      i += 1;
      continue;
    }
    if (ch === '/' && next === '/' && text[i - 1] !== ':') {
      while (i < text.length && text[i] !== '\n') out[i++] = ' ';
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = text.indexOf('*/', i + 2);
      const stop = end === -1 ? text.length : end + 2;
      for (; i < stop; i += 1) if (text[i] !== '\n') out[i] = ' ';
      continue;
    }
    i += 1;
  }
  return out.join('');
}

function stripCssComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
}

function lineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) if (text[i] === '\n') starts.push(i + 1);
  return (offset) => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (starts[mid] <= offset) low = mid;
      else high = mid - 1;
    }
    return low + 1;
  };
}

// Fluent's type-only exports follow these naming conventions.
const TYPE_NAME = /(?:Props|State|Slots|Data|Event|EventHandler|Handler|Options)$/;

function familyFor(importedName) {
  if (TYPE_NAME.test(importedName)) return null;
  return /^[A-Z]/.test(importedName) ? importedName : NON_COMPONENT_FAMILY;
}

function parseImportClause(clause) {
  const names = [];
  let namespace = null;
  const braces = /\{([^}]*)\}/.exec(clause);
  const outside = clause.replace(/\{[^}]*\}/, '').trim();
  for (const part of outside.split(',').map((value) => value.trim())) {
    if (!part) continue;
    const ns = /^\*\s+as\s+([\w$]+)$/.exec(part);
    if (ns) namespace = ns[1];
  }
  if (braces) {
    for (const raw of braces[1].split(',')) {
      const part = raw.trim();
      if (!part || /^type\s/.test(part)) continue;
      const alias = /^([\w$]+)(?:\s+as\s+([\w$]+))?$/.exec(part);
      if (alias) names.push({ imported: alias[1], local: alias[2] ?? alias[1] });
    }
  }
  return { names, namespace };
}

// Reads the attribute text of a JSX opening tag, blanking expression contents
// so nested render props cannot be mistaken for this element's attributes.
function readTagAttributes(code, start) {
  let depth = 0;
  let quote = null;
  let attrs = '';
  for (let i = start; i < code.length && i < start + 5000; i += 1) {
    const ch = code[i];
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      if (depth === 0) attrs += ' ';
      continue;
    }
    if (ch === '"' || ch === "'" || (ch === '`' && depth > 0)) {
      quote = ch;
      if (depth === 0) attrs += ' ';
      continue;
    }
    if (ch === '{') {
      depth += 1;
      continue;
    }
    if (ch === '}') {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth === 0 && ch === '>') return attrs;
    if (depth === 0) attrs += ch;
  }
  return attrs;
}

// Fluent's internal class names, such as .fui-Button or .fui-AccordionHeader__button.
const FUI_SELECTOR = /\.fui-([A-Z][A-Za-z0-9]*)((?:__|--)[\w-]+)?/g;

function findFuiSelectors(text, lineOf) {
  const selectors = [];
  FUI_SELECTOR.lastIndex = 0;
  let match;
  while ((match = FUI_SELECTOR.exec(text))) {
    selectors.push({ line: lineOf(match.index), family: match[1], selector: match[0] });
  }
  return selectors;
}

/**
 * Scans one file. Findings are path-independent apart from the extension, so
 * they can be cached by blob hash and extension.
 */
export function scanSource(path, text) {
  const extension = extensionOf(path);
  if (STYLE_EXTENSIONS.has(extension)) {
    const css = stripCssComments(text);
    return { usages: [], selectors: findFuiSelectors(css, lineIndex(css)) };
  }

  const code = stripComments(text);
  const lineOf = lineIndex(code);
  const locals = new Map();
  const namespaces = new Map();
  const usages = [];

  const importPattern = /\bimport\s+(type\s+)?([^'";]+?)\s+from\s+['"]([^'"]+)['"]/g;
  let match;
  while ((match = importPattern.exec(code))) {
    if (match[1]) continue;
    const kind = classifyPackage(match[3]);
    if (!kind) continue;
    const line = lineOf(match.index);
    const { names, namespace } = parseImportClause(match[2]);
    for (const name of names) {
      const family = familyFor(name.imported);
      if (family) locals.set(name.local, { family, kind, line, used: false });
    }
    if (namespace) namespaces.set(namespace, { kind, line });
  }

  const reexportPattern = /\bexport\s+(type\s+)?\{([^}]*)\}\s*from\s+['"]([^'"]+)['"]/g;
  while ((match = reexportPattern.exec(code))) {
    if (match[1]) continue;
    const kind = classifyPackage(match[3]);
    if (!kind) continue;
    const line = lineOf(match.index);
    for (const raw of match[2].split(',')) {
      if (/^\s*type\s/.test(raw)) continue;
      const name = /^\s*([\w$]+)/.exec(raw);
      const family = name && familyFor(name[1]);
      if (family) usages.push({ family, kind, line, via: 're-export' });
    }
  }

  if (JSX_EXTENSIONS.has(extension)) {
    const tagPattern = /<([A-Z][\w$]*(?:\.[\w$]+)*)(?=[\s/>])/g;
    while ((match = tagPattern.exec(code))) {
      const before = code[match.index - 1];
      if (before && /[\w$)\]]/.test(before)) continue;
      const [head, ...rest] = match[1].split('.');
      const namespace = rest.length ? namespaces.get(head) : undefined;
      const local = rest.length ? undefined : locals.get(head);
      if (!namespace && !local) continue;
      const attributes = readTagAttributes(code, match.index + match[0].length);
      const styled = ['className', 'style'].filter((attr) =>
        new RegExp(`(?:^|\\s)${attr}\\s*=`).test(attributes),
      );
      const usage = {
        family: namespace ? rest.at(-1) : local.family,
        kind: (namespace ?? local).kind,
        line: lineOf(match.index),
        via: 'jsx',
      };
      if (styled.length) usage.styled = styled;
      if (local) local.used = true;
      usages.push(usage);
    }
  }

  for (const local of locals.values()) {
    if (!local.used) {
      usages.push({ family: local.family, kind: local.kind, line: local.line, via: 'import' });
    }
  }

  usages.sort((a, b) => a.line - b.line || a.family.localeCompare(b.family));
  return { usages, selectors: findFuiSelectors(code, lineOf) };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
}

/**
 * Reads how a package.json declares the retired package: true when it is an
 * npm alias for the CoreAI package, false for any other version, undefined
 * when it isn't declared.
 */
export function legacyDeclaration(text) {
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch {
    return undefined;
  }
  let declared;
  for (const field of [
    'dependencies',
    'devDependencies',
    'peerDependencies',
    'optionalDependencies',
  ]) {
    const spec = manifest?.[field]?.[LEGACY_PACKAGE];
    if (typeof spec !== 'string') continue;
    if (!spec.startsWith(`npm:${COREAI_PACKAGE}@`)) return false;
    declared = true;
  }
  return declared;
}

/**
 * Whether imports of the retired package in `path` resolve to CoreAI, using
 * the nearest ancestor package.json that declares it. `declarations` maps a
 * directory ('' for the root) to the result of legacyDeclaration.
 */
export function isAliasedToCoreai(path, declarations) {
  const parts = path.split('/').slice(0, -1);
  for (let depth = parts.length; depth >= 0; depth -= 1) {
    const declared = declarations[parts.slice(0, depth).join('/')];
    if (declared !== undefined) return declared;
  }
  return false;
}

/** Extracts installed CoreAI package versions from a lockfile's text. */
export function parseLockfileVersions(path, text) {
  const packages = [COREAI_PACKAGE];
  const result = {};
  const add = (name, version) => {
    if (!version) return;
    result[name] ??= [];
    if (!result[name].includes(version)) result[name].push(version);
  };
  if (path.endsWith('package-lock.json')) {
    try {
      const lock = JSON.parse(text);
      const entries = lock.packages ?? {};
      for (const [key, value] of Object.entries(entries)) {
        for (const name of packages) {
          if (key === `node_modules/${name}` || key.endsWith(`/node_modules/${name}`)) {
            add(name, value?.link ? entries[value.resolved]?.version : value?.version);
          }
        }
      }
      for (const name of packages) add(name, lock.dependencies?.[name]?.version);
    } catch {
      return result;
    }
  } else if (path.endsWith('pnpm-lock.yaml')) {
    for (const name of packages) {
      const pattern = new RegExp(`${escapeRegExp(name)}@(\\d[\\w.+-]*)`, 'g');
      let match;
      while ((match = pattern.exec(text))) add(name, match[1]);
    }
  } else if (path.endsWith('yarn.lock')) {
    for (const name of packages) {
      const pattern = new RegExp(
        `^"?${escapeRegExp(name)}@[^\\n]*\\n\\s+version:?\\s+"?([\\w.+-]+)"?`,
        'gm',
      );
      let match;
      while ((match = pattern.exec(text))) add(name, match[1]);
    }
  }
  for (const versions of Object.values(result)) versions.sort();
  return result;
}
