// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import { makeStyles, Option } from '@fluentui/react-components';
import { afterEach, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { cleanup } from 'vitest-browser-react';
import { renderCoreAIComponent } from '../test-utils.js';
import { coreaiLightTheme } from '../index.js';
import { DropdownButton } from './DropdownButton.js';

afterEach(cleanup);

const useStyles = makeStyles({
  custom: { backgroundColor: 'rgb(255, 0, 0)' },
});

function CustomDropdownButton() {
  const styles = useStyles();

  return (
    <DropdownButton
      className={styles.custom}
      label="Sort by"
      value="Newest"
      selectedOptions={['newest']}
      appearance="subtle"
    >
      <Option value="newest">Newest</Option>
      <Option value="oldest">Oldest</Option>
    </DropdownButton>
  );
}

test('uses secondary by default and allows an appearance override', async () => {
  const screen = await renderCoreAIComponent(
    <>
      <DropdownButton label="Default sort" />
      <DropdownButton label="Subtle sort" appearance="subtle" />
    </>,
  );

  const defaultRoot = screen
    .getByRole('combobox', { name: 'Default sort' })
    .element()
    .closest('.fui-DropdownButton')!;
  const subtleRoot = screen
    .getByRole('combobox', { name: 'Subtle sort' })
    .element()
    .closest('.fui-DropdownButton')!;

  expect(getComputedStyle(defaultRoot).backgroundColor).not.toBe(
    getComputedStyle(subtleRoot).backgroundColor,
  );
});

test('preserves a className on the subtle trigger and opens its options', async () => {
  const screen = await renderCoreAIComponent(<CustomDropdownButton />);

  const trigger = screen.getByRole('combobox', { name: 'Sort by' });
  const root = trigger.element().closest('.fui-DropdownButton') as HTMLElement;

  expect(root).not.toBeNull();
  expect(getComputedStyle(root).backgroundColor).toBe('rgb(255, 0, 0)');

  await trigger.click();
  await expect.element(screen.getByRole('option', { name: 'Oldest' })).toBeVisible();
});

test('forwards the disabled state to the trigger', async () => {
  const screen = await renderCoreAIComponent(<DropdownButton label="Sort by" disabled />);

  await expect.element(screen.getByRole('combobox', { name: 'Sort by' })).toBeDisabled();
});

test('applies the secondary hover background and border', async () => {
  const screen = await renderCoreAIComponent(<DropdownButton label="Sort by" />, {
    providerProps: { theme: coreaiLightTheme },
  });
  const root = screen
    .getByRole('combobox', { name: 'Sort by' })
    .element()
    .closest('.fui-DropdownButton') as HTMLElement;

  await expect.element(root).toHaveStyle({
    backgroundColor: coreaiLightTheme.colorNeutralBackground1,
    borderColor: coreaiLightTheme.colorNeutralStroke1,
  });

  await userEvent.hover(root);

  await expect.element(root).toHaveStyle({
    backgroundColor: coreaiLightTheme.colorNeutralBackground1Hover,
    borderColor: coreaiLightTheme.colorNeutralStroke1Hover,
  });
});

test('renders primary label, value, and chevron in the on-brand foreground', async () => {
  const screen = await renderCoreAIComponent(
    <DropdownButton label="Sort by" appearance="primary" value="Newest">
      <Option value="newest">Newest</Option>
    </DropdownButton>,
    { providerProps: { theme: coreaiLightTheme } },
  );
  const trigger = screen.getByRole('combobox', { name: 'Sort by' }).element();
  const root = trigger.closest('.fui-DropdownButton') as HTMLElement;
  const onBrand = { color: coreaiLightTheme.colorNeutralForegroundOnBrand };

  await expect.element(trigger).toHaveStyle(onBrand);
  await expect
    .element(root.querySelector<HTMLElement>('[data-inline-label]')!)
    .toHaveStyle(onBrand);
  await expect
    .element(root.querySelector<HTMLElement>('.fui-Dropdown__expandIcon')!)
    .toHaveStyle(onBrand);
});
