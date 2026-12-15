// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { once } from 'node:events';
import test from 'node:test';
import { agentFamily, isAiAgent } from '../agent-proxy/agent-family.mjs';
import {
  createTracker,
  eventEnvelope,
  parseConnectionString,
} from '../agent-proxy/app-insights.mjs';
import { EVENT_NAME, createAgentProxy } from '../agent-proxy/server.mjs';

const { fetch, setTimeout, Response, ReadableStream, TextEncoder, AbortController } = globalThis;

test('user agents map to coarse agent families', () => {
  const cases = {
    'GitHubCopilotChat/0.30.0': 'github-copilot',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0)': 'claude',
    'Claude-User (claude-code/1.2)': 'claude',
    'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)': 'openai',
    'Mozilla/5.0 (compatible; ChatGPT-User/1.0)': 'openai',
    'Mozilla/5.0 (compatible; PerplexityBot/1.0)': 'perplexity',
    'Mozilla/5.0 (compatible; Googlebot/2.1)': 'search-crawler',
    'Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/120.0': 'automation',
    'python-requests/2.32.3': 'http-client',
    'curl/8.7.1': 'http-client',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) Safari/605.1.15': 'browser',
    '': 'unknown',
  };
  for (const [userAgent, family] of Object.entries(cases))
    assert.equal(agentFamily(userAgent), family, userAgent);
  assert.equal(isAiAgent('claude'), true);
  assert.equal(isAiAgent('browser'), false);
});

test('connection strings and envelopes follow the ingestion format', () => {
  assert.equal(parseConnectionString(''), undefined);
  const config = parseConnectionString(
    'InstrumentationKey=1234-abcd;IngestionEndpoint=https://westus2-1.in.applicationinsights.azure.com/',
  );
  assert.deepEqual(config, {
    iKey: '1234-abcd',
    trackUrl: 'https://westus2-1.in.applicationinsights.azure.com/v2/track',
  });
  const envelope = eventEnvelope({
    iKey: '1234-abcd',
    role: 'proxy',
    name: 'event',
    properties: { a: '1' },
    measurements: { b: 2 },
    time: new Date(0),
  });
  assert.equal(envelope.name, 'Microsoft.ApplicationInsights.1234abcd.Event');
  assert.equal(envelope.data.baseType, 'EventData');
  assert.deepEqual(envelope.data.baseData.measurements, { b: 2 });
});

test('the tracker is a no-op without a connection string and batches when configured', async () => {
  assert.equal(createTracker({ connectionString: '' }).enabled, false);
  const sent = [];
  const tracker = createTracker({
    connectionString: 'InstrumentationKey=k;IngestionEndpoint=http://ingest.invalid/',
    maxBatch: 2,
    send: async (url, body) => {
      sent.push({ url, items: JSON.parse(body) });
      return { ok: true };
    },
  });
  tracker.track('one', {}, {});
  tracker.track('two', {}, {});
  await tracker.flush();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, 'http://ingest.invalid/v2/track');
  assert.deepEqual(
    sent[0].items.map((item) => item.data.baseData.name),
    ['one', 'two'],
  );
});

async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return `http://127.0.0.1:${server.address().port}`;
}

test('the proxy serves the docsite base path and logs each request', async (t) => {
  const upstream = http.createServer((request, response) => {
    if (request.url === '/coreai-design-system/llms.txt') {
      response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', ETag: '"v1"' });
      response.end('# CoreAI documentation for agents');
    } else if (request.url === '/coreai-design-system/components/Button') {
      response.writeHead(301, {
        Location: `http://${request.headers.host}/coreai-design-system/components/Button/`,
      });
      response.end();
    } else {
      response.writeHead(404);
      response.end('missing');
    }
  });
  const upstreamOrigin = await listen(upstream);
  const tracked = [];
  const proxy = createAgentProxy({
    upstreamOrigin,
    environment: 'test',
    tracker: {
      track: (name, properties, measurements) => tracked.push({ name, properties, measurements }),
    },
  });
  const origin = await listen(proxy);
  t.after(() => {
    proxy.close();
    upstream.close();
  });

  const llms = await fetch(`${origin}/coreai-design-system/llms.txt?src=readme`, {
    headers: {
      'User-Agent': 'Claude-User/1.0',
      Referer: 'https://github.com/org/repo/blob/main/README.md?token=secret#top',
    },
  });
  assert.equal(llms.status, 200);
  assert.equal(llms.headers.get('content-type'), 'text/plain; charset=utf-8');
  assert.match(llms.headers.get('link'), /rel="canonical"/);
  assert.equal(await llms.text(), '# CoreAI documentation for agents');

  const redirect = await fetch(`${origin}/coreai-design-system/components/Button?src=skill`, {
    redirect: 'manual',
  });
  assert.equal(redirect.status, 301);
  assert.equal(
    redirect.headers.get('location'),
    '/coreai-design-system/components/Button/?src=skill',
  );

  assert.equal((await fetch(`${origin}/elsewhere/`)).status, 404);
  assert.equal(
    (await fetch(`${origin}/coreai-design-system/llms.txt`, { method: 'POST' })).status,
    405,
  );
  assert.equal(
    (await fetch(`${origin}/`, { redirect: 'manual' })).headers.get('location'),
    '/coreai-design-system/',
  );
  assert.equal((await fetch(`${origin}/healthz`)).status, 200);
  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.equal(tracked.length, 5, 'health checks are not logged');
  assert.ok(tracked.every((item) => item.name === EVENT_NAME));
  const [first] = tracked;
  assert.deepEqual(first.properties, {
    application: 'docsite',
    environment: 'test',
    method: 'GET',
    path: '/llms.txt',
    fileType: 'txt',
    status: '200',
    userAgent: 'Claude-User/1.0',
    agentFamily: 'claude',
    aiAgent: 'true',
    referrer: 'https://github.com/org/repo/blob/main/README.md',
    referrerHost: 'github.com',
    src: 'readme',
    completed: 'true',
  });
  assert.equal(first.measurements.bytes, 33);
  assert.equal(typeof first.measurements.latencyMs, 'number');
  assert.equal(tracked[1].properties.src, 'skill');
  assert.ok(
    tracked.every((item) => !JSON.stringify(item).includes('127.0.0.1')),
    'client addresses are never logged',
  );
});

