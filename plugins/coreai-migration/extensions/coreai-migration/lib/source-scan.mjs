// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

// Deterministic, dependency-free source scanning. The same file contents and
// RULES_VERSION always produce the same findings. Bump RULES_VERSION whenever
// any rule below changes so cached findings are recomputed.

export const RULES_VERSION = '5';
export const COREAI_PACKAGE = '@coreai-ds/react-components';
export const LEGACY_PACKAGE = '@coreai/fluentui-react';
export const NON_COMPONENT_FAMILY = 'Styling and utility imports';

const CODE_EXTENSIONS = new Set(['.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.mts', '.cts']);
const JSX_EXTENSIONS = new Set(['.js', '.jsx', '.mjs', '.tsx']);
const STYLE_EXTENSIONS = new Set(['.css', '.scss']);

export const LEGACY_KIND_LABELS = {
  'legacy-coreai': 'Retired @coreai/fluentui-react package',
  'fluent-v8': 'Fluent UI v8 (@fluentui/react)',
  'fluent-direct': 'Direct Fluent UI v9 import that bypasses CoreAI',
  'custom-mapped': 'Custom component mapped to a CoreAI component',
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

export function classifyPackage(source) {
  if (source === COREAI_PACKAGE || source.startsWith(`${COREAI_PACKAGE}/`)) {
    return 'coreai';
  }
  if (source === '@coreai/fluentui-react' || source.startsWith('@coreai/fluentui-react/')) {
    return 'legacy-coreai';
  }
  if (source === '@fluentui/react-icons' || source.startsWith('@fluentui/react-icons/')) {
    return null;
  }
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

const TYPE_NAME = /(?:Props|State|Slots)$/;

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
    else if (/^[\w$]+$/.test(part)) names.push({ imported: 'default', local: part });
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

const HEX_COLOR =
  /(?<=['"`\s:(,])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])(?!\s*[=(])/g;
const FUNCTION_COLOR = /\b(?:rgba?|hsla?)\(\s*\d/g;

function findColors(code, lineOf) {
  const colors = [];
  for (const pattern of [HEX_COLOR, FUNCTION_COLOR]) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(code))) {
      colors.push({ line: lineOf(match.index), value: match[0].trim() });
    }
  }
  return colors.sort((a, b) => a.line - b.line || a.value.localeCompare(b.value));
}

/**
 * Scans one file. Findings are path-independent apart from the extension, so
 * they can be cached by blob hash and extension.
 */
export function scanSource(path, text) {
  const extension = extensionOf(path);
  const lineCount = text.length ? text.split('\n').length : 0;
  if (STYLE_EXTENSIONS.has(extension)) {
    const css = stripCssComments(text);
    return {
      lineCount,
      imports: [],
      usages: [],
      customUsages: [],
      definitions: [],
      patternSignals: [],
      colors: findColors(css, lineIndex(css)),
    };
  }

  const code = stripComments(text);
  const lineOf = lineIndex(code);
  const imports = [];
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
    imports.push({ source: match[3], kind, line, names: names.map((name) => name.imported) });
    for (const name of names) {
      if (name.imported === 'default') continue;
      const family = familyFor(name.imported);
      if (family) locals.set(name.local, { family, kind, line, used: false });
    }
    if (namespace) namespaces.set(namespace, { kind, line });
  }

  // React Router imports feed the React Router pattern check.
  const routerLocals = new Map();
  const routerImport = /\bimport\s+(type\s+)?([^'";]+?)\s+from\s+['"]react-router(?:-dom)?['"]/g;
  while ((match = routerImport.exec(code))) {
    if (match[1]) continue;
    for (const name of parseImportClause(match[2]).names) {
      if (name.imported !== 'default') routerLocals.set(name.local, name.imported);
    }
  }
  const patternSignals = [];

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

  const customCounts = new Map();
  if (JSX_EXTENSIONS.has(extension)) {
    const tagPattern = /<([A-Z][\w$]*(?:\.[\w$]+)*)(?=[\s/>])/g;
    while ((match = tagPattern.exec(code))) {
      const before = code[match.index - 1];
      if (before && /[\w$)\]]/.test(before)) continue;
      const name = match[1];
      const line = lineOf(match.index);
      const attributes = readTagAttributes(code, match.index + match[0].length);
      const attrs = {
        className: /(?:^|\s)className\s*=/.test(attributes),
        style: /(?:^|\s)style\s*=/.test(attributes),
      };
      const [head, ...rest] = name.split('.');
      const namespace = rest.length ? namespaces.get(head) : undefined;
      const local = rest.length ? undefined : locals.get(name);
      if (namespace) {
        usages.push({ family: rest.at(-1), kind: namespace.kind, line, via: 'jsx', attrs });
      } else if (local) {
        local.used = true;
        usages.push({ family: local.family, kind: local.kind, line, via: 'jsx', attrs });
      } else if (!rest.length) {
        if (routerLocals.get(name) === 'Link') {
          patternSignals.push({
            pattern: 'React Router',
            type: 'mismatch',
            line,
            label: 'React Router Link rendered without CoreAI link styling',
          });
        }
        const entry = customCounts.get(name) ?? { name, lines: [] };
        entry.lines.push(line);
        customCounts.set(name, entry);
      }
    }
  }

  for (const local of locals.values()) {
    if (!local.used) {
      usages.push({ family: local.family, kind: local.kind, line: local.line, via: 'import' });
    }
  }

  const definitions = [];
  if (JSX_EXTENSIONS.has(extension) || extension === '.ts') {
    const definitionPattern =
      /\b(?:function\s+([A-Z][\w$]*)\s*[(<]|(?:const|let)\s+([A-Z][\w$]*)\s*(?::[^=]+)?=\s*(?:\(|function|React\.|forwardRef|memo|styled))/g;
    while ((match = definitionPattern.exec(code))) {
      definitions.push({ name: match[1] ?? match[2], line: lineOf(match.index) });
    }
  }

  const navigateHook = [...routerLocals].find(([, imported]) => imported === 'useNavigate')?.[0];
  if (navigateHook) {
    const hookCall = new RegExp(
      `\\b(?:const|let)\\s+([\\w$]+)\\s*=\\s*${escapeRegExp(navigateHook)}\\s*\\(`,
      'g',
    );
    while ((match = hookCall.exec(code))) {
      const clickNavigates = new RegExp(
        `\\bonClick\\s*=\\s*\\{\\s*(?:async\\s+)?(?:\\([^)]*\\)|[\\w$]+)\\s*=>\\s*\\{?\\s*(?:void\\s+)?${escapeRegExp(match[1])}\\s*\\(`,
        'g',
      );
      let click;
      while ((click = clickNavigates.exec(code))) {
        patternSignals.push({
          pattern: 'React Router',
          type: 'mismatch',
          line: lineOf(click.index),
          label: 'Click handler navigates instead of rendering a real link',
        });
      }
    }
  }
  const adapter = /\b(?:useRouterLinkSlot|useRouterNavLinkSlot)\s*\(/.exec(code);
  const hrefHook = [...routerLocals].find(([, imported]) => imported === 'useHref')?.[0];
  const usesHref = hrefHook && new RegExp(`\\b${escapeRegExp(hrefHook)}\\s*\\(`).exec(code);
  const aligned =
    adapter ?? (usesHref && imports.some((item) => item.kind === 'coreai') ? usesHref : null);
  if (aligned) {
    patternSignals.push({
      pattern: 'React Router',
      type: 'aligned',
      line: lineOf(aligned.index),
      label: 'CoreAI router link adapter',
    });
  }

  usages.sort((a, b) => a.line - b.line || a.family.localeCompare(b.family));
  patternSignals.sort((a, b) => a.line - b.line || a.label.localeCompare(b.label));
  return {
    patternSignals,
    lineCount,
    imports,
    usages,
    customUsages: [...customCounts.values()].sort((a, b) => a.name.localeCompare(b.name)),
    definitions,
    colors: findColors(code, lineOf),
  };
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

/** Extracts installed package versions from a lockfile's text. */
export function parseLockfileVersions(path, text) {
  const packages = [COREAI_PACKAGE, '@coreai/fluentui-react', '@fluentui/react-components'];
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
