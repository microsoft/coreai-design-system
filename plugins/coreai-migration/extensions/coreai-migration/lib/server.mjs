// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const UI_DIR = fileURLToPath(new URL('../ui/', import.meta.url));
const ASSETS = {
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
};
const MAX_BODY = 64 * 1024;

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new Error('Request body is too large.');
    chunks.push(chunk);
  }
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
}

/**
 * Loopback-only server for one canvas panel. A per-panel token and Host check
 * stop other local pages from driving the API.
 */
export async function startDashboardServer({ service, askCopilot }) {
  const token = randomBytes(24).toString('hex');
  const clients = new Set();
  let port = 0;

  const broadcast = (event) => {
    for (const res of clients) res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (req.headers.host !== `127.0.0.1:${port}`) {
      send(res, 403, { error: 'Forbidden host.' });
      return;
    }
    try {
      if (req.method === 'GET' && url.pathname === '/') {
        const html = await readFile(path.join(UI_DIR, 'index.html'), 'utf8');
        send(res, 200, html.replace('__TOKEN__', token), 'text/html; charset=utf-8');
        return;
      }
      if (req.method === 'GET' && ASSETS[url.pathname]) {
        const [file, type] = ASSETS[url.pathname];
        send(res, 200, await readFile(path.join(UI_DIR, file), 'utf8'), type);
        return;
      }
      if (!url.pathname.startsWith('/api/')) {
        send(res, 404, { error: 'Not found.' });
        return;
      }
      const supplied = req.headers['x-dashboard-token'] ?? url.searchParams.get('token');
      if (supplied !== token) {
        send(res, 403, { error: 'Missing or invalid dashboard token.' });
        return;
      }
      if (req.method === 'GET' && url.pathname === '/api/events') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-store',
          Connection: 'keep-alive',
        });
        res.write(': connected\n\n');
        clients.add(res);
        req.on('close', () => clients.delete(res));
        return;
      }
      if (req.method === 'GET' && url.pathname === '/api/state') {
        send(res, 200, await service.report());
        return;
      }
      if (req.method === 'GET' && url.pathname === '/api/report.md') {
        send(res, 200, await service.statusReport(), 'text/markdown; charset=utf-8');
        return;
      }
      if (req.method !== 'POST') {
        send(res, 405, { error: 'Method not allowed.' });
        return;
      }
      const body = await readJson(req);
      const target = { component: String(body.component ?? ''), type: String(body.type ?? '') };
      if (url.pathname === '/api/refresh') {
        broadcast({ type: 'refreshing' });
        const report = await service.refresh();
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/ignore') {
        const report = await service.ignore({ ...target, reason: body.reason });
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/restore') {
        const report = await service.restore(target);
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/audit') {
        await service.audit(target, askCopilot);
        send(res, 200, {
          message: `Asked Copilot to audit ${target.component}. Look for the report in the audit session's chat.`,
        });
      } else {
        send(res, 404, { error: 'Not found.' });
      }
    } catch (error) {
      if (!res.headersSent) send(res, 400, { error: error.message });
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
  return {
    url: `http://127.0.0.1:${port}/`,
    notifyChanged: () => broadcast({ type: 'changed' }),
    close: () =>
      new Promise((resolve) => {
        for (const res of clients) res.end();
        server.close(() => resolve());
      }),
  };
}
