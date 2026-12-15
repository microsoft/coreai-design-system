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
const MAX_BODY = 1024 * 1024;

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
export async function startDashboardServer({ service, requestAi, startMigration }) {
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
      if (req.method === 'GET' && url.pathname === '/api/captures/image') {
        const image = await service.captureImage(
          String(url.searchParams.get('component') ?? ''),
          String(url.searchParams.get('file') ?? ''),
        );
        res.writeHead(200, {
          'Content-Type': image.type,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(image.body);
        return;
      }
      if (req.method === 'GET' && url.pathname === '/api/patterns/evidence/image') {
        const image = await service.patternEvidenceImage(
          String(url.searchParams.get('pattern') ?? ''),
          String(url.searchParams.get('file') ?? ''),
        );
        res.writeHead(200, {
          'Content-Type': image.type,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(image.body);
        return;
      }
      if (req.method === 'GET' && url.pathname === '/api/components/evidence/image') {
        const image = await service.componentEvidenceImage(
          String(url.searchParams.get('component') ?? ''),
          String(url.searchParams.get('file') ?? ''),
        );
        res.writeHead(200, {
          'Content-Type': image.type,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(image.body);
        return;
      }
      if (req.method !== 'POST') {
        send(res, 405, { error: 'Method not allowed.' });
        return;
      }
      const body = await readJson(req);
      if (url.pathname === '/api/refresh') {
        broadcast({ type: 'refreshing' });
        const report = await service.refresh();
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/manifest') {
        send(res, 200, await service.createManifest());
      } else if (url.pathname === '/api/work/decide') {
        const report = await service.decideWork(body);
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/suggestions/decide') {
        send(res, 200, await service.decide(String(body.id), String(body.action)));
      } else if (url.pathname === '/api/ai') {
        const context = await service.aiContext(String(body.kind));
        if (!context.candidates.length) {
          send(res, 200, { started: false, message: 'There is nothing new to analyze.' });
          return;
        }
        await requestAi(String(body.kind), context.candidates.length);
        send(res, 200, {
          started: true,
          message:
            body.kind === 'complexity'
              ? `Asked Copilot to assess ${context.candidates.length} work items. Evidence-backed assessments appear here; they do not complete work.`
              : `Asked Copilot to analyze ${context.candidates.length} items. Suggestions appear here for approval.`,
        });
      } else if (url.pathname === '/api/migrations/start') {
        const name = String(body.component);
        const prompt = await service.requestMigration(name);
        try {
          await startMigration(prompt);
        } catch (error) {
          await service.cancelMigration(name);
          throw new Error(`Could not hand the migration to Copilot: ${error.message}`, {
            cause: error,
          });
        }
        broadcast({ type: 'changed' });
        send(res, 200, {
          report: await service.report(),
          message: `Asked Copilot to start a worktree session for ${name}. It appears in your sessions list.`,
        });
      } else if (url.pathname === '/api/migrations/cancel') {
        const report = await service.cancelMigration(String(body.component));
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/components/evidence/start') {
        const name = String(body.component ?? '');
        const prompt = await service.requestComponentEvidence({
          component: name,
          auth: typeof body.auth === 'string' ? body.auth : undefined,
        });
        try {
          await startMigration(prompt);
        } catch (error) {
          await service.cancelComponentEvidence(name);
          throw new Error(`Could not hand the screenshots to Copilot: ${error.message}`, {
            cause: error,
          });
        }
        broadcast({ type: 'changed' });
        send(res, 200, {
          report: await service.report(),
          message: `Asked Copilot to capture the current ${name} UI. Screenshots appear in its component details when ready.`,
        });
      } else if (url.pathname === '/api/components/evidence/cancel') {
        const report = await service.cancelComponentEvidence(String(body.component ?? ''));
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/patterns/align') {
        const name = String(body.pattern);
        const prompt = await service.requestPatternAlignment(name);
        try {
          await startMigration(prompt);
        } catch (error) {
          await service.cancelPatternAlignment(name);
          throw new Error(`Could not hand the alignment to Copilot: ${error.message}`, {
            cause: error,
          });
        }
        broadcast({ type: 'changed' });
        send(res, 200, {
          report: await service.report(),
          message: `Asked Copilot to start a worktree session to align ${name}. It appears in your sessions list.`,
        });
      } else if (url.pathname === '/api/patterns/cancel') {
        const report = await service.cancelPatternAlignment(String(body.pattern));
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/patterns/audit') {
        const name = String(body.pattern ?? '');
        const request = await service.requestPatternAudit(name);
        try {
          await requestAi('pattern-audit', request.candidateFiles, { pattern: name });
        } catch (error) {
          await service.cancelPatternAudit(name);
          throw new Error(`Could not hand the audit to Copilot: ${error.message}`, {
            cause: error,
          });
        }
        broadcast({ type: 'changed' });
        send(res, 200, {
          report: await service.report(),
          message: `Asked Copilot to audit ${name}. Results appear here for human review.`,
        });
      } else if (url.pathname === '/api/patterns/audit/cancel') {
        const report = await service.cancelPatternAudit(String(body.pattern ?? ''));
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/patterns/review') {
        const report = await service.reviewPattern({
          pattern: String(body.pattern ?? ''),
          path: String(body.path ?? ''),
          name: String(body.name ?? ''),
          decision: String(body.decision ?? ''),
          note: typeof body.note === 'string' ? body.note : undefined,
        });
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/patterns/evidence/start') {
        const name = String(body.pattern ?? '');
        const prompt = await service.requestPatternEvidence({
          pattern: name,
          auth: typeof body.auth === 'string' ? body.auth : undefined,
        });
        try {
          await startMigration(prompt);
        } catch (error) {
          await service.cancelPatternEvidence(name);
          throw new Error(`Could not hand the screenshots to Copilot: ${error.message}`, {
            cause: error,
          });
        }
        broadcast({ type: 'changed' });
        send(res, 200, {
          report: await service.report(),
          message: `Asked Copilot to start a worktree session that screenshots ${name} findings next to the published template. They appear here when it finishes.`,
        });
      } else if (url.pathname === '/api/patterns/evidence/cancel') {
        const report = await service.cancelPatternEvidence(String(body.pattern ?? ''));
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/captures/start') {
        const name = String(body.component ?? '');
        const prompt = await service.requestCapture({
          component: name,
          auth: typeof body.auth === 'string' ? body.auth : undefined,
        });
        try {
          await startMigration(prompt);
        } catch (error) {
          await service.cancelCapture(name);
          throw new Error(`Could not hand the capture to Copilot: ${error.message}`, {
            cause: error,
          });
        }
        broadcast({ type: 'changed' });
        send(res, 200, {
          report: await service.report(),
          message: `Asked Copilot to start a worktree session that captures ${name} before and after. The screenshots appear here when it finishes.`,
        });
      } else if (url.pathname === '/api/captures/cancel') {
        const report = await service.cancelCapture(String(body.component ?? ''));
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/components/verify') {
        const report = await service.verifyComponent({
          component: String(body.component ?? ''),
          decision: String(body.decision ?? ''),
          note: typeof body.note === 'string' ? body.note : undefined,
          expectedCommit: typeof body.expectedCommit === 'string' ? body.expectedCommit : undefined,
        });
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else if (url.pathname === '/api/upgrades/start') {
        const prompt = await service.requestUpgrade(body.targetVersion);
        // A failed send can have unknown delivery. Retain the request to prevent
        // an automatic duplicate; a person can inspect their sessions and clear it.
        try {
          await startMigration(prompt);
        } catch (error) {
          throw new Error(
            `Upgrade handoff could not be confirmed. Check your sessions before clearing the request: ${error.message}`,
            { cause: error },
          );
        } finally {
          broadcast({ type: 'changed' });
        }
        send(res, 200, {
          report: await service.report(),
          message:
            'Asked Copilot to start an upgrade worktree session. The issue and draft PR are created there; their creation is not yet confirmed.',
        });
      } else if (url.pathname === '/api/upgrades/clear') {
        const report = await service.clearUpgrade();
        broadcast({ type: 'changed' });
        send(res, 200, report);
      } else {
        send(res, 404, { error: 'Not found.' });
      }
    } catch (error) {
      if (!res.headersSent) {
        send(res, error.code === 'COMMIT_CHANGED' ? 409 : 400, {
          error: error.message,
          code: error.code,
        });
      }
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
