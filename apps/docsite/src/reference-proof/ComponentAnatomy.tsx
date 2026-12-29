// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import { Text } from '@coreai-ds/react-components';
import { layoutAnatomy, type AnatomyRect } from './AnatomyLayout.mjs';

interface AnatomyPart {
  key: string;
  label: string;
  element: HTMLElement;
}

const markerSize = 20;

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
  const [boxes, setBoxes] = React.useState<AnatomyRect[]>([]);
  const [bounds, setBounds] = React.useState({ width: 0, height: 0 });
  const [content, setContent] = React.useState<Omit<AnatomyRect, 'key'>>();
  const [active, setActive] = React.useState<string>();
  // Examples that size to their parent collapse in the centered stage, so let those fill it.
  const [fill, setFill] = React.useState(false);
  // Examples wider than the figure column get the full width, with the legend below.
  const [wide, setWide] = React.useState(false);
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
      const overflows = parts.some((part) => {
        const rect = part.element.getBoundingClientRect();
        return rect.width > 0 && (rect.left < origin.left || rect.right > origin.right);
      });
      if (!wide && (overflows || frame.scrollWidth > frame.clientWidth + 1)) {
        setWide(true);
        return;
      }
      setBounds({ width: frame.clientWidth, height: frame.clientHeight });
      const extent = element.getBoundingClientRect();
      setContent({
        top: extent.top - origin.top - frame.clientTop,
        left: extent.left - origin.left - frame.clientLeft,
        width: extent.width,
        height: extent.height,
      });
      setBoxes(
        parts.flatMap((part) => {
          const rect = part.element.getBoundingClientRect();
          if (!rect.width || !rect.height) return [];
          return [
            {
              key: part.key,
              top: rect.top - origin.top - frame.clientTop,
              left: rect.left - origin.left - frame.clientLeft,
              width: rect.width,
              height: rect.height,
            },
          ];
        }),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(element);
    for (const part of parts) observer.observe(part.element);
    return () => observer.disconnect();
  }, [parts, visible, fill, wide]);
  const shown = parts.filter((part) => boxes.some((box) => box.key === part.key));
  const legend = shown.length >= 2 ? shown : parts;
  const numbered = boxes.filter((box) => legend.some((part) => part.key === box.key));
  const annotations = layoutAnatomy(numbered, bounds, { markerSize, content });
  const number = (key: string) => legend.findIndex((part) => part.key === key) + 1;
  const state = (key: string) =>
    active === undefined ? '' : active === key ? ' is-active' : ' is-muted';
  const radius = markerSize / 2;
  return (
    <div className={`reference-anatomy__layout${wide ? ' reference-anatomy__layout--wide' : ''}`}>
      <div className="reference-anatomy__figure" aria-hidden="true" ref={figure}>
        <div
          className={`reference-anatomy__stage${fill ? ' reference-anatomy__stage--fill' : ''}`}
          ref={stage}
        >
          {children}
        </div>
        {numbered.map((box) => (
          <div
            key={box.key}
            className={`reference-anatomy__box${state(box.key)}`}
            style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
          />
        ))}
        <svg
          className="reference-anatomy__leaders"
          width={bounds.width}
          height={bounds.height}
          viewBox={`0 0 ${bounds.width} ${bounds.height}`}
        >
          {annotations.map((item) => (
            <g key={item.key} className={`reference-anatomy__leader${state(item.key)}`}>
              <polyline points={item.points.map((point) => `${point.x},${point.y}`).join(' ')} />
              <circle cx={item.anchorX} cy={item.anchorY} r={3} />
            </g>
          ))}
        </svg>
        {annotations.map((item) => (
          <span
            key={item.key}
            className={`reference-anatomy__marker${state(item.key)}`}
            style={{ top: item.markerY - radius, left: item.markerX - radius }}
          >
            {number(item.key)}
          </span>
        ))}
      </div>
      <ol className="reference-anatomy__legend" onMouseLeave={() => setActive(undefined)}>
        {legend.map((part) => (
          <li
            key={part.key}
            className={state(part.key).trim() || undefined}
            onMouseEnter={() => setActive(part.key)}
          >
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
