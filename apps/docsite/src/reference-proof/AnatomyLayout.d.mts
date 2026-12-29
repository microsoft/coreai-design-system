// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

export interface AnatomyRect {
  key: string;
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface AnatomyAnnotation {
  key: string;
  side: 'left' | 'right';
  edge: 'left' | 'right' | 'top' | 'bottom';
  anchorX: number;
  anchorY: number;
  markerX: number;
  markerY: number;
  points: { x: number; y: number }[];
}

export function layoutAnatomy(
  boxes: AnatomyRect[],
  bounds: { width: number; height: number },
  options?: {
    markerSize?: number;
    gap?: number;
    /** Everything the example renders, so markers also clear text that isn't a part. */
    content?: Omit<AnatomyRect, 'key'>;
  },
): AnatomyAnnotation[];
