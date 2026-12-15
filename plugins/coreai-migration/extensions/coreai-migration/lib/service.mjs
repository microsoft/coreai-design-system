// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectDefaultBranch, gitUserName, isPathModified, originRepository } from './git.mjs';
import {
  MANIFEST_PATH,
  MAX_WORK_PASS_NOTE,
  PATTERN_DECISIONS,
  PREVIEW_AUTH,
  readManifest,
  starterManifest,
  writeManifest,
} from './manifest.mjs';
import { coordinatorPrompt, migrationBrief } from './migrations.mjs';
import {
  captureBrief,
  captureDirectory,
  captureState,
  clearCaptures,
  componentEvidenceBrief,
  componentEvidenceDirectory,
  imageType,
  patternEvidenceAvailability,
  patternEvidenceBrief,
  patternEvidenceDirectory,
  readComponentEvidenceResult,
  readCaptureResult,
  readPatternEvidenceResult,
} from './captures.mjs';
import { fetchPullRequests } from './prs.mjs';
import { buildReport, snapshotFromReport, statusReportMarkdown } from './report.mjs';
import {
  fetchPatternCatalog,
  patternAuditContext,
  patternBrief,
  preparePatternAudit,
} from './patterns.mjs';
import { scanCommit } from './scan.mjs';
import { createStore } from './store.mjs';
import { aiContext, applyApproval, prepareSuggestions } from './suggestions.mjs';
import { fetchLatestVersion, upgradeBrief } from './upgrades.mjs';
import { prepareWorkAssessments, workAssessmentContext } from './work-assessments.mjs';

export const VERSION_URL = 'https://microsoft.github.io/coreai-design-system/version.json';
const HISTORY_LIMIT = 100;

