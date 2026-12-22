// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

/**
 * CoreAI foreground override for Fluent's `MessageBarTitle`.
 *
 * Resets the `MessageBarTitle` slot's `color` to `colorNeutralForeground1`.
 * `MessageBar` currently inherits `colorNeutralForeground2` for its body text,
 * so this override ensures the title's visual hierarchy is preserved.
 *
 * Register under `useMessageBarTitleStyles_unstable` in `../contexts/styleHooks.ts`.
 * With component defaults disabled, the title inherits its color as usual.
 */
import {
  getSlotClassNameProp_unstable,
  makeStyles,
  mergeClasses,
  tokens,
  type MessageBarTitleState,
} from '@fluentui/react-components';
import { useComponentDefaults } from '../contexts/ComponentDefaultsContext.js';

const useStyles = makeStyles({
  titleText: {
    color: tokens.colorNeutralForeground1,
  },
});

export const useMessageBarTitleStyles = (stateUnknown: unknown): void => {
  // Hooks must run unconditionally; gate via the value, not by skipping calls.
  const enabled = useComponentDefaults();
  const styles = useStyles();

  if (!enabled) {
    return;
  }

  const { root } = stateUnknown as MessageBarTitleState;
  root.className = mergeClasses(
    root.className,
    styles.titleText,
    getSlotClassNameProp_unstable(root),
  );
};
