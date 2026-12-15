// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

// Logging reverse proxy for the GitHub Pages docsite. Agents that fetch Markdown,
// llms.txt or version.json run no JavaScript, so this is the only place their reads
// can be counted. Every request becomes one Application Insights custom event.
import http from 'node:http';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { agentFamily, isAiAgent } from './agent-family.mjs';
import { createTracker } from './app-insights.mjs';

const { URL, AbortController, AbortSignal, fetch, process, performance, console } = globalThis;

export const EVENT_NAME = 'docsite.agent_request';
const FORWARD_REQUEST_HEADERS = [
  'accept',
  'accept-language',
  'if-none-match',
  'if-modified-since',
  'range',
  'if-range',
];
// Content-Encoding and Content-Length are not forwarded: fetch decodes the body.
const FORWARD_RESPONSE_HEADERS = [
  'content-type',
  'etag',
  'last-modified',
  'cache-control',
  'expires',
  'content-range',
  'accept-ranges',
];
const SOURCE_TAG = /^[a-z0-9][a-z0-9._-]{0,63}$/i;

/** Returns the requested file type, such as `md`, `txt`, `json`, or `html`. */
export function fileType(pathname) {
  const match = /\.([a-z0-9]+)$/i.exec(pathname);
  return match ? match[1].toLowerCase() : 'html';
}

/** Returns a referrer without query string or fragment, or an empty string. */
export function cleanReferrer(referrer) {
  if (!referrer) return '';
  try {
    const url = new URL(referrer);
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? `${url.origin}${url.pathname}`
      : '';
  } catch {
    return '';
  }
}

/** Returns the `src` channel tag when it is a short safe token. */
export function sourceTag(searchParams) {
  const value = searchParams.get('src');
  if (value === null) return '';
  return SOURCE_TAG.test(value) ? value.toLowerCase() : 'invalid';
}

/** Builds the logged properties for one request. Never includes the client IP. */
export function requestProperties({ method, url, headers, status, basePath, environment }) {
  const userAgent = String(headers['user-agent'] ?? '').slice(0, 300);
  const family = agentFamily(userAgent);
  const referrer = cleanReferrer(headers.referer ?? headers.referrer);
  const sitePath = url.pathname.startsWith(basePath)
    ? `/${url.pathname.slice(basePath.length)}`
    : url.pathname;
  return {
    application: 'docsite',
    environment,
    method,
    path: sitePath,
    fileType: fileType(sitePath),
    status: String(status),
    userAgent,
    agentFamily: family,
    aiAgent: String(isAiAgent(family)),
    referrer,
    referrerHost: referrer ? new URL(referrer).host : '',
    src: sourceTag(url.searchParams),
  };
}

/** Creates the proxy server. It does not listen until the caller calls `listen`. */
export function createAgentProxy({
  upstreamOrigin = 'https://microsoft.github.io',
  basePath = '/coreai-design-system/',
  tracker = createTracker(),
  environment = 'production',
  fetchImpl = fetch,
  timeoutMs = 15000,
} = {}) {
  const upstream = new URL(upstreamOrigin);

  async function handle(request, response, url, transfer) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' });
      response.end();
      return;
    }
    if (url.pathname === '/' || url.pathname === basePath.slice(0, -1)) {
      response.writeHead(302, { Location: `${basePath}${url.search}` });
      response.end();
      return;
    }
    if (!url.pathname.startsWith(basePath)) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Not found');
      return;
    }

    // Only the normalized path is forwarded, so the upstream origin cannot change.
    const target = new URL(url.pathname, upstream);
    const headers = {};
    for (const name of FORWARD_REQUEST_HEADERS)
      if (request.headers[name]) headers[name] = request.headers[name];
    headers['user-agent'] = 'coreai-docsite-agent-proxy';

    let upstreamResponse;
    try {
      upstreamResponse = await fetchImpl(target, {
        method: request.method,
        headers,
        redirect: 'manual',
        signal: AbortSignal.any([transfer.signal, AbortSignal.timeout(timeoutMs)]),
      });
    } catch (error) {
      if (transfer.signal.aborted) return;
      console.warn('Upstream request failed.', error?.name ?? 'Error');
      sendError(response, 502, 'Upstream unavailable');
      return;
    }

    const outgoing = {
      'X-CoreAI-Proxy': 'agent-telemetry',
      Link: `<${target.href}>; rel="canonical"`,
    };
    for (const name of FORWARD_RESPONSE_HEADERS) {
      const value = upstreamResponse.headers.get(name);
      if (value) outgoing[name] = value;
    }
    const location = upstreamResponse.headers.get('location');
    if (location) {
      let next;
      try {
        next = new URL(location, target);
      } catch {
        await upstreamResponse.body?.cancel();
        sendError(response, 502, 'Invalid upstream redirect');
        return;
      }
      // Keep redirects on the proxy and keep the source tag across them.
      outgoing.Location =
        next.origin === upstream.origin ? `${next.pathname}${url.search}` : next.href;
    }
    response.writeHead(upstreamResponse.status, outgoing);

    if (request.method === 'HEAD' || !upstreamResponse.body) {
      await upstreamResponse.body?.cancel();
      response.end();
      return;
    }
    const body = Readable.fromWeb(upstreamResponse.body);
    transfer.body = body;
    body.on('data', (chunk) => {
      transfer.bytes += chunk.length;
    });
    body.on('error', () => response.destroy());
    body.pipe(response);
  }

  return http.createServer((request, response) => {
    const started = performance.now();
    let url;
    try {
      url = new URL(request.url ?? '/', 'http://proxy.invalid');
    } catch {
      sendError(response, 400, 'Bad request');
      return;
    }
    if (url.pathname === '/healthz') {
      response.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
      response.end('ok');
      return;
    }

    const controller = new AbortController();
    const transfer = { bytes: 0, body: undefined, signal: controller.signal };
    // `close` fires once for completed and abandoned responses, so each request is
    // logged exactly once. An abandoned response also stops the upstream transfer.
    response.on('close', () => {
      const completed = response.writableFinished;
      if (!completed) {
        controller.abort();
        transfer.body?.destroy();
      }
      tracker.track(
        EVENT_NAME,
        {
          ...requestProperties({
            method: request.method,
            url,
            headers: request.headers,
            status: response.statusCode,
            basePath,
            environment,
          }),
          completed: String(completed),
        },
        { latencyMs: Math.round(performance.now() - started), bytes: transfer.bytes },
      );
    });

    handle(request, response, url, transfer).catch((error) => {
      console.warn('Proxy request failed.', error?.name ?? 'Error');
      sendError(response, 502, 'Proxy error');
    });
  });
}

function sendError(response, status, message) {
  if (response.headersSent) {
    response.destroy();
    return;
  }
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(message);
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const tracker = createTracker({
    connectionString: process.env.APPLICATIONINSIGHTS_CONNECTION_STRING,
  });
  if (!tracker.enabled)
    console.warn('APPLICATIONINSIGHTS_CONNECTION_STRING is not set. Requests are not logged.');
  const server = createAgentProxy({
    upstreamOrigin: process.env.UPSTREAM_ORIGIN || undefined,
    basePath: process.env.UPSTREAM_BASE_PATH || undefined,
    environment: process.env.TELEMETRY_ENVIRONMENT || 'production',
    tracker,
  });
  const port = Number(process.env.PORT || 8080);
  server.listen(port, () => console.log(`Agent proxy listening on port ${port}.`));
  const stop = () => {
    server.close();
    void tracker.flush().finally(() => process.exit(0));
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
