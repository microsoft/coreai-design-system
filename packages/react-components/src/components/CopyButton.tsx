// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

/**
 * `CopyButton` — a `Button` preset for copy-to-clipboard actions.
 *
 * Wraps the CoreAI `Button` with:
 *   - a copy icon (`bundleIcon(CopyFilled, CopyRegular)`) that swaps to a
 *     checkmark for ~1.5s after a successful copy,
 *   - an idle label tooltip for icon-only use,
 *   - transient success or failure feedback, and
 *   - a `subtle` default appearance.
 *
 * Pass the text to copy via `contentToCopy`. Use `onCopySuccess` and
 * `onCopyError` for outcome-dependent behavior. An `aria-label` is required so
 * screen readers can differentiate multiple copy buttons on a page. Success
 * and failure messages are announced to screen readers. All other `Button`
 * props are forwarded unchanged.
 */
import * as React from 'react';
import {
  makeStyles,
  mergeClasses,
  Tooltip,
  type ButtonProps,
  type ForwardRefComponent,
  type TooltipProps,
} from '@fluentui/react-components';
import {
  bundleIcon,
  ClipboardCheckmarkFilled,
  ClipboardCheckmarkRegular,
  CopyFilled,
  CopyRegular,
} from '@fluentui/react-icons';
import { Button } from './Button.js';

const CopyIcon = bundleIcon(CopyFilled, CopyRegular);
const CopiedIcon = bundleIcon(ClipboardCheckmarkFilled, ClipboardCheckmarkRegular);

const useCopyButtonStyles = makeStyles({
  visuallyHidden: {
    clipPath: 'inset(50%)',
    height: '1px',
    marginBottom: '-1px',
    marginLeft: '-1px',
    marginRight: '-1px',
    marginTop: '-1px',
    overflow: 'hidden',
    position: 'absolute',
    whiteSpace: 'nowrap',
    width: '1px',
  },
});

async function writeClipboardText(text: string): Promise<boolean> {
  try {
    await window.navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error('Failed to write to clipboard:', error);
    return false;
  }
}

export type CopyButtonProps = ButtonProps & {
  /** Text written to the clipboard when the button is clicked. */
  contentToCopy: string | undefined;
  /** Confirmation shown above the button after copying. Defaults to "Copied". */
  copiedMessage?: string;
  /** Failure shown above the button when copying fails. Defaults to "Copy failed". */
  copyFailedMessage?: string;
  /** Required so screen readers can differentiate multiple copy buttons on a page. */
  'aria-label': string;
  /** Called after the clipboard write completes successfully. */
  onCopySuccess?: () => void;
  /** Called when the clipboard write fails. */
  onCopyError?: () => void;
};

/**
 * A Button preset for copy-to-clipboard actions.
 */
export const CopyButton: ForwardRefComponent<CopyButtonProps> = React.forwardRef<
  HTMLButtonElement,
  CopyButtonProps
>((props, ref) => {
  const {
    contentToCopy,
    copiedMessage = 'Copied',
    copyFailedMessage = 'Copy failed',
    appearance = 'subtle',
    className,
    onClick,
    onCopySuccess,
    onCopyError,
    ...rest
  } = props;
  const classes = useCopyButtonStyles();
  const [copyResult, setCopyResult] = React.useState<'idle' | 'copied' | 'failed'>('idle');
  const [isLabelVisible, setIsLabelVisible] = React.useState(false);
  const timeoutRef = React.useRef<number | undefined>(undefined);
  const hasFeedback = copyResult !== 'idle';
  const feedbackMessage =
    copyResult === 'copied'
      ? copiedMessage
      : copyResult === 'failed'
        ? copyFailedMessage
        : undefined;
  const isIconOnly = React.Children.count(rest.children) === 0;

  const handleLabelVisibleChange = React.useCallback<NonNullable<TooltipProps['onVisibleChange']>>(
    (_event, { visible }) => {
      setIsLabelVisible(visible);
    },
    [],
  );

  const handleClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {
      (
        onClick as
          ((e: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void) | undefined
      )?.(event);
      if (contentToCopy) {
        setCopyResult('idle');
        void writeClipboardText(contentToCopy).then((copied) => {
          if (copied) {
            setCopyResult('copied');
            onCopySuccess?.();
          } else {
            setCopyResult('failed');
            onCopyError?.();
          }
        });
      }
    },
    [contentToCopy, onClick, onCopyError, onCopySuccess],
  );

  React.useEffect(() => {
    if (copyResult === 'idle') {
      return undefined;
    }

    timeoutRef.current = window.setTimeout(() => {
      setCopyResult('idle');
    }, 1500);

    return () => {
      if (timeoutRef.current !== undefined) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, [copyResult]);

  // Reset the feedback state whenever the content to copy changes.
  React.useEffect(() => {
    setCopyResult('idle');
  }, [contentToCopy]);

  return (
    <>
      <Tooltip
        content={feedbackMessage ?? rest['aria-label']}
        positioning="above"
        relationship={isIconOnly && !hasFeedback ? 'label' : 'inaccessible'}
        visible={hasFeedback || (isIconOnly && isLabelVisible)}
        onVisibleChange={isIconOnly ? handleLabelVisibleChange : undefined}
      >
        <Button
          ref={ref}
          appearance={appearance}
          className={mergeClasses('fui-CopyButton', className)}
          icon={copyResult === 'copied' ? <CopiedIcon aria-hidden /> : <CopyIcon aria-hidden />}
          onClick={handleClick}
          {...rest}
        />
      </Tooltip>
      <span aria-atomic="true" aria-live="polite" className={classes.visuallyHidden} role="status">
        {feedbackMessage}
      </span>
    </>
  );
}) as ForwardRefComponent<CopyButtonProps>;

CopyButton.displayName = 'CopyButton';
