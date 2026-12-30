// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

// Loaded before first paint only when the saved brand is custom, so other visitors skip the theme generator.
import { normalizeHex } from '../utils/BrandRamp.mjs';
import { createCustomBrand, DEFAULT_CUSTOM_COLOR } from './custom-brand.mjs';

let color;
try {
  color = globalThis.localStorage.getItem('coreai-docsite-custom-color');
} catch {
  // Storage is blocked; the default custom colour still applies.
}

const { light, dark } = createCustomBrand(normalizeHex(color) ?? DEFAULT_CUSTOM_COLOR);
const declarations = (theme) =>
  Object.entries(theme)
    .map(([token, value]) => `--${token}:${value}`)
    .join(';');
const style = globalThis.document.createElement('style');
style.id = 'reference-custom-theme';
style.textContent = `:root[data-brand="custom"]{${declarations(light)}}:root[data-brand="custom"][data-theme="dark"]{${declarations(dark)}}`;
globalThis.document.head.append(style);
