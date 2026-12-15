// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

// Pure helpers that reduce browser data to coarse, non-identifying values before it
// leaves the page. Browser telemetry never sends DOM text, input values, search
// queries, full referrers, query strings, or raw error messages.

const SAFE_ID = /[^a-z0-9_./:#-]+/g;
const MAX_ID_LENGTH = 120;

/** Normalizes an identifier to lowercase, safe characters and a bounded length. */
export function safeId(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(SAFE_ID, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, MAX_ID_LENGTH);
}

/** Returns a site-relative path without the deployment base, query string, or fragment. */
export function sitePath(pathname, basePath = '/') {
  let path = String(pathname ?? '/').split(/[?#]/, 1)[0] || '/';
  if (basePath !== '/' && path.startsWith(basePath)) path = `/${path.slice(basePath.length)}`;
  if (!path.startsWith('/')) path = `/${path}`;
  return path.replace(/\/{2,}/g, '/');
}

/** Classifies a link destination by well-known host family. */
export function destinationCategory(href, currentOrigin) {
  let url;
  try {
    url = new globalThis.URL(href, currentOrigin);
  } catch {
    return 'unknown';
  }
  if (url.protocol === 'mailto:') return 'email';
  if (url.origin === currentOrigin) return 'internal';
  const host = url.hostname.toLowerCase();
  const matches = (domain) => host === domain || host.endsWith(`.${domain}`);
  if (matches('github.com') || matches('github.io')) return 'github';
  if (matches('npmjs.com') || matches('npmjs.org')) return 'npm';
  if (matches('figma.com')) return 'figma';
  if (matches('storybook.js.org') || host.includes('storybook')) return 'storybook';
  if (matches('fluent2.microsoft.design') || matches('react.fluentui.dev')) return 'fluent';
  if (matches('microsoft.com') || matches('microsoft.design') || matches('azure.com'))
    return 'microsoft';
  if (
    matches('google.com') ||
    matches('bing.com') ||
    matches('duckduckgo.com') ||
    matches('yahoo.com')
  )
    return 'search-engine';
  return 'other';
}

/** Classifies a referrer into a coarse category without sending it. */
export function referrerCategory(referrer, currentOrigin) {
  if (!referrer) return 'none';
  try {
    new globalThis.URL(referrer);
  } catch {
    return 'unknown';
  }
  return destinationCategory(referrer, currentOrigin);
}

/** Returns the file type of a site path, such as `html`, `md`, `txt`, or `json`. */
export function resourceType(path) {
  const match = /\.([a-z0-9]+)$/i.exec(sitePath(path));
  return match ? match[1].toLowerCase() : 'html';
}

/** Returns the scroll depth as a whole percentage from 0 to 100. */
export function scrollPercent(scrollTop, clientHeight, scrollHeight) {
  if (!(scrollHeight > 0)) return 0;
  if (scrollHeight <= clientHeight) return 100;
  const percent = Math.round(((scrollTop + clientHeight) / scrollHeight) * 100);
  return Math.max(0, Math.min(100, percent));
}

/** Returns the highest milestone (0, 25, 50, 75 or 100) reached by a scroll percentage. */
export function scrollMilestone(percent) {
  return [100, 75, 50, 25].find((milestone) => percent >= milestone) ?? 0;
}

const ERROR_NAMES = new Set([
  'error',
  'aborterror',
  'evalerror',
  'networkerror',
  'notallowederror',
  'notfounderror',
  'quotaexceedederror',
  'rangeerror',
  'referenceerror',
  'securityerror',
  'syntaxerror',
  'timeouterror',
  'typeerror',
  'urierror',
]);

/** Reduces an error to a standard constructor category. Never returns the message or stack. */
export function errorCategory(error) {
  if (error && typeof error === 'object' && typeof error.name === 'string') {
    const name = error.name.toLowerCase();
    return ERROR_NAMES.has(name) ? name : 'error';
  }
  if (typeof error === 'string') return 'string';
  return error === undefined || error === null ? 'unknown' : 'non-error';
}

/** Returns a coarse viewport bucket. */
export function viewportBucket(width) {
  if (width <= 640) return 'small';
  if (width <= 1100) return 'medium';
  return 'large';
}

/** Returns the semantic kind of a control. */
export function controlKind(element) {
  const role = element.getAttribute?.('role');
  if (role) return safeId(role);
  const tag = String(element.tagName ?? '').toLowerCase();
  if (tag === 'a') return 'link';
  if (tag === 'input') return safeId(`input-${element.getAttribute?.('type') ?? 'text'}`);
  return safeId(tag) || 'element';
}

/** Returns the landmark region a control sits in. */
export function controlRegion(element) {
  const example = element.closest?.('[data-example-id]');
  if (example) return safeId(`example:${example.getAttribute('data-example-id')}`);
  if (element.closest?.('#app-navigation, nav')) return 'navigation';
  if (element.closest?.('header, [data-shell-header]')) return 'header';
  if (element.closest?.('footer')) return 'footer';
  if (element.closest?.('[role="dialog"], [role="menu"]')) return 'overlay';
  if (element.closest?.('main, #main')) return 'main';
  return 'page';
}

// Generated IDs from React and Fluent change between renders and builds.
const GENERATED_ID = /^(?:fui-|:r|r[0-9a-z]{1,4}$)|[0-9a-f]{8}-[0-9a-f]{4}/i;

/**
 * Builds a stable control ID from an element-like object. Prefers an explicit
 * `data-telemetry` value, then structural attributes. Never reads text content.
 */
export function controlId(element, { basePath = '/', currentOrigin = '' } = {}) {
  const explicit = element.closest?.('[data-telemetry]');
  if (explicit) {
    const id = safeId(explicit.getAttribute('data-telemetry'));
    if (id) return id;
  }
  const kind = controlKind(element);
  const region = controlRegion(element);
  const href = element.getAttribute?.('href');
  if (href !== null && href !== undefined) {
    if (href.startsWith('#')) return safeId(`${region}/${kind}/${href}`);
    const category = destinationCategory(href, currentOrigin);
    if (category === 'internal') {
      const url = new globalThis.URL(href, currentOrigin);
      return safeId(`${region}/${kind}${sitePath(url.pathname, basePath)}`);
    }
    return safeId(`${region}/${kind}/${category}`);
  }
  for (const attribute of ['data-copy-source', 'aria-controls', 'id', 'value', 'name']) {
    const value = element.getAttribute?.(attribute);
    if (value && !GENERATED_ID.test(value)) return safeId(`${region}/${kind}/${value}`);
  }
  return safeId(`${region}/${kind}`);
}
