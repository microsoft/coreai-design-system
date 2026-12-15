// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

export interface ControlElement {
  closest?(selector: string): ControlElement | null;
  getAttribute?(name: string): string | null;
  tagName?: string;
}

export function safeId(value: unknown): string;
export function sitePath(pathname: string, basePath?: string): string;
export function destinationCategory(href: string, currentOrigin: string): string;
export function referrerCategory(referrer: string, currentOrigin: string): string;
export function resourceType(path: string): string;
export function scrollPercent(
  scrollTop: number,
  clientHeight: number,
  scrollHeight: number,
): number;
export function scrollMilestone(percent: number): number;
export function errorCategory(error: unknown): string;
export function viewportBucket(width: number): 'small' | 'medium' | 'large';
export function controlKind(element: ControlElement): string;
export function controlRegion(element: ControlElement): string;
export function controlId(
  element: ControlElement,
  options?: { basePath?: string; currentOrigin?: string },
): string;
