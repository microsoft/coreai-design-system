// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

// Minimal Application Insights sender over the public ingestion API. It has no
// dependencies, batches events, and never throws into the request path.
const { URL, fetch, setTimeout, clearTimeout, console } = globalThis;

/** Parses `InstrumentationKey=...;IngestionEndpoint=...` connection strings. */
export function parseConnectionString(connectionString) {
  const values = Object.fromEntries(
    String(connectionString ?? '')
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf('=');
        return [part.slice(0, index).toLowerCase(), part.slice(index + 1)];
      }),
  );
  const iKey = values.instrumentationkey;
  if (!iKey) return undefined;
  const endpoint = values.ingestionendpoint || 'https://dc.services.visualstudio.com/';
  return {
    iKey,
    trackUrl: new URL('v2/track', endpoint.endsWith('/') ? endpoint : `${endpoint}/`).href,
  };
}

/** Builds one Application Insights custom event envelope. */
export function eventEnvelope({ iKey, role, name, properties, measurements, time = new Date() }) {
  return {
    name: `Microsoft.ApplicationInsights.${iKey.replace(/-/g, '')}.Event`,
    time: time.toISOString(),
    iKey,
    tags: { 'ai.cloud.role': role, 'ai.internal.sdkVersion': 'coreai-agent-proxy:1' },
    data: { baseType: 'EventData', baseData: { ver: 2, name, properties, measurements } },
  };
}

/**
 * Creates a batching tracker. Returns a no-op tracker when the connection string
 * is missing, so the proxy still serves content without telemetry.
 */
export function createTracker({
  connectionString,
  role = 'coreai-docsite-agent-proxy',
  maxBatch = 100,
  intervalMs = 5000,
  send = (url, body) =>
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }),
} = {}) {
  const config = parseConnectionString(connectionString);
  if (!config) return { enabled: false, track() {}, async flush() {} };
  let queue = [];
  let timer;

  async function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (!queue.length) return;
    const batch = queue;
    queue = [];
    try {
      const response = await send(config.trackUrl, JSON.stringify(batch));
      if (response && !response.ok)
        console.warn(`Telemetry ingestion returned ${response.status}.`);
    } catch (error) {
      console.warn('Telemetry ingestion failed.', error?.name ?? 'Error');
    }
  }

  function track(name, properties, measurements) {
    queue.push(eventEnvelope({ iKey: config.iKey, role, name, properties, measurements }));
    if (queue.length >= maxBatch) void flush();
    else if (!timer) {
      timer = setTimeout(() => void flush(), intervalMs);
      timer.unref?.();
    }
  }

  return { enabled: true, track, flush };
}
