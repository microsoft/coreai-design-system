// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import test from 'node:test';
import { scanSource } from '../extensions/coreai-migration/lib/source-scan.mjs';
import {
  prepareWorkAssessments,
  workAssessmentContext,
} from '../extensions/coreai-migration/lib/work-assessments.mjs';

const source = "import { Button } from '@fluentui/react-components';\nconst view = <Button />;";
const scan = {
  commit: 'a'.repeat(40),
  files: [{ path: 'src/Page.tsx', blob: 'button-blob' }],
  findings: { 'src/Page.tsx': scanSource('src/Page.tsx', source) },
};
const component = {
  name: 'Button',
  statusLabel: 'Not started',
  legacyInstances: 1,
  coreaiInstances: 0,
  files: 1,
  flags: [],
  blockedBy: [],
  awaitingVerification: false,
  locations: [{ path: 'src/Page.tsx', line: 2, state: 'legacy', label: 'Button' }],
};
const report = {
  freshness: { code: { stale: false } },
  queue: [{ name: 'Button' }],
  components: [component],
};

test('builds a bounded assessment context from deterministic work locations', () => {
  const context = workAssessmentContext(report, scan);
  assert.equal(context.commit, scan.commit);
  assert.equal(context.candidates.length, 1);
  assert.deepEqual(context.candidates[0].workTypes, ['import-migration']);
  assert.deepEqual(context.candidates[0].locations, [
    { path: 'src/Page.tsx', line: 2, state: 'legacy', label: 'Button' },
  ]);
  assert.match(context.instructions, /Use unknown whenever the cited source is insufficient/);
});

test('saves only current, evidence-backed assessments and leaves unsupported values unknown', () => {
  const additionalComponents = ['TextField', 'Checkbox'].map((name) => ({
    ...component,
    name,
  }));
  const assessmentReport = {
    ...report,
    queue: [...report.queue, ...additionalComponents.map(({ name }) => ({ name }))],
    components: [component, ...additionalComponents],
  };
  const result = prepareWorkAssessments(
    {
      commit: scan.commit,
      items: [
        {
          component: 'Button',
          attention: 'required',
          complexity: 'medium',
          rationale: 'The legacy import needs a component migration.',
          evidence: [{ path: 'src/Page.tsx', line: 2 }],
        },
        {
          component: 'TextField',
          attention: 'unknown',
          complexity: 'unknown',
          rationale: 'Invalid source line.',
          evidence: [{ path: 'src/Page.tsx', line: 99 }],
        },
        {
          component: 'Checkbox',
          attention: 'no',
          complexity: 'high',
          rationale: 'Invalid attention value.',
          evidence: [{ path: 'src/Page.tsx', line: 2 }],
        },
      ],
    },
    { scan, report: assessmentReport, existing: [], now: new Date('2026-12-15T00:00:00Z') },
  );
  assert.equal(result.saved.length, 1);
  assert.equal(result.assessments[0].complexity, 'medium');
  assert.deepEqual(result.assessments[0].workTypes, ['import-migration']);
  assert.deepEqual(
    result.rejected.map((item) => item.reason),
    [
      'Evidence line 99 is outside src/Page.tsx.',
      'attention must be one of required, intentional-no-change, blocked, unknown.',
    ],
  );
});

test('rejects stale commits and stale scan contexts', () => {
  assert.throws(
    () =>
      prepareWorkAssessments({ commit: 'b'.repeat(40), items: [] }, { scan, report, existing: [] }),
    /scanned commit changed/,
  );
  assert.throws(
    () => workAssessmentContext({ ...report, freshness: { code: { stale: true } } }, scan),
    /Refresh the dashboard/,
  );
});

test('rejects assessments for candidates outside the bounded context', () => {
  const components = Array.from({ length: 41 }, (_, index) => ({
    ...component,
    name: `Component ${index}`,
  }));
  const boundedReport = {
    ...report,
    queue: components.map(({ name }) => ({ name })),
    components,
  };
  const result = prepareWorkAssessments(
    {
      commit: scan.commit,
      items: [
        {
          component: 'Component 40',
          attention: 'unknown',
          complexity: 'unknown',
          rationale: 'Not in the supplied context.',
          evidence: [{ path: 'src/Page.tsx', line: 2 }],
        },
      ],
    },
    { scan, report: boundedReport, existing: [] },
  );
  assert.deepEqual(result.saved, []);
  assert.match(result.rejected[0].reason, /not in the current work queue/);
});
