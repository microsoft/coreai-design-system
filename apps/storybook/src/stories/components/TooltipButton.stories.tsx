// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import type { StoryObj } from '@storybook/react-vite';
import {
  Button,
  LinkButton,
  Tooltip,
  TooltipButton,
  type JSXElement,
} from '@coreai-ds/react-components';
import {
  ArrowClockwiseRegular,
  DeleteRegular,
  DismissRegular,
  OpenRegular,
  PlayRegular,
} from '@fluentui/react-icons';

const styles = /* css */ `
  .tooltip-button-example {
    display: flex;
    flex-direction: column;
    row-gap: var(--spacingVerticalM);
    align-items: flex-start;
    padding: var(--spacingVerticalL);
  }

  .tooltip-button-example__panel {
    display: flex;
    align-items: center;
    justify-content: space-between;
    column-gap: var(--spacingHorizontalL);
    min-width: 280px;
    padding: var(--spacingVerticalS) var(--spacingHorizontalM);
    border: var(--strokeWidthThin) solid var(--colorNeutralStroke1);
    border-radius: var(--borderRadiusMedium);
  }

  .tooltip-button-example__toolbar {
    display: flex;
    align-items: center;
    column-gap: var(--spacingHorizontalXS);
  }

  .tooltip-button-example__appearances {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacingVerticalM) var(--spacingHorizontalL);
  }

  .tooltip-button-example__appearance {
    display: flex;
    flex-direction: column;
    align-items: center;
    row-gap: var(--spacingVerticalXS);
  }

  .tooltip-button-example__note {
    margin: 0;
    font-size: var(--fontSizeBase200);
    color: var(--colorNeutralForeground3);
  }
`;

/**
 * Hover or tab to the dismiss button to see its label. The same label names the
 * button for assistive technology before the tooltip opens.
 */
export const Default: StoryObj = {
  render: function Render(): JSXElement {
    const [open, setOpen] = React.useState(true);

    return (
      <>
        <style>{styles}</style>
        <div className="tooltip-button-example">
          {open ? (
            <div className="tooltip-button-example__panel">
              <span>Deployment details</span>
              <TooltipButton
                label="Close panel"
                icon={<DismissRegular />}
                onClick={() => setOpen(false)}
              />
            </div>
          ) : (
            <Button onClick={() => setOpen(true)}>Show panel</Button>
          )}
        </div>
      </>
    );
  },
};

/**
 * A row of resource actions. Delete is disabled, and the reason is shown as
 * visible text because a disabled button can't receive focus to show its tooltip.
 * Opening in a new tab is navigation, so it uses `LinkButton` with a label tooltip
 * instead of `TooltipButton`.
 */
export const ResourceActions: StoryObj = {
  render: function Render(): JSXElement {
    const [status, setStatus] = React.useState('Stopped');

    return (
      <>
        <style>{styles}</style>
        <div className="tooltip-button-example">
          <div className="tooltip-button-example__toolbar">
            <TooltipButton
              label="Refresh"
              icon={<ArrowClockwiseRegular />}
              onClick={() => setStatus((current) => `${current} · refreshed`)}
            />
            <TooltipButton
              label="Start"
              icon={<PlayRegular />}
              onClick={() => setStatus('Running')}
            />
            <TooltipButton label="Delete" icon={<DeleteRegular />} disabled />
            <Tooltip content="Open in new tab" relationship="label">
              <LinkButton
                appearance="subtle"
                size="large"
                href="https://example.com"
                target="_blank"
                rel="noopener noreferrer"
                icon={<OpenRegular />}
              />
            </Tooltip>
          </div>
          <p className="tooltip-button-example__note">Status: {status}</p>
          <p className="tooltip-button-example__note">Protected resources can't be deleted.</p>
        </div>
      </>
    );
  },
};

/**
 * Compare the default subtle appearance with the other Button appearances.
 * Every example uses the same icon and the default large size.
 */
export const Appearances: StoryObj = {
  render: (): JSXElement => {
    const examples = [
      { name: 'Subtle (default)', appearance: undefined },
      { name: 'Primary', appearance: 'primary' },
      { name: 'Secondary', appearance: 'secondary' },
      { name: 'Outline', appearance: 'outline' },
      { name: 'Transparent', appearance: 'transparent' },
    ] as const;

    return (
      <>
        <style>{styles}</style>
        <div className="tooltip-button-example">
          <div className="tooltip-button-example__appearances">
            {examples.map(({ name, appearance }) => (
              <div key={name} className="tooltip-button-example__appearance">
                <TooltipButton
                  label="Refresh"
                  icon={<ArrowClockwiseRegular />}
                  appearance={appearance}
                />
                <span className="tooltip-button-example__note">{name}</span>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  },
};

/**
 * An icon-only `Button` with a required `label`. The label is shown as a tooltip on
 * hover or keyboard focus and is also the button's accessible name.
 *
 * @summary An icon-only button that uses its label as both tooltip and accessible name.
 */
export default {
  title: 'Components/Button/TooltipButton',
  component: TooltipButton,
};
