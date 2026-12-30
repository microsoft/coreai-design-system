// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

/** Runs `update` now and whenever a target resizes; returns the cleanup. */
export function observeResize(targets: readonly Element[], update: () => void): () => void {
  update();
  const observer = new ResizeObserver(update);
  for (const target of targets) observer.observe(target);
  return () => observer.disconnect();
}
