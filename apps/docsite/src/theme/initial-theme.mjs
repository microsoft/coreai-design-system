// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

const root = globalThis.document.documentElement;
root.dataset.referenceEnhanced = 'true';
// Lets the static search shortcut show the same key as the hydrated one before first paint.
root.dataset.platform = /Mac|iPhone|iPad|iPod/.test(globalThis.navigator.platform)
  ? 'apple'
  : 'other';
globalThis.window.addEventListener(
  'error',
  (event) => {
    if (!globalThis.document.getElementById('reference-content')) return;
    if (
      event instanceof globalThis.ErrorEvent ||
      event.target instanceof globalThis.HTMLScriptElement
    )
      delete root.dataset.referenceEnhanced;
  },
  true,
);

let stored;
let brand;
try {
  stored = globalThis.localStorage.getItem('coreai-docsite-theme');
  brand = globalThis.localStorage.getItem('coreai-docsite-brand');
} catch (error) {
  globalThis.console.warn('Could not read the saved theme; using the default theme.', error);
}

root.dataset.brand = ['coreai', 'azure', 'custom'].includes(brand) ? brand : 'coreai';
root.dataset.theme =
  stored === 'light' || stored === 'dark'
    ? stored
    : globalThis.matchMedia('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'dark';

// A parser-blocking same-origin script keeps custom colours flash-free without inlining the generator on every page.
if (root.dataset.brand === 'custom') {
  // eslint-disable-next-line no-undef -- replaced at build time
  globalThis.document.write(`<script src="${__CUSTOM_THEME_URL__}"></script>`);
}
