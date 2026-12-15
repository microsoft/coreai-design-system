// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import type { ApplicationInsights, ITelemetryItem } from '@microsoft/applicationinsights-web';
import { errorCategory, sitePath, viewportBucket } from './privacy.mjs';
import { TELEMETRY_EVENTS, type TelemetryEventName, type TelemetryProperties } from './schema';

const connectionString = (import.meta.env.VITE_DOCSITE_APPINSIGHTS_CONNECTION_STRING ?? '').trim();
const environment =
  (import.meta.env.VITE_DOCSITE_TELEMETRY_ENVIRONMENT ?? '').trim() || 'production';
const basePath = import.meta.env.BASE_URL;
const MAX_PENDING_ITEMS = 100;

/** Collection is off unless the build provides a connection string. */
export const telemetryEnabled = connectionString !== '';

type Measurements = Record<string, number>;
type PendingItem =
  | {
      type: 'event';
      name: TelemetryEventName;
      properties: TelemetryProperties;
      measurements?: Measurements;
    }
  | { type: 'page-view'; path: string; properties: TelemetryProperties };

// A random ID held in memory only. It links events within one tab and is never stored.
const tabSession =
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);
let sequence = 0;
let client: ApplicationInsights | undefined;
let loading: Promise<void> | undefined;
const pending: PendingItem[] = [];

export function currentSitePath(): string {
  return sitePath(window.location.pathname, basePath);
}

function commonProperties(): TelemetryProperties {
  sequence += 1;
  return {
    application: 'docsite',
    environment,
    page: currentSitePath(),
    theme: document.documentElement.dataset.theme ?? 'unknown',
    viewport: viewportBucket(window.innerWidth),
    tabSession,
    sequence,
  };
}

function withCommon(properties: TelemetryProperties): TelemetryProperties {
  const merged: TelemetryProperties = { ...commonProperties() };
  for (const [key, value] of Object.entries(properties))
    if (value !== undefined) merged[key] = value;
  return merged;
}

function stripAutomaticData(item: ITelemetryItem): void {
  item.tags ??= {};
  item.tags['ai.cloud.role'] = 'coreai-docsite';
  // The SDK names the operation after pathname + hash. Replace it with the bare site path.
  const operation = currentSitePath();
  item.tags['ai.operation.name'] = operation;
  const trace = item.ext?.trace as { name?: string } | undefined;
  if (trace) trace.name = operation;
  const base = item.baseData as Record<string, unknown> | undefined;
  if (base) {
    delete base.refUri;
    if (typeof base.uri === 'string') base.uri = sitePath(new URL(base.uri).pathname, basePath);
  }
}

function send(item: PendingItem): void {
  if (!client) return;
  if (item.type === 'event') {
    client.trackEvent({
      name: item.name,
      properties: item.properties,
      measurements: item.measurements,
    });
    return;
  }
  client.trackPageView({
    name: item.path,
    uri: `${window.location.origin}${basePath}${item.path.slice(1)}`,
    properties: item.properties,
  });
}

function enqueue(item: PendingItem): void {
  if (!telemetryEnabled) return;
  if (client) {
    send(item);
    return;
  }
  if (pending.length >= MAX_PENDING_ITEMS) pending.shift();
  pending.push(item);
}

/** Loads Application Insights when the build enables telemetry. Safe to call more than once. */
export function startTelemetry(): void {
  if (!telemetryEnabled || loading) return;
  loading = Promise.all([
    import('@microsoft/applicationinsights-core-js'),
    import('@microsoft/applicationinsights-web'),
  ])
    .then(([{ utlDisableStorage }, { ApplicationInsights }]) => {
      // The SDK probes browser storage while it sets up user context, before it reads
      // isStorageUseDisabled. Turning storage off first prevents any storage access.
      utlDisableStorage();
      const instance = new ApplicationInsights({
        config: {
          connectionString,
          disableCookiesUsage: true,
          isStorageUseDisabled: true,
          enableSessionStorageBuffer: false,
          disableExceptionTracking: true,
          enableUnhandledPromiseRejectionTracking: false,
          disableAjaxTracking: true,
          disableFetchTracking: true,
          enableAutoRouteTracking: false,
          autoTrackPageVisitTime: false,
          enableCorsCorrelation: false,
        },
      });
      instance.loadAppInsights();
      instance.addTelemetryInitializer(stripAutomaticData);
      client = instance;
      for (const item of pending.splice(0)) send(item);
    })
    .catch(() => {
      pending.length = 0;
    });
}

export function trackEvent(
  name: TelemetryEventName,
  properties: TelemetryProperties = {},
  measurements?: Measurements,
): void {
  if (!telemetryEnabled) return;
  enqueue({
    type: 'event',
    name,
    properties: withCommon(properties),
    measurements,
  });
}

export function trackPageView(path: string, properties: TelemetryProperties = {}): void {
  if (!telemetryEnabled) return;
  enqueue({ type: 'page-view', path, properties: withCommon(properties) });
}

/** Records only the error category and where it happened. */
export function trackError(
  source: string,
  error: unknown,
  properties: TelemetryProperties = {},
): void {
  trackEvent(TELEMETRY_EVENTS.error, { source, category: errorCategory(error), ...properties });
}

export function flushTelemetry(): void {
  client?.flush(true);
}
