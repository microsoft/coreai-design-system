// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeManifest } from '../extensions/coreai-migration/lib/manifest.mjs';
import { scanSource } from '../extensions/coreai-migration/lib/source-scan.mjs';
import {
  aiContext,
  applyApproval,
  prepareSuggestions,
} from '../extensions/coreai-migration/lib/suggestions.mjs';

const files = {
  'src/FancyCard.tsx': 'export function FancyCard() {\n  return <div className="card" />;\n}\n',
  'src/Page.tsx': [
    "import { Button } from '@coreai-ds/react-components';",
    "import { FancyCard } from './FancyCard';",
    'export const Page = () => (',
    '  <>',
    '    <FancyCard />',
    '    <Button className={styles.wide} />',
    '  </>',
    ');',
  ].join('\n'),
};
const scan = {
  commit: 'c'.repeat(40),
  files: Object.keys(files).map((path, index) => ({ path, blob: `blob${index}` })),
  findings: Object.fromEntries(
    Object.entries(files).map(([path, text]) => [path, scanSource(path, text)]),
  ),
};
const manifest = normalizeManifest({ version: 1 }, { defaultBranch: 'main', portal: 'p' }).manifest;
const NOW = new Date('2026-12-12T00:00:00Z');

test('builds deterministic candidate lists for each suggestion kind', () => {
  const mapping = aiContext('mapping', { scan, manifest, suggestions: [] });
  assert.deepEqual(
    mapping.candidates.map((candidate) => [candidate.name, candidate.uses, candidate.definedAt]),
    [['FancyCard', 1, { path: 'src/FancyCard.tsx', line: 1 }]],
  );
  const triage = aiContext('triage', { scan, manifest, suggestions: [] });
  assert.deepEqual(triage.candidates, [
    { component: 'Button', path: 'src/Page.tsx', line: 6, attributes: ['className'] },
  ]);
});

test('saves only suggestions whose evidence exists in the scanned commit', () => {
  const result = prepareSuggestions(
    {
      kind: 'mapping',
      model: 'test-model',
      items: [
        {
          customComponent: 'FancyCard',
          coreaiComponent: 'Card',
          rationale: 'Renders a bordered surface with padding.',
          confidence: 'high',
          evidence: [{ path: 'src/FancyCard.tsx', line: 1 }],
        },
        {
          customComponent: 'FancyCard',
          coreaiComponent: 'Card',
          rationale: 'Bad path.',
          evidence: [{ path: 'src/Missing.tsx', line: 1 }],
        },
        {
          customComponent: 'Ghost',
          coreaiComponent: 'Card',
          rationale: 'Not used.',
          evidence: [{ path: 'src/Page.tsx', line: 1 }],
        },
        {
          customComponent: 'FancyCard',
          coreaiComponent: 'Card',
          rationale: 'Line out of range.',
          evidence: [{ path: 'src/FancyCard.tsx', line: 99 }],
        },
      ],
    },
    { scan, existing: [], now: NOW },
  );
  assert.equal(result.saved, 1);
  assert.deepEqual(
    result.rejected.map((item) => item.reason),
    [
      'Evidence path "src/Missing.tsx" is not in the scanned commit.',
      '"Ghost" is not used in the scanned code.',
      'Evidence line 99 is outside src/FancyCard.tsx.',
    ],
  );
  const [saved] = result.suggestions;
  assert.equal(saved.status, 'pending');
  assert.deepEqual(saved.evidence, [{ path: 'src/FancyCard.tsx', line: 1, blob: 'blob0' }]);

  const again = prepareSuggestions(
    {
      kind: 'mapping',
      items: [{ ...saved.proposal, rationale: 'Again', evidence: saved.evidence }],
    },
    { scan, existing: [{ ...saved, status: 'rejected' }], now: NOW },
  );
  assert.equal(again.saved, 0);
  assert.deepEqual(again.rejected, [{ item: 'FancyCard', reason: 'Already rejected.' }]);
});

test('triage suggestions must match a flagged override', () => {
  const result = prepareSuggestions(
    {
      kind: 'triage',
      items: [
        {
          component: 'Button',
          path: 'src/Page.tsx',
          line: 6,
          classification: 'likely-intentional',
          rationale: 'Full-width layout in this form.',
          evidence: [{ path: 'src/Page.tsx', line: 6 }],
        },
        {
          component: 'Button',
          path: 'src/Page.tsx',
          line: 5,
          classification: 'likely-removable',
          rationale: 'Wrong line.',
          evidence: [{ path: 'src/Page.tsx', line: 5 }],
        },
      ],
    },
    { scan, existing: [], now: NOW },
  );
  assert.equal(result.saved, 1);
  assert.match(result.rejected[0].reason, /No flagged Button override/);
});

test('approval writes mappings and exceptions while preserving other manifest fields', () => {
  const raw = { version: 1, custom: { keep: true } };
  const mapping = applyApproval(
    raw,
    {
      kind: 'mapping',
      proposal: { customComponent: 'FancyCard', coreaiComponent: 'Card' },
      rationale: 'Same surface.',
      evidence: [{ path: 'src/FancyCard.tsx', line: 1, blob: 'x' }],
    },
    { approvedBy: 'Mona', now: NOW },
  );
  assert.deepEqual(mapping.mappings.FancyCard, {
    coreai: 'Card',
    rationale: 'Same surface.',
    evidence: [{ path: 'src/FancyCard.tsx', line: 1 }],
    approvedBy: 'Mona',
    approvedAt: '2026-12-12',
  });
  assert.deepEqual(mapping.custom, { keep: true });
  assert.equal(raw.mappings, undefined, 'the input manifest is not mutated');

  const exception = applyApproval(
    raw,
    {
      kind: 'triage',
      proposal: {
        component: 'Button',
        path: 'src/Page.tsx',
        line: 6,
        classification: 'likely-intentional',
      },
      rationale: 'Full width.',
      evidence: [],
    },
    { approvedBy: 'Mona', now: NOW },
  );
  assert.deepEqual(exception.exceptions, [
    {
      component: 'Button',
      files: ['src/Page.tsx'],
      reason: 'Full width.',
      owner: 'Mona',
      approvedAt: '2026-12-12',
      reviewBy: '2027-03-12',
    },
  ]);
});
