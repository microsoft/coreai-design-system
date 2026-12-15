// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { CanvasError, createCanvas, joinSession } from '@microsoft/copilot-sdk/extension';
import path from 'node:path';
import { findRepoRoot } from './lib/git.mjs';
import { componentDetails } from './lib/report.mjs';
import { startDashboardServer } from './lib/server.mjs';
import { createMigrationService } from './lib/service.mjs';

const CANVAS_ID = 'coreai-migration';
const panels = new Map();
const services = new Map();

function serviceFor(root) {
  if (!services.has(root)) services.set(root, createMigrationService(root));
  return services.get(root);
}

function notifyRepository(root) {
  for (const panel of panels.values()) if (panel.root === root) panel.server.notifyChanged();
}

async function resolveRoot(input, workingDirectory) {
  const requested = input?.repoPath ?? workingDirectory;
  if (!requested) throw new CanvasError('repo_required', 'Pass repoPath to choose a repository.');
  try {
    return path.resolve(await findRepoRoot(requested));
  } catch {
    throw new CanvasError('not_a_repository', `${requested} is not inside a Git repository.`);
  }
}

function panelFor(instanceId) {
  const panel = panels.get(instanceId);
  if (!panel) throw new CanvasError('not_open', 'Open the CoreAI migration canvas first.');
  return panel;
}

function dashboardUrl(server, input) {
  const url = new URL(server.url);
  if (typeof input?.component === 'string' && input.component.trim()) {
    url.searchParams.set('component', input.component.trim());
  }
  return url.toString();
}

function summary(report) {
  const brief = ({ name, count, files, prs }) => ({ name, count, files, openPrs: prs.length });
  return {
    portal: report.manifest.portal,
    totals: report.totals,
    freshness: report.freshness,
    fluent: report.fluent.map(brief),
    overrides: report.overrides.map(brief),
    ignored: report.ignored.map(({ name, type, ignored }) => ({
      name,
      type,
      reason: ignored.reason,
    })),
    warnings: report.warnings,
  };
}

await joinSession({
  canvases: {
    definitions: [
      createCanvas({
        id: CANVAS_ID,
        displayName: 'CoreAI migration',
        description:
          'Shows which components in a portal repository still use Fluent UI instead of CoreAI, and where CoreAI styles are overridden.',
        inputSchema: {
          type: 'object',
          properties: {
            repoPath: {
              type: 'string',
              description: 'Repository to report on. Defaults to the session working directory.',
            },
            component: {
              type: 'string',
              description: 'Optional component to expand and focus.',
            },
          },
          additionalProperties: false,
        },
        actions: [
          {
            name: 'refresh',
            description:
              'Rescan the target branch commit and recheck pull requests, then return the summary. Uses no AI.',
            handler: async ({ instanceId }) => {
              const panel = panelFor(instanceId);
              const report = await serviceFor(panel.root).refresh();
              notifyRepository(panel.root);
              return summary(report);
            },
          },
          {
            name: 'get_summary',
            description:
              'Return components still using Fluent, components with style overrides, ignored items, and scan freshness.',
            handler: async ({ instanceId }) =>
              summary(await serviceFor(panelFor(instanceId).root).report()),
          },
          {
            name: 'get_component',
            description:
              'Return one component’s Fluent imports and style overrides with file and line locations and open PRs.',
            inputSchema: {
              type: 'object',
              properties: { component: { type: 'string' } },
              required: ['component'],
              additionalProperties: false,
            },
            handler: async ({ instanceId, input }) =>
              componentDetails(
                await serviceFor(panelFor(instanceId).root).report(),
                input.component,
              ),
          },
          {
            name: 'status_report',
            description: 'Return a Markdown status report suitable for sharing.',
            handler: async ({ instanceId }) => serviceFor(panelFor(instanceId).root).statusReport(),
          },
        ],
        open: async ({ instanceId, input, workingDirectory, session }) => {
          const root = await resolveRoot(input, workingDirectory);
          const title = `CoreAI migration: ${path.basename(root)}`;
          const existing = panels.get(instanceId);
          if (existing?.root === root) return { title, url: dashboardUrl(existing.server, input) };
          if (existing) await existing.server.close();
          const server = await startDashboardServer({
            service: serviceFor(root),
            askCopilot: (prompt) => session.send({ prompt }),
          });
          panels.set(instanceId, { root, server });
          return { title, url: dashboardUrl(server, input) };
        },
        onClose: async ({ instanceId }) => {
          const panel = panels.get(instanceId);
          if (!panel) return;
          panels.delete(instanceId);
          await panel.server.close();
        },
      }),
    ],
  },
});
