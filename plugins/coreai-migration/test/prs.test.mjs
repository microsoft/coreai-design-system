// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyPr,
  fetchPullRequests,
  summarizeChecks,
} from '../extensions/coreai-migration/lib/prs.mjs';

const raw = (overrides) => ({
  number: 1,
  title: 'Migrate Button',
  url: 'https://github.com/octo/portal/pull/1',
  state: 'OPEN',
  isDraft: false,
  author: { login: 'mona' },
  reviewDecision: 'REVIEW_REQUIRED',
  statusCheckRollup: [],
  labels: [{ name: 'coreai-migration' }],
  ...overrides,
});

test('classifies open, draft, merged, and closed-unmerged PRs', () => {
  assert.equal(classifyPr(raw({})).status, 'open');
  assert.equal(classifyPr(raw({ isDraft: true })).status, 'draft');
  assert.equal(classifyPr(raw({ state: 'MERGED', mergedAt: '2026-12-01' })).status, 'merged');
  assert.equal(classifyPr(raw({ state: 'CLOSED' })).status, 'closed-unmerged');
});

test('summarizes check runs and status contexts', () => {
  assert.equal(summarizeChecks([]).state, 'none');
  assert.equal(
    summarizeChecks([{ conclusion: 'SUCCESS', status: 'COMPLETED' }, { state: 'SUCCESS' }]).state,
    'passing',
  );
  assert.equal(summarizeChecks([{ conclusion: '', status: 'IN_PROGRESS' }]).state, 'pending');
  assert.equal(summarizeChecks([{ state: 'PENDING' }]).state, 'pending');
  assert.deepEqual(
    summarizeChecks([{ conclusion: 'SUCCESS' }, { conclusion: 'FAILURE' }, { state: 'PENDING' }]),
    { state: 'failing', failing: 1, pending: 1, passing: 1, total: 3 },
  );
});

test('combines labeled PRs with manifest-linked PRs without guessing', async () => {
  const calls = [];
  const run = async (_cwd, args) => {
    calls.push(args.slice(0, 3).join(' '));
    if (args[1] === 'list') return JSON.stringify([raw({ number: 4 })]);
    if (args[2] === '7') return JSON.stringify(raw({ number: 7, state: 'CLOSED', labels: [] }));
    throw new Error('Could not resolve to a PullRequest');
  };
  const result = await fetchPullRequests({
    root: '.',
    label: 'coreai-migration',
    linked: [7, 4, 9],
    run,
  });
  assert.equal(result.available, true);
  assert.deepEqual(
    result.pullRequests.map((pr) => [pr.number, pr.status]),
    [
      [4, 'open'],
      [7, 'closed-unmerged'],
    ],
  );
  assert.deepEqual(result.errors, ['PR #9: Could not resolve to a PullRequest']);
  assert.deepEqual(calls, ['pr list --state', 'pr view 7', 'pr view 9']);
});

test('reports PR status as unavailable when the GitHub CLI fails', async () => {
  const result = await fetchPullRequests({
    root: '.',
    label: 'coreai-migration',
    linked: [],
    run: async () => {
      throw new Error('GitHub CLI (gh) is not installed.');
    },
  });
  assert.equal(result.available, false);
  assert.equal(result.error, 'GitHub CLI (gh) is not installed.');
  assert.deepEqual(result.pullRequests, []);
});
