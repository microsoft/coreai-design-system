// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import {
  controlId,
  controlKind,
  controlRegion,
  destinationCategory,
  referrerCategory,
  resourceType,
  scrollMilestone,
  scrollPercent,
  sitePath,
} from './privacy.mjs';
import { flushTelemetry, telemetryEnabled, trackError, trackEvent, trackPageView } from './client';
import { TELEMETRY_EVENTS } from './schema';

const basePath = import.meta.env.BASE_URL;
const CONTROL_SELECTOR = [
  'a[href]',
  'button',
  'summary',
  'input[type="checkbox"]',
  'input[type="radio"]',
  '[role="button"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="menuitemradio"]',
  '[role="menuitemcheckbox"]',
  '[role="option"]',
  '[role="treeitem"]',
  '[role="switch"]',
  '[data-copy]',
  '[data-copy-source]',
  '[data-telemetry]',
].join(',');
const COPY_SELECTOR = '[data-copy], [data-copy-source], [data-telemetry^="copy"]';

/** Returns the stable telemetry ID for a control. */
export function idFor(element: Element): string {
  return controlId(element, { basePath, currentOrigin: window.location.origin });
}

// Reads state after the click's own handlers commit. A timer, unlike an animation
// frame, still runs when the page is in a background tab.
function afterUpdate(callback: () => void): void {
  window.setTimeout(callback, 0);
}

function onClick(event: MouseEvent): void {
  if (!(event.target instanceof Element)) return;
  const element = event.target.closest<HTMLElement>(CONTROL_SELECTOR);
  if (!element) return;
  const control = idFor(element);
  const kind = controlKind(element);
  trackEvent(TELEMETRY_EVENTS.click, { control, kind, region: controlRegion(element) });

  if (element.matches(COPY_SELECTOR) || element.closest('[data-telemetry^="copy"]'))
    trackEvent(TELEMETRY_EVENTS.copy, { control });

  const link = element.closest<HTMLAnchorElement>('a[href]');
  if (link) {
    const href = link.getAttribute('href') ?? '';
    const category = destinationCategory(href, window.location.origin);
    if (category === 'internal') {
      const target = sitePath(new URL(link.href).pathname, basePath);
      const type = resourceType(target);
      if (type !== 'html')
        trackEvent(TELEMETRY_EVENTS.agentResourceLink, { control, target, type });
    } else if (!href.startsWith('#')) {
      trackEvent(TELEMETRY_EVENTS.outboundLink, { control, destination: category });
    }
  }

  if (kind === 'tab') {
    afterUpdate(() =>
      trackEvent(TELEMETRY_EVENTS.tabSelected, {
        control,
        selected: element.getAttribute('aria-selected') === 'true',
      }),
    );
  }
  const details = element.tagName === 'SUMMARY' ? element.closest('details') : null;
  if (details || element.hasAttribute('aria-expanded')) {
    afterUpdate(() =>
      trackEvent(TELEMETRY_EVENTS.disclosureToggled, {
        control,
        expanded: details ? details.open : element.getAttribute('aria-expanded') === 'true',
      }),
    );
  }
}

/** Tracks visible time and scroll depth for the current page. */
const engagement = {
  path: '',
  visibleMs: 0,
  visibleSince: 0,
  maxScroll: 0,
  measure(region: Element | null = document.querySelector('.app-page')) {
    const element = region instanceof HTMLElement ? region : document.documentElement;
    this.maxScroll = Math.max(
      this.maxScroll,
      scrollPercent(element.scrollTop, element.clientHeight, element.scrollHeight),
    );
  },
  pause() {
    if (this.visibleSince) this.visibleMs += performance.now() - this.visibleSince;
    this.visibleSince = 0;
  },
  resume() {
    if (!this.visibleSince && document.visibilityState === 'visible')
      this.visibleSince = performance.now();
  },
  flush(reason: string) {
    if (!this.path) return;
    this.pause();
    // On navigation the scroll region already shows the next page, so keep the depth
    // recorded while the previous page was on screen.
    if (reason !== 'navigation') this.measure();
    const visibleMs = Math.round(this.visibleMs);
    if (visibleMs > 0 || reason === 'navigation')
      trackEvent(
        TELEMETRY_EVENTS.pageEngagement,
        { path: this.path, reason, scrollMilestone: scrollMilestone(this.maxScroll) },
        { visibleMs, maxScrollPercent: this.maxScroll },
      );
    this.visibleMs = 0;
    this.resume();
  },
  begin(path: string) {
    this.flush('navigation');
    this.path = path;
    this.visibleMs = 0;
    this.maxScroll = 0;
    this.visibleSince = 0;
    this.resume();
    this.measure();
  },
};

function onScroll(event: Event): void {
  const target = event.target;
  if (target === document) engagement.measure(document.documentElement);
  else if (target instanceof Element && target.classList.contains('app-page'))
    engagement.measure(target);
}

function onVisibilityChange(): void {
  if (document.visibilityState === 'hidden') {
    engagement.flush('hidden');
    engagement.pause();
    flushTelemetry();
  } else engagement.resume();
}

function onPageHide(): void {
  engagement.flush('pagehide');
  flushTelemetry();
}

function onError(event: ErrorEvent): void {
  trackError('window', event.error);
}

function onRejection(event: PromiseRejectionEvent): void {
  trackError('promise', event.reason);
}

let installed = false;

/** Installs document-level listeners once. Does nothing when telemetry is off. */
export function installTelemetryListeners(): void {
  if (!telemetryEnabled || installed) return;
  installed = true;
  document.addEventListener('click', onClick, { capture: true });
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
}

let previousPath = '';

/** Records a page view with its navigation path, and starts engagement tracking for it. */
export function recordPageView(path: string, navigation: string): void {
  if (!telemetryEnabled || path === previousPath) return;
  const initial = previousPath === '';
  trackPageView(path, {
    previousPath: initial ? undefined : previousPath,
    navigation: initial ? 'initial' : navigation.toLowerCase(),
    referrer: initial ? referrerCategory(document.referrer, window.location.origin) : 'internal',
    type: resourceType(path),
  });
  previousPath = path;
  engagement.begin(path);
}
