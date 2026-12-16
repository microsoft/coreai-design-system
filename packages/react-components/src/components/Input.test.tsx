// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import { Input as FluentInput, makeStyles } from '@fluentui/react-components';
import { afterEach, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { cleanup } from 'vitest-browser-react';
import { renderCoreAIComponent } from '../test-utils.js';
import { Input } from './Input.js';
import { azureDarkTheme, azureLightTheme } from '../theme/azureTheme.js';

afterEach(async () => {
  vi.restoreAllMocks();
  await cleanup();
});

const useStyles = makeStyles({
  custom: {
    backgroundColor: 'rgb(255, 0, 0)',
  },
});

function CustomInput(props: React.ComponentProps<typeof Input>) {
  const styles = useStyles();

  return <Input className={styles.custom} {...props} />;
}

test('uses filled-darker by default and allows an appearance override', async () => {
  const screen = await renderCoreAIComponent(
    <>
      <Input aria-label="Default input" />
      <Input aria-label="Outline input" appearance="outline" />
    </>,
  );

  const defaultRoot = screen.getByLabelText('Default input').element().closest('.fui-Input')!;
  const outlineRoot = screen.getByLabelText('Outline input').element().closest('.fui-Input')!;

  expect(getComputedStyle(defaultRoot).backgroundColor).not.toBe(
    getComputedStyle(outlineRoot).backgroundColor,
  );
});

test('applies CoreAI inline-label defaults and preserves caller overrides', async () => {
  const screen = await renderCoreAIComponent(
    <CustomInput label="Name" defaultValue="Ada" dynamicWidth truncateTextOverflow />,
  );

  const input = screen.getByLabelText('Name').element() as HTMLInputElement;
  const root = input.closest('.fui-Input') as HTMLElement;
  const label = root.querySelector<HTMLElement>('[data-inline-label]');

  expect(label).not.toBeNull();
  expect(getComputedStyle(label!, '::after').content).toContain(':');
  expect(getComputedStyle(input).getPropertyValue('field-sizing')).toBe('content');
  expect(getComputedStyle(input).textOverflow).toBe('ellipsis');
  expect(getComputedStyle(root).backgroundColor).toBe('rgb(255, 0, 0)');
});

test('keeps the stock Fluent appearance when component defaults are disabled', async () => {
  const screen = await renderCoreAIComponent(
    <>
      <FluentInput aria-label="Stock input" />
      <FluentInput aria-label="Outline input" appearance="outline" />
    </>,
    { providerProps: { withComponentDefaults: false } },
  );

  const stockRoot = screen.getByLabelText('Stock input').element().closest('.fui-Input')!;
  const outlineRoot = screen.getByLabelText('Outline input').element().closest('.fui-Input')!;

  expect(getComputedStyle(stockRoot).backgroundColor).toBe(
    getComputedStyle(outlineRoot).backgroundColor,
  );
});

test('dims a disabled inline label', async () => {
  const screen = await renderCoreAIComponent(<Input label="Name" disabled />);

  const input = screen.getByLabelText('Name').element() as HTMLInputElement;
  const label = input.closest('.fui-Input')?.querySelector<HTMLElement>('[data-inline-label]');

  expect(label).not.toBeNull();
  expect(getComputedStyle(label!).color).toBe(getComputedStyle(input).color);
});

test('adds a CopyButton for read-only values without overriding contentAfter', async () => {
  const screen = await renderCoreAIComponent(
    <>
      <Input label="API key" readOnly value="secret" />
      <Input aria-label="Custom action" readOnly value="value" contentAfter={<span>Custom</span>} />
    </>,
  );

  await expect.element(screen.getByRole('button', { name: 'Copy API key' })).toBeVisible();
  await expect.element(screen.getByText('Custom')).toBeVisible();
  expect(document.querySelectorAll('button[aria-label^="Copy "]')).toHaveLength(1);
});

function contrastRatio(first: string, second: string) {
  function luminance(color: string) {
    const channels = color.match(/[\d.]+/g)?.map(Number);
    if (!channels || channels.length < 3 || (channels.length === 4 && channels[3] !== 1)) {
      throw new Error(`Expected an opaque computed RGB color, received ${color}`);
    }
    const linear = channels.slice(0, 3).map((value) => {
      const srgb = value / 255;
      return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    });
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  }
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test.each([
  ['Azure light', azureLightTheme],
  ['Azure dark', azureDarkTheme],
] as const)(
  'keeps read-only keyboard focus visible and copying usable in %s',
  async (name, theme) => {
    const value = 'https://example.test';
    const writeText = vi
      .spyOn(window.navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined);
    const screen = await renderCoreAIComponent(
      <>
        <button type="button">Before read-only field</button>
        <Input label="Read-only address" readOnly value={value} />
      </>,
      { providerProps: { theme } },
    );
    const field = screen.getByLabelText('Read-only address', { exact: true });
    const input = field.element() as HTMLInputElement;
    const root = input.closest<HTMLElement>('.fui-Input')!;
    const provider = input.closest<HTMLElement>('.fui-FluentProvider')!;

    screen.getByRole('button', { name: 'Before read-only field' }).element().focus();
    await userEvent.tab();
    await expect.element(field).toHaveFocus();
    await expect
      .poll(() => {
        const style = getComputedStyle(root, '::after');
        return (
          Number.parseFloat(style.borderBottomWidth) > 0 &&
          style.borderBottomStyle !== 'none' &&
          Number.parseFloat(style.opacity) > 0.99 &&
          Math.abs(new DOMMatrixReadOnly(style.transform).a) > 0.99
        );
      })
      .toBe(true);

    const stroke = getComputedStyle(root, '::after').borderBottomColor;
    const fill = getComputedStyle(root).backgroundColor;
    const surround = getComputedStyle(provider).backgroundColor;
    expect(
      contrastRatio(stroke, fill),
      `${name} focus underline against its fill`,
    ).toBeGreaterThanOrEqual(3);
    expect(
      contrastRatio(stroke, surround),
      `${name} focus underline against its surroundings`,
    ).toBeGreaterThanOrEqual(3);
    expect(input.readOnly).toBe(true);
    await userEvent.keyboard('x');
    expect(input.value).toBe(value);
    await userEvent.tab();
    const copy = screen.getByRole('button', { name: 'Copy Read-only address' });
    await expect.element(copy).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(writeText).toHaveBeenCalledWith(value);
  },
);
