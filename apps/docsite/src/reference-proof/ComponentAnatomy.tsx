// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import { Text } from '@coreai-ds/react-components';

interface AnatomyPart {
  key: string;
  label: string;
  element: HTMLElement;
}

interface AnatomyBox {
  key: string;
  top: number;
  left: number;
  width: number;
  height: number;
  markerTop: number;
  markerLeft: number;
}

const markerSize = 20;

/** Nested parts often share a corner, so nudge collisions left into the figure gutter (then right). */
export function placeMarkers(boxes: Omit<AnatomyBox, 'markerTop' | 'markerLeft'>[]): AnatomyBox[] {
  const placed: { top: number; left: number }[] = [];
  const step = markerSize + 4;
  const collides = (top: number, left: number) =>
    placed.some(
      (marker) =>
        Math.abs(marker.top - top) < markerSize + 2 &&
        Math.abs(marker.left - left) < markerSize + 2,
    );
  return boxes.map((box) => {
    const top = box.top - markerSize / 2;
    const origin = box.left - markerSize - 2;
    let left = origin;
    while (collides(top, left) && left - step >= 0) left -= step;
    if (collides(top, left)) {
      left = origin;
      while (collides(top, left)) left += step;
    }
    placed.push({ top, left });
    return { ...box, markerTop: top - box.top, markerLeft: left - box.left };
  });
}

const maxParts = 9;

function words(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .toLowerCase();
}

function sentence(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Fluent marks each component root as `fui-Name` and each slot as `fui-Name__slot`. */
export function anatomyParts(root: HTMLElement, component: string): AnatomyPart[] {
  const container = root.querySelector<HTMLElement>(`.fui-${component}`);
  if (!container) return [];
  const parts: AnatomyPart[] = [];
  const seen = new Set<string>();
  for (const element of [
    container,
    ...container.querySelectorAll<HTMLElement>('[class*="fui-"]'),
  ]) {
    for (const className of element.classList) {
      const match = /^fui-([A-Z][A-Za-z]*)(?:__([a-z][A-Za-z]*))?$/.exec(className);
      if (!match || !match[1].startsWith(component) || seen.has(className)) continue;
      const [, owner, slot] = match;
      if (owner === component && !slot && element !== container) continue;
      seen.add(className);
      const label =
        element === container
          ? 'Container'
          : !slot
            ? sentence(words(owner))
            : owner === component
              ? sentence(words(slot))
              : `${sentence(words(slot))} (${words(owner)})`;
      parts.push({ key: className, label, element });
    }
  }
  return parts.slice(0, maxParts);
}

export function ComponentAnatomy({
  target,
  component,
  children,
}: {
  target: HTMLElement;
  component: string;
  children: React.ReactNode;
}) {
  const figure = React.useRef<HTMLDivElement>(null);
  const stage = React.useRef<HTMLDivElement>(null);
  const [parts, setParts] = React.useState<AnatomyPart[]>([]);
  const [boxes, setBoxes] = React.useState<AnatomyBox[]>([]);
  // Examples that size to their parent collapse in the centered stage, so let those fill it.
  const [fill, setFill] = React.useState(false);
  React.useEffect(() => {
    const element = stage.current;
    if (!element) return;
    element.inert = true;
    let frame = 0;
    const read = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setParts(anatomyParts(element, component)));
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(element, { childList: true, subtree: true, attributeFilter: ['class'] });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [component]);
  const visible = parts.length >= 2;
  React.useLayoutEffect(() => {
    const heading = target.previousElementSibling;
    target.hidden = !visible;
    if (heading instanceof HTMLElement && heading.id === 'specifications-anatomy')
      heading.hidden = !visible;
  }, [target, visible]);
  React.useEffect(() => {
    const element = stage.current;
    const frame = figure.current;
    if (!element || !frame || !visible) return;
    const measure = () => {
      const origin = frame.getBoundingClientRect();
      if (!origin.width) return;
      if (!fill && !parts[0].element.getBoundingClientRect().width) {
        setFill(true);
        return;
      }
      setBoxes(
        placeMarkers(
          parts.flatMap((part) => {
            const rect = part.element.getBoundingClientRect();
            if (!rect.width || !rect.height) return [];
            return [
              {
                key: part.key,
                top: rect.top - origin.top,
                left: rect.left - origin.left,
                width: rect.width,
                height: rect.height,
              },
            ];
          }),
        ),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(element);
    for (const part of parts) observer.observe(part.element);
    return () => observer.disconnect();
  }, [parts, visible, fill]);
  const shown = parts.filter((part) => boxes.some((box) => box.key === part.key));
  const legend = shown.length >= 2 ? shown : parts;
  return (
    <div className="reference-anatomy__layout">
      <div className="reference-anatomy__figure" aria-hidden="true" ref={figure}>
        <div
          className={`reference-anatomy__stage${fill ? ' reference-anatomy__stage--fill' : ''}`}
          ref={stage}
        >
          {children}
        </div>
        {boxes.map((box) => {
          const number = legend.findIndex((part) => part.key === box.key) + 1;
          if (!number) return null;
          return (
            <div
              key={box.key}
              className="reference-anatomy__box"
              style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
            >
              <span
                className="reference-anatomy__marker"
                style={{ top: box.markerTop, left: box.markerLeft }}
              >
                {number}
              </span>
            </div>
          );
        })}
      </div>
      <ol className="reference-anatomy__legend">
        {legend.map((part) => (
          <li key={part.key}>
            <Text size={300} foreground={1}>
              {part.label}
            </Text>{' '}
            <code>{part.key}</code>
          </li>
        ))}
      </ol>
    </div>
  );
}
