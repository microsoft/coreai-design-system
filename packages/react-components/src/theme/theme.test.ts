// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { describe, expect, it } from 'vitest';

import { azureDarkTheme, azureLightTheme } from './azureTheme.js';
import {
  coreaiBrandVariants,
  coreaiDarkTheme,
  coreaiLightTheme,
  createCoreAIDarkTheme,
  createCoreAILightTheme,
} from './theme.js';

const expectedBaseFontFamily =
  'Aptos, Inter, Helvetica, Arial, system-ui, -apple-system, BlinkMacSystemFont, sans-serif';

describe('CoreAI theme font families', () => {
  it.each([
    coreaiLightTheme,
    coreaiDarkTheme,
    createCoreAILightTheme(coreaiBrandVariants),
    createCoreAIDarkTheme(coreaiBrandVariants),
  ])('uses Inter as the fallback for proportional and numeric text', (theme) => {
    expect(theme.fontFamilyBase).toBe(expectedBaseFontFamily);
    expect(theme.fontFamilyNumeric).toBe(expectedBaseFontFamily);
    expect(theme.fontFamilyMonospace).toBe('"Aptos Mono", Menlo, Monaco, Consolas, monospace');
  });
});

function relativeLuminance(color: string): number {
  const element = document.createElement('span');
  element.style.color = color;
  if (!element.style.color) {
    throw new Error(`Invalid CSS color: ${color}`);
  }
  document.body.append(element);
  const resolvedColor = getComputedStyle(element).color;
  element.remove();

  const channels = resolvedColor.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
  if (!channels) {
    throw new Error(`Expected an opaque RGB color, received ${resolvedColor} for ${color}`);
  }

  const linear = channels.slice(1).map((channel) => {
    const value = Number(channel) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

describe.each([
  ['light', azureLightTheme],
  ['dark', azureDarkTheme],
] as const)('Azure %s theme text contrast', (_mode, theme) => {
  it.each([
    ['colorBrandForegroundLink', 'colorSubtleBackgroundHover'],
    ['colorBrandForegroundLink', 'colorSubtleBackgroundSelected'],
    ['colorBrandForegroundLinkPressed', 'colorSubtleBackgroundPressed'],
    ['colorBrandForegroundLinkSelected', 'colorSubtleBackgroundSelected'],
    ['colorNeutralForeground2BrandPressed', 'colorSubtleBackgroundPressed'],
    ['colorBrandForeground2', 'colorBrandBackground2'],
  ] as const)('%s on %s meets WCAG AA for normal text', (foreground, background) => {
    const foregroundLuminance = relativeLuminance(theme[foreground]);
    const backgroundLuminance = relativeLuminance(theme[background]);
    const ratio =
      (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
      (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);

    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
});
