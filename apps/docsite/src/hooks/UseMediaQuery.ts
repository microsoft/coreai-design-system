// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';

export const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

/** Tracks whether a CSS media query matches, updating when it changes. */
export function useMediaQuery(query: string): boolean {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const list = matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return React.useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => false,
  );
}