export async function fetchDocumentedVersion(fetchImpl = globalThis.fetch) {
  const checkedAt = new Date().toISOString();
  try {
    const response = await fetchImpl(VERSION_URL, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body = await response.json();
    if (typeof body.packageVersion !== 'string') throw new Error('packageVersion is missing.');
    return { version: body.packageVersion, checkedAt };
  } catch (error) {
    return { checkedAt, error: `Could not read ${VERSION_URL}: ${error.message}` };
  }
}

export function createMigrationService(
  root,
  {
    store = createStore(root),
    runGh,
    fetchDocumented = fetchDocumentedVersion,
    fetchLatest = fetchLatestVersion,
    fetchPatterns = fetchPatternCatalog,
    skillsDir = fileURLToPath(new URL('../../../skills', import.meta.url)),
  } = {},
) {
  const portal = path.basename(root);
  let refreshing = null;
  const starting = new Set();
  let startingUpgrade = false;
  let savingWorkPass = false;

  async function loadManifest() {
    const defaultBranch = await detectDefaultBranch(root);
    const info = await readManifest(root, { defaultBranch, portal });
    return {
      ...info,
      path: MANIFEST_PATH,
      modified: info.exists ? await isPathModified(root, MANIFEST_PATH) : false,
    };
  }

  async function report() {
    const result = await buildCurrentReport();
    const requests = await store.read('capture-requests.json', {});
    const captures = {};
    const componentEvidenceRequests = await store.read('component-evidence-requests.json', {});
    const componentEvidence = {};
    const assessments = await store.read('work-assessments.json', []);
    for (const component of result.components) {
      const savedAssessment = assessments.find((item) => item.component === component.name);
      component.workAssessment =
        savedAssessment?.commit === result.freshness.code.commit ? savedAssessment : undefined;
      const queueItem = result.queue.find((item) => item.name === component.name);
      if (queueItem) queueItem.workAssessment = component.workAssessment;
      const evidenceRequest = componentEvidenceRequests[component.name];
      const evidenceState = captureState(
        evidenceRequest,
        await readComponentEvidenceResult(
          componentEvidenceDirectory(store.directory, component.name),
        ),
      );
      if (evidenceState) {
        componentEvidence[component.name] = {
          ...evidenceState,
          stale: Boolean(
            evidenceState.result?.commit &&
            evidenceState.result.commit !== result.freshness.code.commit,
          ),
        };
      }
      const request = requests[component.name];
      if (!request && !component.awaitingVerification && !component.verified) continue;
      const state = captureState(
        request,
        await readCaptureResult(captureDirectory(store.directory, component.name)),
      );
      if (state) captures[component.name] = state;
    }
    const evidenceRequests = await store.read('pattern-evidence-requests.json', {});
    for (const pattern of result.patterns.items) {
      const state = captureState(
        evidenceRequests[pattern.name],
        await readPatternEvidenceResult(patternEvidenceDirectory(store.directory, pattern.name)),
      );
      pattern.evidence = {
        ...state,
        stale: Boolean(
          state?.result?.commit && state.result.commit !== result.freshness.code.commit,
        ),
        ...patternEvidenceAvailability(pattern, {
          codeStale: result.freshness.code.stale,
          pending: state?.pending,
        }),
      };
    }
    return { ...result, captures, componentEvidence };
  }

  /**
   * Returns the portal's saved sign-in choice for screenshot sessions, saving
   * the first choice to the manifest so it's only asked once.
   */
  async function previewAuth(manifest, auth) {
    if (manifest.preview.auth) return manifest.preview;
    if (!PREVIEW_AUTH.has(auth)) {
      throw new Error('Choose how the portal gets past sign-in: "fixtures" or "signed-in".');
    }
    const info = await loadManifest();
    if (info.invalid) throw new Error(info.errors.join(' '));
    const raw = info.exists
      ? structuredClone(info.raw)
      : starterManifest({ portal, targetBranch: info.manifest.targetBranch });
    raw.preview = { ...(raw.preview ?? {}), auth };
    await writeManifest(root, raw);
    return { ...manifest.preview, auth };
  }

  async function buildCurrentReport() {
    const manifestInfo = await loadManifest();
    const [
      scan,
      scanStatus,
      prs,
      suggestions,
      history,
      documented,
      migrationRequests,
      latest,
      upgradeRequest,
      patternCatalog,
      patternRequests,
      patternAudits,
    ] = await Promise.all([
      store.read('scan-latest.json'),
      store.read('scan-status.json', {}),
      store.read('prs-latest.json'),
      store.read('suggestions.json', []),
      store.read('history.json', []),
      store.read('documented-version.json'),
      store.read('migration-requests.json', {}),
      store.read('latest-version.json'),
      store.read('upgrade-request.json'),
      store.read('pattern-catalog.json'),
      store.read('pattern-requests.json', {}),
      store.read('pattern-audits.json', {}),
    ]);
    return buildReport({
      repo: { root, name: portal },
      manifest: manifestInfo.manifest,
      manifestInfo,
      scan: scan
        ? { ...scan, warnings: scanStatus.warnings ?? [], checkedAt: scanStatus.checkedAt }
        : undefined,
      scanError: scanStatus.error,
      prs,
      suggestions,
      history,
      documented,
      migrationRequests,
      latest,
      upgradeRequest,
      patternCatalog,
      patternRequests,
      patternAudits,
    });
  }

  async function runRefresh({ fetch = true } = {}) {
    const { manifest, errors, invalid } = await loadManifest();
    if (invalid) throw new Error(errors.join(' '));

    let scan;
    try {
      ({ scan } = await scanCommit({ root, manifest, store, fetch }));
      await store.write('scan-status.json', {
        warnings: scan.warnings ?? [],
        checkedAt: new Date().toISOString(),
      });
    } catch (error) {
      const previous = await store.read('scan-status.json', {});
      await store.write('scan-status.json', {
        error: error.message,
        checkedAt: previous.checkedAt,
        attemptedAt: new Date().toISOString(),
      });
    }

    const linked = Object.values(manifest.components).flatMap((component) => component.prs);
    const prs = await fetchPullRequests({ root, label: manifest.prLabel, linked, run: runGh });
    if (prs.available) {
      await store.write('prs-latest.json', prs);
    } else {
      const previous = await store.read('prs-latest.json');
      await store.write(
        'prs-latest.json',
        previous?.available
          ? { ...previous, stale: true, error: prs.error, lastAttemptAt: prs.checkedAt }
          : prs,
      );
    }

    const [documented, latest, catalog] = await Promise.all([
      fetchDocumented(),
      fetchLatest({ root }),
      fetchPatterns(),
    ]);
    const previousCatalog = await store.read('pattern-catalog.json');
    await Promise.all([
      store.write('documented-version.json', documented),
      store.write('latest-version.json', latest),
      // Keep the last good catalog when a check fails, and record the failure.
      store.write(
        'pattern-catalog.json',
        catalog.patterns
          ? catalog
          : previousCatalog?.patterns
            ? { ...previousCatalog, error: catalog.error, lastAttemptAt: catalog.checkedAt }
            : catalog,
      ),
    ]);

    const result = await report();
    if (scan) {
      const history = await store.read('history.json', []);
      if (history.at(-1)?.commit !== scan.commit) {
        history.push(snapshotFromReport(result));
        await store.write('history.json', history.slice(-HISTORY_LIMIT));
        return report();
      }
    }
    return result;
  }

  return {
    root,
    report,
    refresh(options) {
      refreshing ??= runRefresh(options).finally(() => {
        refreshing = null;
      });
      return refreshing;
    },
    async createManifest() {
      const info = await loadManifest();
      if (info.exists) throw new Error(`${MANIFEST_PATH} already exists.`);
      await writeManifest(
        root,
        starterManifest({ portal, targetBranch: await detectDefaultBranch(root) }),
      );
      return report();
    },
    async aiContext(kind) {
      const { manifest } = await loadManifest();
      const scan = await store.read('scan-latest.json');
      if (kind === 'complexity') {
        return workAssessmentContext(await report(), scan);
      }
      return aiContext(kind, {
        scan,
        manifest,
        suggestions: await store.read('suggestions.json', []),
      });
    },
    async saveWorkAssessments(input) {
      const scan = await store.read('scan-latest.json');
      const current = await report();
      if (current.freshness.code.stale) {
        throw new Error('The code scan is out of date. Refresh before saving work assessments.');
      }
      const result = prepareWorkAssessments(input, {
        scan,
        report: current,
        existing: await store.read('work-assessments.json', []),
      });
      await store.write('work-assessments.json', result.assessments);
      return { saved: result.saved.length, rejected: result.rejected };
    },
    async saveSuggestions(input) {
      const result = prepareSuggestions(input, {
        scan: await store.read('scan-latest.json'),
        existing: await store.read('suggestions.json', []),
      });
      await store.write('suggestions.json', result.suggestions);
      return { saved: result.saved, rejected: result.rejected };
    },
    async decide(id, action) {
      const suggestions = await store.read('suggestions.json', []);
      const suggestion = suggestions.find((item) => item.id === id);
      if (!suggestion) throw new Error('Suggestion not found.');
      if (suggestion.status !== 'pending')
        throw new Error(`Suggestion is already ${suggestion.status}.`);
      const decidedBy = await gitUserName(root);
      if (action === 'approve') {
        const info = await loadManifest();
        if (info.invalid) throw new Error(info.errors.join(' '));
        const raw = info.exists
          ? info.raw
          : starterManifest({ portal, targetBranch: info.manifest.targetBranch });
        await writeManifest(root, applyApproval(raw, suggestion, { approvedBy: decidedBy }));
        suggestion.status = 'approved';
      } else if (action === 'reject') {
        suggestion.status = 'rejected';
      } else {
        throw new Error('Action must be "approve" or "reject".');
      }
      suggestion.decidedBy = decidedBy;
      suggestion.decidedAt = new Date().toISOString();
      await store.write('suggestions.json', suggestions);
      return report();
    },
    async statusReport() {
      return statusReportMarkdown(await report());
    },
    async requestUpgrade(targetVersion) {
      if (startingUpgrade) throw new Error('A CoreAI upgrade is already starting.');
      startingUpgrade = true;
      try {
        await store.write('latest-version.json', await fetchLatest({ root }));
        const current = await report();
        if (typeof targetVersion !== 'string' || targetVersion !== current.upgrade.targetVersion) {
          throw new Error(
            'The latest CoreAI version changed or is unavailable. Refresh and review the upgrade again.',
          );
        }
        if (!current.upgrade.canStart) throw new Error(current.upgrade.reasons.join(' '));
        const prompt = coordinatorPrompt({
          repoRoot: root,
          repository: await originRepository(root),
          targetBranch: current.manifest.targetBranch,
          upgradeVersion: targetVersion,
          brief: upgradeBrief({
            report: current,
            targetVersion,
            skillsDir: skillsDir.replaceAll('\\', '/'),
          }),
        });
        await store.write('upgrade-request.json', {
          targetVersion,
          requestedAt: new Date().toISOString(),
          commit: current.freshness.code.commit,
        });
        return prompt;
      } finally {
        startingUpgrade = false;
      }
    },
    async clearUpgrade() {
      await store.write('upgrade-request.json', null);
      return report();
    },
    /**
     * Records a migration request and returns the hand-off prompt. The caller
     * must call cancelMigration if delivering the prompt fails.
     */
    async requestMigration(name) {
      if (starting.has(name)) throw new Error(`A migration for ${name} is already starting.`);
      starting.add(name);
      try {
        const current = await report();
        const component = current.components.find((item) => item.name === name);
        if (!component) throw new Error(`${name} is not in the dashboard.`);
        if (!component.migration.canStart) {
          throw new Error(`Can't start ${name}: ${component.migration.reasons.join(' ')}`);
        }
        const request = {
          requestedAt: new Date().toISOString(),
          requestedBy: await gitUserName(root),
          commit: current.freshness.code.commit,
          knownPrs: component.prs.map((pr) => pr.number),
        };
        const brief = migrationBrief({
          component,
          manifest: current.manifest,
          code: current.freshness.code,
          request,
          skillsDir: skillsDir.replaceAll('\\', '/'),
        });
        const requests = await store.read('migration-requests.json', {});
        await store.write('migration-requests.json', { ...requests, [name]: request });
        return coordinatorPrompt({
          component,
          repoRoot: root,
          repository: await originRepository(root),
          targetBranch: current.manifest.targetBranch,
          brief,
        });
      } finally {
        starting.delete(name);
      }
    },
    async cancelMigration(name) {
      const requests = await store.read('migration-requests.json', {});
      delete requests[name];
      await store.write('migration-requests.json', requests);
      return report();
    },
    /**
     * Records a pattern alignment request and returns the hand-off prompt. The
     * caller must call cancelPatternAlignment if delivering the prompt fails.
     */
    async requestPatternAlignment(name) {
      const startKey = `pattern:${name}`;
      if (starting.has(startKey)) throw new Error(`An alignment for ${name} is already starting.`);
      starting.add(startKey);
      try {
        const current = await report();
        const pattern = current.patterns.items.find((item) => item.name === name);
        if (!pattern) throw new Error(`${name} is not a documented pattern.`);
        if (!pattern.alignment.canStart) {
          throw new Error(`Can't align ${name}: ${pattern.alignment.reasons.join(' ')}`);
        }
        const request = {
          requestedAt: new Date().toISOString(),
          requestedBy: await gitUserName(root),
          commit: current.freshness.code.commit,
        };
        const brief = patternBrief({
          pattern,
          manifest: current.manifest,
          code: current.freshness.code,
          request,
          skillsDir: skillsDir.replaceAll('\\', '/'),
        });
        const requests = await store.read('pattern-requests.json', {});
        await store.write('pattern-requests.json', { ...requests, [name]: request });
        return coordinatorPrompt({
          pattern: name,
          repoRoot: root,
          repository: await originRepository(root),
          targetBranch: current.manifest.targetBranch,
          brief,
        });
      } finally {
        starting.delete(startKey);
      }
    },
    async cancelPatternAlignment(name) {
      const requests = await store.read('pattern-requests.json', {});
      delete requests[name];
      await store.write('pattern-requests.json', requests);
      return report();
    },
    async requestPatternAudit(name) {
      const startKey = `pattern-audit:${name}`;
      if (starting.has(startKey)) throw new Error(`An audit for ${name} is already starting.`);
      starting.add(startKey);
      try {
        const current = await report();
        const pattern = current.patterns.items.find((item) => item.name === name);
        if (!pattern) throw new Error(`${name} is not a documented pattern.`);
        if (current.freshness.code.stale) {
          throw new Error('The code scan is out of date. Refresh before auditing.');
        }
        const audits = await store.read('pattern-audits.json', {});
        if (
          audits[name]?.status === 'pending' &&
          audits[name].commit === current.freshness.code.commit
        ) {
          throw new Error(`An audit for ${name} is already in progress.`);
        }
        const request = {
          status: 'pending',
          pattern: name,
          requestedAt: new Date().toISOString(),
          requestedBy: await gitUserName(root),
          commit: current.freshness.code.commit,
        };
        await store.write('pattern-audits.json', { ...audits, [name]: request });
        return {
          pattern,
          commit: request.commit,
          candidateFiles: (await store.read('scan-latest.json'))?.files.length ?? 0,
          report: await report(),
        };
      } finally {
        starting.delete(startKey);
      }
    },
    async cancelPatternAudit(name) {
      const audits = await store.read('pattern-audits.json', {});
      if (audits[name]?.status === 'pending') delete audits[name];
      await store.write('pattern-audits.json', audits);
      return report();
    },
    async getPatternAuditContext(name) {
      return patternAuditContext(await report(), name, await store.read('scan-latest.json'));
    },
    async savePatternAudit(input) {
      const audits = await store.read('pattern-audits.json', {});
      const result = preparePatternAudit(input, {
        scan: await store.read('scan-latest.json'),
        request: audits[input?.pattern],
      });
      await store.write('pattern-audits.json', { ...audits, [result.pattern]: result });
      return { report: await report(), saved: result.items.length };
    },
    /**
     * Records a request for screenshots of a pattern's audit findings and
     * returns the hand-off prompt. The caller must call cancelPatternEvidence
     * if delivering the prompt fails.
     */
    async requestPatternEvidence({ pattern: name, auth } = {}) {
      if (typeof name !== 'string' || !name) throw new Error('Provide the pattern name.');
      const startKey = `pattern-evidence:${name}`;
      if (starting.has(startKey)) throw new Error(`Screenshots of ${name} are already starting.`);
      starting.add(startKey);
      try {
        const current = await report();
        const pattern = current.patterns.items.find((item) => item.name === name);
        if (!pattern) throw new Error(`${name} is not a documented pattern.`);
        if (!pattern.evidence.canStart) {
          throw new Error(`Can't capture ${name}: ${pattern.evidence.reasons.join(' ')}`);
        }
        current.manifest.preview = await previewAuth(current.manifest, auth);
        const outputDir = patternEvidenceDirectory(store.directory, name);
        await clearCaptures(outputDir);
        const request = {
          requestedAt: new Date().toISOString(),
          requestedBy: await gitUserName(root),
          commit: current.freshness.code.commit,
        };
        const brief = patternEvidenceBrief({
          pattern,
          manifest: current.manifest,
          code: current.freshness.code,
          request,
          outputDir,
        });
        const requests = await store.read('pattern-evidence-requests.json', {});
        await store.write('pattern-evidence-requests.json', { ...requests, [name]: request });
        return coordinatorPrompt({
          patternEvidence: name,
          repoRoot: root,
          repository: await originRepository(root),
          targetBranch: current.manifest.targetBranch,
          brief,
        });
      } finally {
        starting.delete(startKey);
      }
    },
    async cancelPatternEvidence(name) {
      const requests = await store.read('pattern-evidence-requests.json', {});
      delete requests[name];
      await store.write('pattern-evidence-requests.json', requests);
      return report();
    },
    /** Reads one screenshot an evidence session saved, only from that pattern's folder. */
    async patternEvidenceImage(name, file) {
      const type = imageType(String(file));
      if (!type || path.basename(String(file)) !== file) throw new Error('Unknown screenshot.');
      const pattern = (await report()).patterns.items.find((item) => item.name === name);
      const shots = pattern?.evidence.result?.shots ?? [];
      if (!shots.some((shot) => shot.portal === file || shot.template === file)) {
        throw new Error('Unknown screenshot.');
      }
      return {
        type,
        body: await readFile(path.join(patternEvidenceDirectory(store.directory, name), file)),
      };
    },
    /**
     * Captures the current UI for an unfinished component when its details are
     * opened. It never attaches images or marks the work complete.
     */
    async requestComponentEvidence({ component: name, auth } = {}) {
      if (typeof name !== 'string' || !name) throw new Error('Provide the component name.');
      const startKey = `component-evidence:${name}`;
      if (starting.has(startKey)) throw new Error(`Screenshots of ${name} are already starting.`);
      starting.add(startKey);
      try {
        const current = await report();
        const component = current.components.find((item) => item.name === name);
        if (!component)
          throw new Error(`${name} isn't in the scanned inventory. Refresh and try again.`);
        if (current.freshness.code.stale) {
          throw new Error('The code scan is out of date. Refresh before capturing screenshots.');
        }
        if (
          !component.isComponent ||
          component.done ||
          (!component.legacyInstances && !component.flags.length && !component.blocked)
        ) {
          throw new Error(`${name} has no unfinished component work to illustrate.`);
        }
        if (current.componentEvidence[name]?.pending) {
          throw new Error(`Screenshots of ${name} are already being captured.`);
        }
        current.manifest.preview = await previewAuth(current.manifest, auth);
        const outputDir = componentEvidenceDirectory(store.directory, name);
        await clearCaptures(outputDir);
        const request = {
          requestedAt: new Date().toISOString(),
          requestedBy: await gitUserName(root),
          commit: current.freshness.code.commit,
        };
        const brief = componentEvidenceBrief({
          component,
          manifest: current.manifest,
          code: current.freshness.code,
          request,
          outputDir,
        });
        const requests = await store.read('component-evidence-requests.json', {});
        await store.write('component-evidence-requests.json', { ...requests, [name]: request });
        return coordinatorPrompt({
          componentEvidence: name,
          component,
          repoRoot: root,
          repository: await originRepository(root),
          targetBranch: current.manifest.targetBranch,
          brief,
        });
      } finally {
        starting.delete(startKey);
      }
    },
    async cancelComponentEvidence(name) {
      const requests = await store.read('component-evidence-requests.json', {});
      delete requests[name];
      await store.write('component-evidence-requests.json', requests);
      return report();
    },
    async componentEvidenceImage(name, file) {
      const type = imageType(String(file));
      if (!type || path.basename(String(file)) !== file) throw new Error('Unknown screenshot.');
      const shots = (await report()).componentEvidence[name]?.result?.shots ?? [];
      if (!shots.some((shot) => shot.image === file)) throw new Error('Unknown screenshot.');
      return {
        type,
        body: await readFile(path.join(componentEvidenceDirectory(store.directory, name), file)),
      };
    },
    /**
     * Records a request for before-and-after screenshots and returns the
     * hand-off prompt. The first request for a portal saves how its preview
     * gets past sign-in to the manifest. The caller must call cancelCapture if
     * delivering the prompt fails.
     */
    async requestCapture({ component: name, auth } = {}) {
      if (typeof name !== 'string' || !name) throw new Error('Provide the component name.');
      const startKey = `capture:${name}`;
      if (starting.has(startKey)) throw new Error(`A capture for ${name} is already starting.`);
      starting.add(startKey);
      try {
        const info = await loadManifest();
        if (info.invalid) throw new Error(info.errors.join(' '));
        const current = await report();
        const component = current.components.find((item) => item.name === name);
        if (!component)
          throw new Error(`${name} isn't in the scanned inventory. Refresh and try again.`);
        if (!component.awaitingVerification) {
          throw new Error(`${name} isn't awaiting verification, so there's nothing to capture.`);
        }
        if (current.captures[name]?.pending) {
          throw new Error(`Screenshots of ${name} are already being captured.`);
        }
        current.manifest.preview = await previewAuth(current.manifest, auth);
        const outputDir = captureDirectory(store.directory, name);
        await clearCaptures(outputDir);
        const request = {
          requestedAt: new Date().toISOString(),
          requestedBy: await gitUserName(root),
          commit: current.freshness.code.commit,
        };
        const brief = captureBrief({
          component,
          manifest: current.manifest,
          code: current.freshness.code,
          request,
          outputDir,
        });
        const requests = await store.read('capture-requests.json', {});
        await store.write('capture-requests.json', { ...requests, [name]: request });
        return coordinatorPrompt({
          capture: name,
          repoRoot: root,
          repository: await originRepository(root),
          targetBranch: current.manifest.targetBranch,
          brief,
        });
      } finally {
        starting.delete(startKey);
      }
    },
    async cancelCapture(name) {
      const requests = await store.read('capture-requests.json', {});
      delete requests[name];
      await store.write('capture-requests.json', requests);
      return report();
    },
    /** Reads one screenshot a capture session saved, only from that component's folder. */
    async captureImage(name, file) {
      const type = imageType(String(file));
      if (!type || path.basename(String(file)) !== file) throw new Error('Unknown screenshot.');
      const { result } = (await report()).captures[name] ?? {};
      if (!result?.shots.some((shot) => shot.before === file || shot.after === file)) {
        throw new Error('Unknown screenshot.');
      }
      return {
        type,
        body: await readFile(path.join(captureDirectory(store.directory, name), file)),
      };
    },
    /**
     * Records a person's design verification of a migrated component in the
     * manifest, which completes it under "merged-and-verified", or removes it
     * when decision is "undo".
     */
    async verifyComponent({ component: name, decision, note, expectedCommit } = {}) {
      if (typeof name !== 'string' || !name) throw new Error('Provide the component name.');
      if (decision !== 'verify' && decision !== 'undo') {
        throw new Error('Decision must be "verify" or "undo".');
      }
      if (decision === 'verify' && typeof expectedCommit !== 'string') {
        throw new Error('Refresh the component review before verifying it.');
      }
      const info = await loadManifest();
      if (info.invalid) throw new Error(info.errors.join(' '));
      const current = await report();
      if (decision === 'verify' && current.freshness.code?.commit !== expectedCommit) {
        const error = new Error(
          `The scanned commit changed from ${expectedCommit.slice(0, 7)} to ${
            current.freshness.code?.shortCommit ?? 'unknown'
          }. Refresh and review the latest commit before verifying.`,
        );
        error.code = 'COMMIT_CHANGED';
        throw error;
      }
      const component = current.components.find((item) => item.name === name);
      if (!component)
        throw new Error(`${name} isn't in the scanned inventory. Refresh and try again.`);
      if (decision === 'verify' && !component.awaitingVerification) {
        throw new Error(
          component.verified
            ? `${name} is already verified.`
            : `${name} isn't fully migrated on ${current.freshness.code?.ref ?? 'the target branch'} yet, so it can't be verified.`,
        );
      }
      if (decision === 'undo' && !component.verified) {
        throw new Error(`${name} has no verification to undo.`);
      }
      const raw = info.exists
        ? structuredClone(info.raw)
        : starterManifest({ portal, targetBranch: info.manifest.targetBranch });
      raw.components ??= {};
      raw.components[name] ??= {};
      if (decision === 'verify') {
        raw.components[name].verified = {
          by: await gitUserName(root),
          date: new Date().toISOString().slice(0, 10),
          commit: current.freshness.code?.commit,
          ...(typeof note === 'string' && note.trim() ? { note: note.trim() } : {}),
        };
      } else {
        delete raw.components[name].verified;
        if (!Object.keys(raw.components[name]).length) delete raw.components[name];
      }
      await writeManifest(root, raw);
      return report();
    },
    /**
     * Records a person's decision on a pattern review item in the manifest, or
     * removes it when decision is "undo".
     */
    async reviewPattern({ pattern, path: file, name, decision, note } = {}) {
      if (![pattern, file, name].every((item) => typeof item === 'string' && item)) {
        throw new Error('Provide the pattern, path, and name of the reviewed item.');
      }
      if (decision !== 'undo' && !PATTERN_DECISIONS.has(decision)) {
        throw new Error('Decision must be "matches", "not-this-pattern", or "undo".');
      }
      const info = await loadManifest();
      if (info.invalid) throw new Error(info.errors.join(' '));
      const current = await report();
      const item = current.patterns.items.find((entry) => entry.name === pattern);
      const location = item?.locations.find(
        (entry) =>
          entry.path === file &&
          entry.name === name &&
          entry.state === (decision === 'undo' ? 'reviewed' : 'review'),
      );
      const auditLocation = item?.audit.items.find(
        (entry) =>
          entry.path === file &&
          entry.name === name &&
          entry.state === (decision === 'undo' ? 'reviewed' : 'audit'),
      );
      if (!location && !auditLocation) {
        throw new Error(
          decision === 'undo'
            ? `${name} in ${file} has no ${pattern} review to undo.`
            : `${name} in ${file} isn't an open ${pattern} review item. Refresh and try again.`,
        );
      }
      const raw = info.exists
        ? structuredClone(info.raw)
        : starterManifest({ portal, targetBranch: info.manifest.targetBranch });
      const others = (Array.isArray(raw.patternReviews) ? raw.patternReviews : []).filter(
        (entry) => !(entry?.pattern === pattern && entry?.path === file && entry?.name === name),
      );
      if (decision !== 'undo') {
        others.push({
          pattern,
          path: file,
          name,
          decision,
          ...(typeof note === 'string' && note.trim() ? { note: note.trim() } : {}),
          reviewedBy: await gitUserName(root),
          reviewedAt: new Date().toISOString().slice(0, 10),
        });
      }
      raw.patternReviews = others;
      if (!others.length) delete raw.patternReviews;
      await writeManifest(root, raw);
      return report();
    },

    async decideWork({ component, evidence, action, note } = {}) {
      if (action !== 'pass' && action !== 'reopen') {
        throw new Error('Choose to pass on or reopen the recommendation.');
      }
      const reason = typeof note === 'string' ? note.trim() : '';
      if (action === 'pass' && (!reason || reason.length > MAX_WORK_PASS_NOTE)) {
        throw new Error(`Enter a reason of 1–${MAX_WORK_PASS_NOTE} characters.`);
      }
      if (savingWorkPass) throw new Error('Wait for the current recommendation save to finish.');
      savingWorkPass = true;
      try {
        const current = await buildCurrentReport();
        const item = current.queue.find((entry) => entry.name === component);
        if (current.freshness.code.stale || !item?.evidence || item.evidence !== evidence) {
          throw new Error(
            'This recommendation changed or the scan is stale. Refresh and review it again.',
          );
        }
        const info = await loadManifest();
        if (info.invalid) throw new Error(info.errors.join(' '));
        if (info.errors.length) throw new Error(`Fix the manifest first: ${info.errors.join(' ')}`);
        const existing = info.manifest.workPasses?.find((pass) => pass.component === component);
        if ((existing?.evidence === evidence) !== (action === 'reopen')) {
          throw new Error('This recommendation decision has changed. Refresh and review it again.');
        }
        const raw = info.exists
          ? structuredClone(info.raw)
          : starterManifest({ portal, targetBranch: info.manifest.targetBranch });
        const passes = (raw.workPasses ?? []).filter((pass) => pass.component !== component);
        if (action === 'pass') passes.push({ component, evidence, note: reason });
        if (passes.length) raw.workPasses = passes;
        else delete raw.workPasses;
        await writeManifest(root, raw);
      } finally {
        savingWorkPass = false;
      }
      return report();
    },
  };
}
