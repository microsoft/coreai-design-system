// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import { DismissRegular } from '@fluentui/react-icons';
import { afterEach, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { cleanup } from 'vitest-browser-react';
import { renderCoreAIComponent } from '../test-utils.js';
import { TooltipButton } from './TooltipButton.js';

afterEach(cleanup);

test('names the button before showing the same label on hover', async () => {
  const label = 'Close panel';
  const screen = await renderCoreAIComponent(
    <TooltipButton icon={<DismissRegular />} label={label} />,
  );
  const button = screen.getByRole('button', { name: label, exact: true });
  const tooltip = screen.getByRole('tooltip');

  await expect.element(button).toBeVisible();
  expect(tooltip.query()).toBeNull();

  await userEvent.hover(button);

  await expect.element(tooltip).toBeVisible();
  await expect.element(tooltip).toHaveTextContent(label);
});

test('shows the tooltip on keyboard focus and forwards keyboard activation', async () => {
  const onClick = vi.fn();
  const label = 'Close panel';
  const screen = await renderCoreAIComponent(
    <>
      <button type="button">Before panel action</button>
      <TooltipButton icon={<DismissRegular />} label="Disabled action" disabled onClick={onClick} />
      <TooltipButton icon={<DismissRegular />} label={label} onClick={onClick} />
    </>,
  );
  const disabledButton = screen.getByRole('button', { name: 'Disabled action' });
  const button = screen.getByRole('button', { name: label, exact: true });
  const tooltip = screen.getByRole('tooltip');

  await expect.element(disabledButton).toBeDisabled();
  screen.getByRole('button', { name: 'Before panel action' }).element().focus();
  await userEvent.tab();

  await expect.element(button).toHaveFocus();
  await expect.element(tooltip).toBeVisible();
  await expect.element(tooltip).toHaveTextContent(label);
  expect(onClick).not.toHaveBeenCalled();

  await userEvent.keyboard('{Enter}');

  expect(onClick).toHaveBeenCalledOnce();
});