test('invalid source tags are not logged verbatim', async (t) => {
  const tracked = [];
  const proxy = createAgentProxy({
    upstreamOrigin: 'http://upstream.invalid',
    tracker: { track: (name, properties) => tracked.push(properties) },
    fetchImpl: async () => new Response('ok', { status: 200 }),
  });
  const origin = await listen(proxy);
  t.after(() => proxy.close());
  await (await fetch(`${origin}/coreai-design-system/index.md?src=${'x'.repeat(80)}`)).text();
  await (await fetch(`${origin}/coreai-design-system/index.md?src=a%20b`)).text();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(
    tracked.map((properties) => properties.src),
    ['invalid', 'invalid'],
  );
});

test('the proxy forwards resume validators, rejects bad redirects and logs abandoned reads', async (t) => {
  const seen = [];
  let cancelled = false;
  const tracked = [];
  const proxy = createAgentProxy({
    upstreamOrigin: 'http://upstream.invalid',
    tracker: {
      track: (name, properties, measurements) => tracked.push({ properties, measurements }),
    },
    fetchImpl: async (target, init) => {
      seen.push(init.headers);
      if (target.pathname.endsWith('/bad-redirect'))
        return new Response(null, { status: 301, headers: { Location: 'http://[bad' } });
      if (target.pathname.endsWith('/slow.md')) {
        const body = new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('first chunk'));
          },
          cancel() {
            cancelled = true;
          },
        });
        init.signal.addEventListener('abort', () => {
          cancelled = true;
        });
        return new Response(body, { status: 200 });
      }
      return new Response('ok', { status: 206 });
    },
  });
  const origin = await listen(proxy);
  t.after(() => proxy.close());

  await (
    await fetch(`${origin}/coreai-design-system/llms.txt`, {
      headers: { Range: 'bytes=10-', 'If-Range': '"v1"' },
    })
  ).text();
  assert.equal(seen[0]['if-range'], '"v1"');
  assert.equal(seen[0].range, 'bytes=10-');

  assert.equal((await fetch(`${origin}/coreai-design-system/bad-redirect`)).status, 502);

  const controller = new AbortController();
  const slow = await fetch(`${origin}/coreai-design-system/slow.md`, { signal: controller.signal });
  const reader = slow.body.getReader();
  await reader.read();
  controller.abort();
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(cancelled, true, 'the upstream transfer stops');
  const abandoned = tracked.find((item) => item.properties.path === '/slow.md');
  assert.equal(abandoned?.properties.completed, 'false');
  assert.ok(abandoned.measurements.bytes > 0);
});

test('a request target that URL cannot parse gets 400 and the proxy stays up', async (t) => {
  const proxy = createAgentProxy({ tracker: { track() {} } });
  const origin = await listen(proxy);
  t.after(() => proxy.close());
  const socket = net.connect(proxy.address().port, '127.0.0.1');
  socket.write('GET http://a:99999/x HTTP/1.1\r\nHost: a\r\nConnection: close\r\n\r\n');
  let reply = '';
  for await (const chunk of socket) reply += chunk;
  assert.match(reply, /^HTTP\/1\.1 400/);
  assert.equal((await fetch(`${origin}/healthz`)).status, 200);
});
