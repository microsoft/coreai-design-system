// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

/**
 * Icon-only `Button` with a required `label` shown as a tooltip and used as
 * the button's accessible name. Other supported native button props are
 * forwarded to the CoreAI `Button`; the tooltip behavior comes from Fluent UI.
 */
import * as React from 'react';
import { Tooltip, type ForwardRefComponent } from '@fluentui/react-components';
import { Button, type ButtonProps } from './Button.js';

type NativeButtonProps = Extract<ButtonProps, { as?: 'button' }>;

export type TooltipButtonProps = Omit<
  NativeButtonProps,
  'as' | 'children' | 'aria-label' | 'aria-labelledby' | 'icon'
> & {
  icon: NonNullable<NativeButtonProps['icon']>;
  /** Localized action label used for both the tooltip and the accessible name. */
  label: string;
};

/** An icon-only Button with a tooltip that provides its accessible name. */
export const TooltipButton: ForwardRefComponent<TooltipButtonProps> = React.forwardRef<
  HTMLButtonElement,
  TooltipButtonProps
>(({ appearance = 'subtle', icon, label, size = 'large', ...rest }, ref) => (
  <Tooltip content={label} relationship="label">
    <Button {...rest} as="button" ref={ref} appearance={appearance} icon={icon} size={size} />
  </Tooltip>
));

TooltipButton.displayName = 'TooltipButton';
