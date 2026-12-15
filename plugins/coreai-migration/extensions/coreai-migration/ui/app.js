// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

// Octicon paths from GitHub's Octicons (MIT licensed).
const ICONS = {
  sync: 'M1.705 8.005a.75.75 0 0 1 .834.656 5.5 5.5 0 0 0 9.592 2.97l-1.204-1.204a.25.25 0 0 1 .177-.427h3.646a.25.25 0 0 1 .25.25v3.646a.25.25 0 0 1-.427.177l-1.38-1.38A7.002 7.002 0 0 1 1.05 8.84a.75.75 0 0 1 .656-.834ZM8 2.5a5.487 5.487 0 0 0-4.131 1.869l1.204 1.204A.25.25 0 0 1 4.896 6H1.25A.25.25 0 0 1 1 5.75V2.104a.25.25 0 0 1 .427-.177l1.38 1.38A7.002 7.002 0 0 1 14.95 7.16a.75.75 0 0 1-1.49.178A5.5 5.5 0 0 0 8 2.5Z',
  copy: 'M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25ZM5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z',
  check:
    'M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z',
  x: 'M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z',
  dot: 'M8 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',
  alert:
    'M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  blocked:
    'M4.467.22a.749.749 0 0 1 .53-.22h6.006c.199 0 .389.079.53.22l4.247 4.247c.141.14.22.331.22.53v6.006a.749.749 0 0 1-.22.53l-4.247 4.247a.749.749 0 0 1-.53.22H4.997a.749.749 0 0 1-.53-.22L.22 11.533a.749.749 0 0 1-.22-.53V4.997c0-.199.079-.389.22-.53Zm.84 1.28L1.5 5.308v5.384L5.308 14.5h5.384l3.808-3.808V5.308L10.692 1.5ZM4 7.75A.75.75 0 0 1 4.75 7h6.5a.75.75 0 0 1 0 1.5h-6.5A.75.75 0 0 1 4 7.75Z',
  pr: 'M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z',
  draft:
    'M3.25 1A2.25 2.25 0 0 1 4 5.372v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.251 2.251 0 0 1 3.25 1Zm9.5 14a2.25 2.25 0 1 1 0-4.5 2.25 2.25 0 0 1 0 4.5ZM2.5 3.25a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0ZM3.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm9.5 0a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5ZM14 7.5a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0Zm0-4.25a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0Z',
  branch:
    'M9.5 3.25a2.25 2.25 0 1 1 3 2.122V6A2.5 2.5 0 0 1 10 8.5H6a1 1 0 0 0-1 1v1.128a2.251 2.251 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.5 0v1.836A2.493 2.493 0 0 1 6 7h4a1 1 0 0 0 1-1v-.628A2.25 2.25 0 0 1 9.5 3.25Zm-6 0a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Zm8.25-.75a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5ZM4.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Z',
  merged:
    'M5.45 5.154A4.25 4.25 0 0 0 9.25 7.5h1.378a2.251 2.251 0 1 1 0 1.5H9.25A5.734 5.734 0 0 1 5 7.123v3.505a2.25 2.25 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.95-.218ZM4.25 13.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm8.5-4.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM5 3.25a.75.75 0 1 0 0 .005V3.25Z',
  closed:
    'M3.25 1A2.25 2.25 0 0 1 4 5.372v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.251 2.251 0 0 1 3.25 1Zm9.5 5.5a.75.75 0 0 1 .75.75v3.378a2.251 2.251 0 1 1-1.5 0V7.25a.75.75 0 0 1 .75-.75Zm-2.03-5.273a.75.75 0 0 1 1.06 0l.97.97.97-.97a.748.748 0 0 1 1.265.332.75.75 0 0 1-.205.729l-.97.97.97.97a.751.751 0 0 1-.018 1.042.751.751 0 0 1-1.042.018l-.97-.97-.97.97a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734l.97-.97-.97-.97a.75.75 0 0 1 0-1.06ZM2.5 3.25a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0ZM3.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm9.5 0a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Z',
};

const STATUS_STYLE = {
  migrated: 'Label--success',
  exception: 'Label--accent',
  partial: 'Label--attention',
  remaining: '',
  'needs-review': 'Label--attention',
  'not-found': '',
};
const PR_STATE = {
  open: ['State--open', 'pr', 'Open'],
  draft: ['State--draft', 'draft', 'Draft'],
  merged: ['State--merged', 'merged', 'Merged'],
  'closed-unmerged': ['State--closed', 'closed', 'Closed'],
  unknown: ['State--draft', 'pr', 'Unknown'],
};
const CHECK_TEXT = {
  failing: 'Checks failing',
  pending: 'Checks pending',
  passing: 'Checks passing',
  none: 'No checks',
};
const isActive = (c) => c.inProgress || Boolean(c.migration?.pending);
const needsAttention = (c) =>
  c.awaitingVerification ||
  c.blocked ||
  c.regression ||
  c.inProgress ||
  c.status === 'needs-review' ||
  Boolean(c.migration?.pending);
const readyToStart = (c) =>
  c.isComponent &&
  c.migration?.canStart &&
  !c.blocked &&
  !c.regression &&
  c.status !== 'needs-review';
const PROGRESS_STATES = [
  ['complete', 'Complete', (c) => c.done && c.status !== 'exception', 'var(--cm-success)'],
  [
    'exceptions',
    'Approved exception',
    (c) => c.status === 'exception',
    'color-mix(in srgb, var(--cm-success) 45%, var(--cm-bg))',
  ],
  [
    'awaiting-verification',
    'Awaiting verification',
    (c) => c.awaitingVerification,
    'var(--cm-accent)',
  ],
  ['in-progress', 'In progress', (c) => c.inProgress && !c.done, 'var(--cm-done)'],
  [
    'requested',
    'Migration requested',
    (c) => Boolean(c.migration?.pending) && !c.inProgress,
    'color-mix(in srgb, var(--cm-done) 40%, var(--cm-bg))',
  ],
  ['needs-review', 'Needs review', (c) => c.status === 'needs-review', 'var(--cm-attention)'],
  [
    'partial',
    'Partially migrated',
    (c) => c.status === 'partial' && !isActive(c),
    'color-mix(in srgb, var(--cm-attention) 45%, var(--cm-bg))',
  ],
  [
    'not-started',
    'Not started',
    (c) => c.status === 'remaining' && !isActive(c),
    'var(--cm-border)',
  ],
];
const progressStage = (component) =>
  PROGRESS_STATES.find(([, , matches]) => matches(component))?.[0];
const stageFilter = (stage) => (component) => progressStage(component) === stage;
const FILTERS = [
  ['all', 'All statuses', () => true],
  ['needs-attention', 'Needs attention', needsAttention],
  ['ready-to-start', 'Ready to start', readyToStart],
  ['cleanup', 'Repository cleanup', (c) => c.isComponent === false],
  ['not-started', 'Not started', stageFilter('not-started')],
  ['partial', 'Partially migrated', stageFilter('partial')],
  ['needs-review', 'Needs review', stageFilter('needs-review')],
  ['requested', 'Migration requested', stageFilter('requested')],
  ['in-progress', 'In progress (open PR)', stageFilter('in-progress')],
  ['awaiting-verification', 'Awaiting verification', stageFilter('awaiting-verification')],
  ['blocked', 'Blocked', (c) => c.blocked],
  ['regressed', 'Regressed', (c) => c.regression],
  ['exceptions', 'Approved exceptions', stageFilter('exceptions')],
  ['complete', 'Complete', stageFilter('complete')],
  ['not-found', 'Not found in code', (c) => c.status === 'not-found'],
];
const TABS = [
  ['overview', 'Overview'],
  ['components', 'Components'],
  ['patterns', 'Patterns'],
  ['next', 'Next up'],
  ['prs', 'Pull requests'],
  ['decisions', 'Decisions'],
];
const PATTERN_STATUS_STYLE = {
  'needs-alignment': 'Label--danger',
  review: 'Label--attention',
  aligned: 'Label--success',
  'not-found': '',
  'not-checked': '',
};
const PATTERN_LOCATION = {
  mismatch: ['Label--danger', 'Align'],
  review: ['Label--attention', 'Review'],
  match: ['Label--success', 'Matches'],
  audit: ['Label--attention', 'Audit finding'],
};
const RATING = {
  close: ['Label--success', 'Close'],
  'some-differences': ['Label--attention', 'Some differences'],
  'substantially-different': ['Label--danger', 'Substantially different'],
  'cant-judge': ['', 'Can’t judge'],
};
const AREA_TEXT = {
  structure: 'Structure',
  behavior: 'Behavior',
  accessibility: 'Accessibility',
  styling: 'Styling',
  responsive: 'Responsive',
  content: 'Content',
};
const WORK_TYPE_TEXT = {
  'import-migration': 'Import migration',
  'override-review': 'Override review',
  'visual-verification': 'Visual verification',
  'environment-blocker': 'Environment blocker',
};
const ATTENTION_TEXT = {
  required: 'Likely required',
  'intentional-no-change': 'May need no code change',
  blocked: 'Blocked',
  unknown: 'Unknown attention',
};
const COMPLEXITY_TEXT = {
  low: 'Low complexity',
  medium: 'Medium complexity',
  high: 'High complexity',
  unknown: 'Unknown complexity',
};

const token = document.querySelector('meta[name="dashboard-token"]').content;
const app = document.getElementById('app');
const announcer = document.getElementById('announcer');
const dialog = document.getElementById('dialog');
const params = new URLSearchParams(location.search);
const requestedComponent = params.get('component')?.trim() ?? '';
const requestedPattern = params.get('pattern')?.trim() ?? '';
const patternKey = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const ui = {
  tab: requestedPattern ? 'patterns' : requestedComponent ? 'components' : 'overview',
  filter: 'all',
  query: requestedComponent,
  focusComponent: requestedComponent,
  focusPending: Boolean(requestedComponent),
  focusPattern: requestedPattern,
  focusPatternPending: Boolean(requestedPattern),
  refreshing: false,
  error: null,
  captureError: null,
  focusComponentsPending: false,
  openDetails: new Set(),
  workTypeFilter: 'all',
  workAttentionFilter: 'all',
  workComplexityFilter: 'all',
  workReview: null,
};
let report = null;
let previousPatternAudits;
const automaticEvidenceQueue = [];
const queuedEvidence = new Set();
let evidenceQueueRunning = false;
let evidenceSetupDismissed = false;
let evidenceSetupPromptOpen = false;

dialog.addEventListener('cancel', (event) => {
  if (!evidenceSetupPromptOpen) return;
  event.preventDefault();
  dismissAutomaticEvidence();
});

function h(tag, attrs = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') element.className = value;
    else if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else element.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child === undefined || child === null || child === false) continue;
    element.append(child instanceof Node ? child : String(child));
  }
  return element;
}

function icon(name, size = 16) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'octicon');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

function announce(message) {
  announcer.textContent = '';
  setTimeout(() => (announcer.textContent = message), 50);
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function relativeTime(iso) {
  if (!iso) return 'never';
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${plural(minutes, 'minute')} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${plural(hours, 'hour')} ago`;
  return new Date(iso).toLocaleDateString();
}

function timeEl(iso) {
  return iso
    ? h('time', { datetime: iso, title: new Date(iso).toLocaleString() }, relativeTime(iso))
    : 'never';
}

async function api(path, { method = 'GET', body } = {}) {
  const response = await fetch(path, {
    method,
    headers: {
      'X-Dashboard-Token': token,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const type = response.headers.get('Content-Type') ?? '';
  const payload = type.includes('json') ? await response.json() : await response.text();
  if (!response.ok) {
    const error = new Error(payload.error ?? 'Request failed.');
    error.code = payload.code;
    throw error;
  }
  return payload;
}

async function load() {
  let completedAudits = [];
  try {
    const next = await api('/api/state');
    const currentAudits = new Map(
      next.patterns.items.map((pattern) => [pattern.name, pattern.audit.status]),
    );
    if (previousPatternAudits) {
      completedAudits = next.patterns.items.filter((pattern) => {
        const previous = previousPatternAudits.get(pattern.name);
        const evidence = pattern.evidence;
        return (
          pattern.audit.status === 'complete' &&
          previous !== 'complete' &&
          pattern.audit.commit === next.freshness.code.commit &&
          !evidence?.pending &&
          (!evidence?.result || evidence.result.commit !== pattern.audit.commit) &&
          evidence?.canStart
        );
      });
    }
    previousPatternAudits = currentAudits;
    report = next;
    ui.error = null;
  } catch (error) {
    ui.error = error.message;
  }
  render();
  for (const pattern of completedAudits) enqueueAutomaticEvidence('pattern', pattern.name);
  refreshVerificationCapture();
}

async function refresh() {
  if (ui.refreshing) return;
  ui.refreshing = true;
  render();
  announce('Refreshing migration status.');
  try {
    report = await api('/api/refresh', { method: 'POST' });
    ui.error = null;
    announce('Migration status refreshed.');
  } catch (error) {
    ui.error = error.message;
    announce(`Refresh failed: ${error.message}`);
  } finally {
    ui.refreshing = false;
    render();
  }
}

function openDialog(title, body, actions) {
  dialog.replaceChildren(
    h(
      'div',
      { class: 'Overlay-header' },
      h('h2', { class: 'Overlay-title', id: 'dialog-title' }, title),
    ),
    h('div', { class: 'Overlay-body' }, body),
    h('div', { class: 'Overlay-footer' }, actions),
  );
  dialog.showModal();
}

function closeDialog({ resumeEvidence = true } = {}) {
  dialog.close();
  if (resumeEvidence && automaticEvidenceQueue.length)
    queueMicrotask(() => processAutomaticEvidence());
}

function dismissAutomaticEvidence() {
  evidenceSetupDismissed = true;
  evidenceSetupPromptOpen = false;
  automaticEvidenceQueue.length = 0;
  queuedEvidence.clear();
  closeDialog({ resumeEvidence: false });
}

async function copyReport() {
  let markdown;
  try {
    markdown = await api('/api/report.md');
  } catch (error) {
    announce(`Could not build the report: ${error.message}`);
    return;
  }
  try {
    await navigator.clipboard.writeText(markdown);
    announce('Status report copied.');
    return;
  } catch {
    // Clipboard access can be blocked in embedded frames; show the text instead.
  }
  const textarea = h(
    'textarea',
    { readonly: true, 'aria-label': 'Status report Markdown' },
    markdown,
  );
  openDialog(
    'Status report',
    [
      h('p', { class: 'color-fg-muted' }, 'Copy this Markdown to share the current status.'),
      textarea,
    ],
    [h('button', { class: 'btn', type: 'button', onclick: closeDialog }, 'Close')],
  );
  textarea.select();
}

function requestSuggestions(kind) {
  const title = kind === 'mapping' ? 'Suggest component mappings' : 'Triage style overrides';
  const description =
    kind === 'mapping'
      ? 'Copilot reviews custom components that might have a CoreAI equivalent and cites the code it used.'
      : 'Copilot reviews custom styles on CoreAI components and classifies whether each is removable or intentional.';
  openDialog(
    title,
    [
      h('p', {}, description),
      h(
        'p',
        { class: 'color-fg-muted' },
        'This uses AI and reviews up to 40 items. Suggestions only change the migration manifest after you approve them.',
      ),
    ],
    [
      h('button', { class: 'btn', type: 'button', onclick: closeDialog }, 'Cancel'),
      h(
        'button',
        {
          class: 'btn btn-primary',
          type: 'button',
          onclick: async () => {
            closeDialog();
            try {
              const result = await api('/api/ai', { method: 'POST', body: { kind } });
              announce(result.message);
              ui.notice = result.message;
            } catch (error) {
              ui.error = error.message;
            }
            render();
          },
        },
        'Ask Copilot',
      ),
    ],
  );
}

function requestWorkAssessment() {
  openDialog(
    'Assess migration work',
    [
      h(
        'p',
        {},
        'Copilot reviews the current component work list and estimates complexity and whether each item likely needs attention.',
      ),
      h(
        'p',
        { class: 'color-fg-muted' },
        'This uses AI on up to 40 items and cites scanned source locations. “May need no code change” is only a suggestion; it does not approve an exception or mark migration work complete. Unsupported assessments remain unknown.',
      ),
    ],
    [
      h('button', { class: 'btn', type: 'button', onclick: closeDialog }, 'Cancel'),
      h(
        'button',
        {
          class: 'btn btn-primary',
          type: 'button',
          onclick: async (event) => {
            event.currentTarget.disabled = true;
            closeDialog();
            try {
              const result = await api('/api/ai', {
                method: 'POST',
                body: { kind: 'complexity' },
              });
              ui.notice = result.message;
              announce(result.message);
            } catch (error) {
              ui.error = error.message;
            }
            render();
          },
        },
        'Assess work',
      ),
    ],
  );
}

async function decide(id, action) {
  try {
    report = await api('/api/suggestions/decide', { method: 'POST', body: { id, action } });
    announce(
      action === 'approve'
        ? 'Suggestion approved and saved to the manifest.'
        : 'Suggestion rejected.',
    );
  } catch (error) {
    ui.error = error.message;
  }
  render();
}

async function createManifest() {
  try {
    report = await api('/api/manifest', { method: 'POST' });
    announce('Migration manifest created.');
    await refresh();
  } catch (error) {
    ui.error = error.message;
    render();
  }
}

function confirmMigration(name) {
  const component = report.components.find((item) => item.name === name);
  if (!component) return;
  const { warnings } = component.migration;
  const code = report.freshness.code;
  const migrationLocations = component.locations.filter((location) => location.state === 'legacy');
  const unlistedLocations = Math.max(0, component.legacyInstances - migrationLocations.length);
  const facts = [
    ...(component.parts?.length
      ? [['Includes', component.parts.map((part) => part.name).join(', ')]]
      : []),
    ['Uses to migrate', `${component.legacyInstances} in ${plural(component.legacyFiles, 'file')}`],
    ['Style overrides to review', String(component.flags.length)],
    ['Owner', component.owner ?? 'None assigned'],
    ['Evidence', `Commit ${code.shortCommit} on ${code.ref}`],
  ];
  openDialog(
    `Start migrating ${name}`,
    [
      h(
        'p',
        {},
        `Copilot creates a separate worktree session and branch, then migrates ${name} with the coreai-ui-migration skill.`,
      ),
      h(
        'dl',
        { class: 'Facts' },
        facts.map(([term, value]) => [h('dt', {}, term), h('dd', {}, value)]),
        component.workItem
          ? [
              h('dt', {}, 'Work item'),
              h(
                'dd',
                {},
                h('a', { href: component.workItem, target: '_blank', rel: 'noreferrer' }, 'Open'),
              ),
            ]
          : null,
      ),
      migrationLocations.length
        ? h(
            'details',
            { open: true },
            h(
              'summary',
              { class: 'f6 color-fg-muted' },
              `Show ${plural(migrationLocations.length, 'scanned location')} to migrate`,
            ),
            h(
              'ul',
              { class: 'Details-list' },
              migrationLocations.map((location) =>
                h(
                  'li',
                  {},
                  h('code', {}, `${location.path}:${location.line}`),
                  h('span', { class: 'color-fg-muted' }, location.label),
                ),
              ),
              unlistedLocations
                ? h(
                    'li',
                    { class: 'color-fg-muted' },
                    `${unlistedLocations} additional uses are not listed because the scan caps displayed locations.`,
                  )
                : null,
            ),
          )
        : null,
      component.flags.length
        ? h(
            'details',
            {},
            h(
              'summary',
              { class: 'f6 color-fg-muted' },
              `Show ${plural(component.flags.length, 'style override')} to review`,
            ),
            h(
              'ul',
              { class: 'Details-list' },
              component.flags.map((flag) =>
                h(
                  'li',
                  {},
                  h('code', {}, `${flag.path}:${flag.line}`),
                  flag.label,
                  flag.note ? h('span', { class: 'color-fg-muted' }, flag.note) : null,
                ),
              ),
            ),
          )
        : null,
      h(
        'p',
        { class: 'color-fg-muted' },
        'This is a static inventory of scanned imports and JSX uses, not a prediction of runtime or behavior impact. The migration session rechecks the current code.',
      ),
      warnings.length
        ? h(
            'div',
            { class: 'Flash Flash--warn', role: 'status' },
            icon('alert'),
            h(
              'div',
              { class: 'Flash-body' },
              h('strong', {}, 'Check before starting'),
              h(
                'ul',
                {},
                warnings.map((warning) => h('li', {}, warning)),
              ),
            ),
          )
        : null,
      h(
        'p',
        { class: 'color-fg-muted' },
        'The session asks before changing behavior and won’t open a pull request until you ask. This component shows “Migration requested” until a pull request is linked.',
      ),
    ],
    [
      h('button', { class: 'btn', type: 'button', onclick: closeDialog }, 'Cancel'),
      h(
        'button',
        {
          class: 'btn btn-primary',
          type: 'button',
          onclick: async (event) => {
            event.currentTarget.disabled = true;
            try {
              const result = await api('/api/migrations/start', {
                method: 'POST',
                body: { component: name },
              });
              report = result.report;
              ui.notice = result.message;
              ui.error = null;
              announce(result.message);
            } catch (error) {
              ui.error = error.message;
              announce(error.message);
            }
            closeDialog();
            render();
          },
        },
        'Start migration',
      ),
    ],
  );
}

async function cancelMigration(name) {
  try {
    report = await api('/api/migrations/cancel', { method: 'POST', body: { component: name } });
    announce(`Cleared the migration request for ${name}.`);
  } catch (error) {
    ui.error = error.message;
  }
  render();
}

function migrationControl(component) {
  const migration = component.migration;
  if (!migration || (!component.legacyInstances && !migration.pending)) return null;
  if (migration.pending) {
    return h(
      'div',
      { class: 'MigrationRequest' },
      h(
        'span',
        { class: 'Label Label--accent' },
        'Migration requested ',
        timeEl(migration.pending.requestedAt),
      ),
      h(
        'button',
        {
          class: 'btn btn-sm btn-invisible',
          type: 'button',
          'aria-label': `Clear the migration request for ${component.name}`,
          title: 'Clear this request if the session was abandoned',
          onclick: () => cancelMigration(component.name),
        },
        'Clear',
      ),
    );
  }
  if (!migration.canStart) return null;
  return h(
    'button',
    {
      class: 'btn btn-sm',
      type: 'button',
      'aria-label': `Start migrating ${component.name}`,
      onclick: () => confirmMigration(component.name),
    },
    'Start migration',
  );
}

function reviewOverridesControl(component) {
  if (
    component.legacyInstances ||
    !component.flags.length ||
    component.done ||
    component.awaitingVerification ||
    component.migration?.pending
  ) {
    return null;
  }
  return h(
    'button',
    {
      class: 'btn btn-sm',
      type: 'button',
      'aria-label': `Review overrides for ${component.name}`,
      onclick: () => showComponentDetails(component.name),
    },
    'Review overrides',
  );
}

function workDetailsControl(name) {
  return h(
    'button',
    {
      class: 'btn btn-sm',
      type: 'button',
      'aria-label': `View work details for ${name}`,
      onclick: () => showComponentDetails(name),
    },
    'View work details',
  );
}

function branchUrl(pr) {
  if (!pr.branch || !pr.url) return undefined;
  const branch = pr.branch.split('/').map(encodeURIComponent).join('/');
  return pr.url.replace(/\/pull\/\d+$/, `/tree/${branch}`);
}

function prLink(pr) {
  return h(
    'li',
    { class: 'PrLink' },
    prState(pr),
    pr.url
      ? h('a', { href: pr.url, target: '_blank', rel: 'noreferrer' }, `#${pr.number}`)
      : h('span', {}, `#${pr.number}`),
    pr.title ? h('span', { class: 'PrLink-title' }, pr.title) : null,
    pr.branch
      ? h(
          'a',
          {
            class: 'PrLink-branch',
            href: branchUrl(pr),
            target: '_blank',
            rel: 'noreferrer',
            title: `Open branch ${pr.branch}`,
          },
          icon('branch', 12),
          h('code', {}, pr.branch),
        )
      : null,
    pr.checks && pr.checks.state !== 'none'
      ? h('span', { class: 'color-fg-muted f6' }, CHECK_TEXT[pr.checks.state])
      : null,
    pr.url
      ? h(
          'a',
          { class: 'f6', href: `${pr.url}/files`, target: '_blank', rel: 'noreferrer' },
          'Review changes',
        )
      : null,
  );
}

function captureImageUrl(name, file) {
  const params = new URLSearchParams({ component: name, file, token });
  return `/api/captures/image?${params}`;
}

async function startCapture(name, auth) {
  try {
    const result = await api('/api/captures/start', {
      method: 'POST',
      body: { component: name, auth },
    });
    report = result.report;
    ui.captureError = null;
    ui.notice = result.message;
    ui.error = null;
    announce(result.message);
  } catch (error) {
    ui.captureError = error.message;
    announce(error.message);
  }
  render();
  refreshVerificationCapture(true);
}

function componentEvidenceImageUrl(name, file) {
  const params = new URLSearchParams({ component: name, file, token });
  return `/api/components/evidence/image?${params}`;
}

async function startAutomaticEvidence(item, auth) {
  const isPattern = item.kind === 'pattern';
  const result = await api(
    isPattern ? '/api/patterns/evidence/start' : '/api/components/evidence/start',
    {
      method: 'POST',
      body: { [isPattern ? 'pattern' : 'component']: item.name, auth },
    },
  );
  report = result.report;
  ui.error = null;
  ui.notice = result.message;
  announce(result.message);
  render();
}

function showEvidenceAuthPrompt() {
  const item = automaticEvidenceQueue[0];
  if (!item || dialog.open) return;
  evidenceSetupPromptOpen = true;
  const select = h(
    'select',
    { class: 'FormControl-select', id: 'automatic-evidence-auth' },
    h('option', { value: 'fixtures' }, 'Use test fixtures and mock data'),
    h('option', { value: 'signed-in' }, 'Use my signed-in dev session'),
  );
  openDialog(
    'Set up automatic screenshots',
    [
      h(
        'p',
        {},
        `To capture ${item.name}, choose how its local app gets past sign-in. This choice is saved in the portal’s migration manifest and reused for later component and pattern screenshots.`,
      ),
      h('label', { class: 'f6', for: 'automatic-evidence-auth' }, 'Preview sign-in'),
      select,
      h(
        'p',
        { class: 'f6 color-fg-muted' },
        'Fixture mode never uses real credentials or customer data. Signed-in mode may ask you to sign in through the browser canvas.',
      ),
    ],
    [
      h(
        'button',
        {
          class: 'btn',
          type: 'button',
          onclick: () => {
            dismissAutomaticEvidence();
            const message =
              'Automatic screenshot setup was dismissed for this visit. You can start a capture from a work item when ready.';
            ui.notice = message;
            announce(message);
            render();
          },
        },
        'Not now',
      ),
      h(
        'button',
        {
          class: 'btn btn-primary',
          type: 'button',
          onclick: async (event) => {
            event.currentTarget.disabled = true;
            const auth = select.value;
            evidenceSetupDismissed = false;
            evidenceSetupPromptOpen = false;
            closeDialog();
            await processAutomaticEvidence(auth);
          },
        },
        'Save and capture',
      ),
    ],
  );
}

async function processAutomaticEvidence(auth) {
  if (evidenceQueueRunning) return;
  const item = automaticEvidenceQueue.shift();
  if (!item) return;
  evidenceQueueRunning = true;
  if (!auth && !report.manifest.preview?.auth) {
    automaticEvidenceQueue.unshift(item);
    evidenceQueueRunning = false;
    showEvidenceAuthPrompt();
    return;
  }
  try {
    await startAutomaticEvidence(item, auth);
  } catch (error) {
    ui.error = error.message;
    announce(`Could not capture ${item.name}: ${error.message}`);
    render();
  } finally {
    queuedEvidence.delete(`${item.kind}:${item.name}`);
    evidenceQueueRunning = false;
    if (automaticEvidenceQueue.length) processAutomaticEvidence();
  }
}

function enqueueAutomaticEvidence(kind, name, { force = false, manual = false } = {}) {
  if (evidenceSetupDismissed && !manual) return;
  if (manual) evidenceSetupDismissed = false;
  if (kind === 'component') {
    const state = report?.componentEvidence?.[name];
    if (
      state?.pending ||
      (!force && state?.result && (!state.stale || state.result.status === 'failed'))
    ) {
      return;
    }
  } else {
    const pattern = report?.patterns.items.find((item) => item.name === name);
    if (!pattern || pattern.evidence?.pending || !pattern.evidence?.canStart) return;
  }
  const key = `${kind}:${name}`;
  if (queuedEvidence.has(key)) return;
  queuedEvidence.add(key);
  automaticEvidenceQueue.push({ kind, name });
  processAutomaticEvidence();
}

async function cancelCapture(name) {
  try {
    report = await api('/api/captures/cancel', { method: 'POST', body: { component: name } });
    announce(
      `Hidden the pending screenshot status for ${name}. The capture session may still finish.`,
    );
  } catch (error) {
    ui.captureError = error.message;
    announce(error.message);
  }
  render();
  refreshVerificationCapture(true);
}

function captureShots(name, result) {
  const label = (side, info) =>
    `${side}${info?.commit ? ` · ${info.commit.slice(0, 7)}` : ''}${info?.ref ? ` on ${info.ref}` : ''}`;
  const image = (file, side, shot) =>
    h(
      'figure',
      { class: 'Capture-side' },
      h(
        'a',
        {
          href: captureImageUrl(name, file),
          target: '_blank',
          rel: 'noreferrer',
          'aria-label': `View full-size ${shot.page} ${side.toLowerCase()} screenshot`,
        },
        h('img', {
          src: captureImageUrl(name, file),
          alt: `${shot.page} ${side.toLowerCase()} the ${name} migration`,
          loading: 'lazy',
        }),
      ),
      h(
        'a',
        {
          href: captureImageUrl(name, file),
          target: '_blank',
          rel: 'noreferrer',
          class: 'f6',
        },
        'View screenshot',
      ),
      h('figcaption', { class: 'f6 color-fg-muted' }, label(side, result[side.toLowerCase()])),
    );
  return h(
    'ul',
    { class: 'Captures' },
    result.shots.map((shot) =>
      h(
        'li',
        { class: 'Capture' },
        h(
          'div',
          { class: 'Capture-title f6' },
          h('strong', {}, shot.page),
          shot.route ? h('code', {}, shot.route) : null,
        ),
        h(
          'div',
          { class: 'Capture-pair' },
          image(shot.before, 'Before', shot),
          image(shot.after, 'After', shot),
        ),
        shot.note ? h('p', { class: 'f6 color-fg-muted' }, shot.note) : null,
      ),
    ),
  );
}

function captureSection(component) {
  const name = component.name;
  const state = report.captures?.[name];
  const linkedPr =
    component.prs.find((pr) => pr.status === 'open' || pr.status === 'draft') ??
    component.prs.find((pr) => pr.status === 'merged');
  const needsAuth = !report.manifest.preview?.auth;
  const authSelect = h(
    'select',
    { class: 'FormControl-select', id: 'capture-auth' },
    h('option', { value: 'fixtures' }, 'Use test fixtures and mock data'),
    h('option', { value: 'signed-in' }, 'Use my signed-in dev session'),
  );
  const startButton = (label) =>
    h(
      'button',
      {
        class: 'btn btn-sm',
        type: 'button',
        'aria-label': `${label} for ${name}`,
        onclick: (event) => {
          event.currentTarget.disabled = true;
          startCapture(name, needsAuth ? authSelect.value : undefined);
        },
      },
      label,
    );
  const explain = h(
    'p',
    { class: 'f6 color-fg-muted' },
    `Copilot starts a separate worktree session that runs ${
      linkedPr?.status === 'merged'
        ? `the app from before #${linkedPr.number} merged and the current target branch`
        : linkedPr
          ? `#${linkedPr.number}’s base branch and its latest commit`
          : 'the app from before the migration and the current target branch'
    } side by side, screenshots up to six pages that use ${name}, and ${
      linkedPr
        ? `attaches them to #${linkedPr.number}`
        : 'shows them here (no pull request is linked to attach them to)'
    }. It doesn’t change code or verify the component.`,
  );

  if (ui.captureError) {
    const error = h('div', { class: 'Flash Flash--error', role: 'alert' }, ui.captureError);
    if (state?.pending) {
      return [
        error,
        h(
          'div',
          { class: 'Flash', role: 'status' },
          'The capture session may still be running.',
          h(
            'button',
            {
              class: 'btn btn-sm',
              type: 'button',
              title: 'This hides the pending indicator but does not stop the separate session.',
              onclick: () => cancelCapture(name),
            },
            'Hide pending status',
          ),
        ),
      ];
    }
  }

  if (state?.pending) {
    return [
      h(
        'div',
        { class: 'Flash', role: 'status', 'aria-live': 'polite', tabindex: '-1' },
        h(
          'div',
          { class: 'Flash-body' },
          'Capturing screenshots in a separate session, requested ',
          timeEl(state.request.requestedAt),
          '. This panel shows static images, not a live preview.',
        ),
        h(
          'button',
          {
            class: 'btn btn-sm',
            type: 'button',
            title: 'This hides the pending indicator but does not stop the separate session.',
            onclick: () => cancelCapture(name),
          },
          'Hide pending status',
        ),
      ),
    ];
  }
  const result = state?.result;
  if (result?.status === 'ready') {
    return [
      ui.captureError
        ? h('div', { class: 'Flash Flash--error', role: 'alert' }, ui.captureError)
        : null,
      h(
        'p',
        { class: 'f6 color-fg-muted Capture-status' },
        `Captured ${plural(result.shots.length, 'page')} `,
        timeEl(result.completedAt),
        result.pr
          ? [
              ' · ',
              h(
                'a',
                { href: result.pr.url, target: '_blank', rel: 'noreferrer' },
                result.pr.number ? `Attached to #${result.pr.number}` : 'Attached to the PR',
              ),
            ]
          : null,
      ),
      h(
        'p',
        { class: 'f6 color-fg-muted' },
        'These are static screenshots, not an interactive app preview. Open the portal separately in its development environment to interact with it.',
      ),
      captureShots(name, result),
      result.notes ? h('p', { class: 'f6 color-fg-muted' }, result.notes) : null,
      h('div', { class: 'Capture-actions' }, startButton('Capture again')),
    ];
  }
  return [
    result?.status === 'failed'
      ? h(
          'div',
          { class: 'Flash Flash--warn' },
          h('div', { class: 'Flash-body' }, `The last capture didn’t finish: ${result.error}`),
        )
      : null,
    ui.captureError
      ? h('div', { class: 'Flash Flash--error', role: 'alert' }, ui.captureError)
      : null,
    explain,
    needsAuth
      ? [
          h('label', { class: 'f6', for: 'capture-auth' }, 'How the app gets past sign-in'),
          authSelect,
          h(
            'p',
            { class: 'f6 color-fg-muted' },
            `Saved to the manifest’s preview settings for ${report.manifest.portal}, so it’s only asked once.`,
          ),
        ]
      : null,
    h(
      'div',
      { class: 'Capture-actions' },
      h(
        'button',
        {
          class: 'btn btn-primary',
          type: 'button',
          'aria-label': `${result ? 'Capture again' : 'Capture before and after'} for ${name}`,
          onclick: (event) => {
            event.currentTarget.disabled = true;
            startCapture(name, needsAuth ? authSelect.value : undefined);
          },
        },
        result ? 'Capture again' : 'Capture before and after',
      ),
    ),
  ];
}

async function saveVerification(name, decision, note, expectedCommit) {
  try {
    report = await api('/api/components/verify', {
      method: 'POST',
      body: { component: name, decision, note, expectedCommit },
    });
    const message =
      decision === 'verify'
        ? `${name} is verified and complete. Commit .github/coreai-migration.json to share it.`
        : `Removed the verification for ${name}.`;
    ui.notice = message;
    ui.error = null;
    announce(message);
    return true;
  } catch (error) {
    ui.error = error.message;
    announce(error.message);
    return error;
  }
}

function confirmVerification(name, { noteValue = '' } = {}) {
  const component = report.components.find((item) => item.name === name);
  if (!component) return;
  const code = report.freshness.code;
  const coreaiLocations = component.locations.filter((location) => location.state === 'coreai');
  const capture = report.captures?.[name];
  const hasScreenshots = capture?.result?.status === 'ready' && capture.result.shots.length > 0;
  const manualCheck = h('input', {
    type: 'checkbox',
    id: 'manual-review-confirmation',
    onchange: () => {
      verifyButton.disabled = !hasScreenshots && !manualCheck.checked;
      verifyButton.className = hasScreenshots || manualCheck.checked ? 'btn btn-primary' : 'btn';
    },
  });
  const note = h('input', {
    class: 'FormControl-input ReviewNote',
    type: 'text',
    id: 'verify-note',
    placeholder: 'Optional, for example “Checked light and dark themes on Settings”',
    value: noteValue,
  });
  const verificationError = h('div', {
    class: 'Flash Flash--error',
    role: 'alert',
    hidden: true,
  });
  const refreshAndReview = h(
    'button',
    {
      class: 'btn',
      type: 'button',
      hidden: true,
      onclick: async (event) => {
        event.currentTarget.disabled = true;
        try {
          report = await api('/api/refresh', { method: 'POST' });
          ui.error = null;
          closeDialog();
          const current = report.components.find((item) => item.name === name);
          if (current?.awaitingVerification) {
            confirmVerification(name, { noteValue: note.value });
            announce(`Refreshed ${name}. Review the latest commit before verifying.`);
          } else {
            render();
            announce(`${name} no longer needs verification on the refreshed branch.`);
          }
        } catch (error) {
          verificationError.textContent = `Could not refresh the review: ${error.message}`;
          verificationError.hidden = false;
          event.currentTarget.disabled = false;
        }
      },
    },
    'Refresh and review latest',
  );
  const verifyButton = h(
    'button',
    {
      class: hasScreenshots ? 'btn btn-primary' : 'btn',
      id: 'verify-migration-button',
      type: 'button',
      disabled: !hasScreenshots,
      onclick: async (event) => {
        event.currentTarget.disabled = true;
        const saved = await saveVerification(name, 'verify', note.value, code.commit);
        if (saved === true) {
          closeDialog();
          render();
          return;
        }
        verificationError.textContent = saved.message;
        verificationError.hidden = false;
        refreshAndReview.hidden = saved.code !== 'COMMIT_CHANGED';
        event.currentTarget.disabled = !hasScreenshots && !manualCheck.checked;
      },
    },
    'Verify migration',
  );
  openDialog(
    `Review and verify ${name}`,
    [
      h(
        'p',
        {},
        `${name} is fully migrated on ${code.ref}. Review the evidence for commit ${code.shortCommit}; verification is recorded against this exact commit.`,
      ),
      h(
        'dl',
        { class: 'Facts' },
        h('dt', {}, 'CoreAI uses'),
        h('dd', {}, `${component.coreaiInstances} in ${plural(component.files, 'file')}`),
        component.parts?.length
          ? [
              h('dt', {}, 'Includes'),
              h('dd', {}, component.parts.map((part) => part.name).join(', ')),
            ]
          : null,
        h('dt', {}, 'Evidence'),
        h('dd', {}, `Commit ${code.commit} on ${code.ref}`),
      ),
      h('h3', { class: 'f6' }, 'Changes'),
      component.prs.length
        ? h('ul', { class: 'PrLinks' }, component.prs.map(prLink))
        : h(
            'p',
            { class: 'color-fg-muted f6' },
            'No pull request is linked, so review the locations below on the target branch.',
          ),
      coreaiLocations.length
        ? h(
            'details',
            {},
            h(
              'summary',
              { class: 'f6 color-fg-muted' },
              `Show ${plural(coreaiLocations.length, 'location')} to check`,
            ),
            h(
              'ul',
              { class: 'Details-list' },
              coreaiLocations.map((location) =>
                h(
                  'li',
                  {},
                  h('code', {}, `${location.path}:${location.line}`),
                  h('span', { class: 'color-fg-muted' }, location.label),
                ),
              ),
            ),
          )
        : null,
      h('h3', { class: 'f6' }, 'Before and after'),
      h(
        'div',
        {
          'data-capture-section': '',
          'data-capture-signature': captureSignature(name),
        },
        captureSection(component),
      ),
      h(
        'label',
        { class: 'ManualReview', for: 'manual-review-confirmation', hidden: hasScreenshots },
        manualCheck,
        h(
          'span',
          {},
          h('strong', {}, 'I tested this manually'),
          h(
            'span',
            { class: 'f6 color-fg-muted' },
            'Use this only if you tested the running app yourself.',
          ),
        ),
      ),
      h('h3', { class: 'f6' }, 'Check'),
      h(
        'ul',
        { class: 'Checklist f6' },
        [
          'Matches the CoreAI documentation, with no leftover custom colors, spacing, or type',
          'Light and dark themes, including hover, pressed, selected, disabled, and focus states',
          'Keyboard access, visible focus, and accessible names are at least as good as before',
          'Behavior still works, and narrow layouts, long text, and empty states hold up',
        ].map((item) => h('li', {}, item)),
      ),
      h('label', { class: 'f6', for: 'verify-note' }, 'Note'),
      note,
      verificationError,
      h(
        'p',
        { class: 'color-fg-muted' },
        'Verifying saves your name, today’s date, and this reviewed commit to the manifest. Commit it to share it. You can undo it.',
      ),
    ],
    [
      refreshAndReview,
      h('button', { class: 'btn', type: 'button', onclick: closeDialog }, 'Cancel'),
      verifyButton,
    ],
  );
  dialog.dataset.componentName = name;
}

function captureSignature(name) {
  const state = report?.captures?.[name];
  if (state?.pending) return `pending:${state.request.requestedAt}`;
  if (!state?.result) return 'empty';
  return `${state.result.status}:${state.result.completedAt ?? ''}:${state.result.error ?? ''}`;
}

function refreshVerificationCapture(force = false) {
  if (!dialog.open || !dialog.dataset.componentName) return;
  const name = dialog.dataset.componentName;
  const section = dialog.querySelector('[data-capture-section]');
  const component = report?.components.find((item) => item.name === name);
  if (!section || !component) return;
  const signature = captureSignature(name);
  if (!force && section.dataset.captureSignature === signature) return;

  const focusedLabel = section.contains(document.activeElement)
    ? document.activeElement.getAttribute('aria-label')
    : undefined;
  const wasPending = section.dataset.captureSignature.startsWith('pending:');
  section.replaceChildren(...[captureSection(component)].flat(Infinity).filter(Boolean));
  section.dataset.captureSignature = signature;

  const hasScreenshots =
    report.captures?.[name]?.result?.status === 'ready' &&
    report.captures[name].result.shots.length > 0;
  const manualCheck = dialog.querySelector('#manual-review-confirmation');
  const verifyButton = dialog.querySelector('#verify-migration-button');
  if (manualCheck) {
    manualCheck.closest('label').hidden = hasScreenshots;
    verifyButton.disabled = !hasScreenshots && !manualCheck.checked;
    verifyButton.className = hasScreenshots || manualCheck.checked ? 'btn btn-primary' : 'btn';
  }
  if (focusedLabel) {
    const target = [...section.querySelectorAll('[aria-label]')].find(
      (element) => element.getAttribute('aria-label') === focusedLabel,
    );
    if (target) target.focus({ preventScroll: true });
    else if (signature.startsWith('pending:')) {
      section.querySelector('[role="status"]')?.focus({ preventScroll: true });
    } else if (wasPending) {
      if (hasScreenshots) verifyButton.focus({ preventScroll: true });
      else section.querySelector('button')?.focus({ preventScroll: true });
    }
  }
  if (wasPending && hasScreenshots)
    announce(`Before-and-after screenshots for ${name} are ready to review.`);
}

function verifyControl(component) {
  if (component.awaitingVerification) {
    const capture = report.captures?.[component.name];
    return [
      capture?.pending
        ? h(
            'span',
            { class: 'Label', title: 'A session is capturing before-and-after screenshots' },
            'Capturing screenshots',
          )
        : capture?.result?.status === 'ready'
          ? h('span', { class: 'Label Label--accent' }, 'Screenshots ready')
          : null,
      h(
        'button',
        {
          class: 'btn btn-sm',
          type: 'button',
          'aria-label': `Review and verify ${component.name}`,
          onclick: () => confirmVerification(component.name),
        },
        'Review and verify',
      ),
    ];
  }
  if (component.verified) {
    return h(
      'button',
      {
        class: 'btn btn-sm btn-invisible',
        type: 'button',
        'aria-label': `Undo the verification of ${component.name}`,
        onclick: () => saveVerification(component.name, 'undo'),
      },
      'Undo verification',
    );
  }
  return null;
}

function confirmUpgrade() {
  const { upgrade, versions } = report;
  if (!upgrade.canStart) return;
  const targetVersion = upgrade.targetVersion;
  openDialog(
    `Upgrade CoreAI to ${targetVersion}`,
    [
      h(
        'p',
        {},
        'Copilot starts a separate worktree session for this package upgrade. Confirming authorizes it to:',
      ),
      h(
        'ul',
        {},
        h(
          'li',
          {},
          'Find an existing upgrade issue and PR, or create one tracking issue if needed.',
        ),
        h(
          'li',
          {},
          'Update only the CoreAI dependency declarations and lockfile using this portal’s package manager.',
        ),
        h(
          'li',
          {},
          'Run the portal’s checks, then commit, push, and open a linked draft PR if they pass.',
        ),
      ),
      h(
        'dl',
        { class: 'Facts' },
        h('dt', {}, 'Installed'),
        h('dd', {}, versions.installed.join(', ')),
        h('dt', {}, 'Latest stable on npm'),
        h('dd', {}, targetVersion),
        h('dt', {}, 'Version checked'),
        h('dd', {}, timeEl(upgrade.latest.checkedAt)),
        h('dt', {}, 'Code scanned'),
        h('dd', {}, `Commit ${report.freshness.code.shortCommit} on ${report.freshness.code.ref}`),
      ),
      upgrade.warnings.length
        ? h(
            'div',
            { class: 'Flash Flash--warn' },
            h(
              'div',
              { class: 'Flash-body' },
              upgrade.warnings.map((warning) => h('p', {}, warning)),
            ),
          )
        : null,
      h(
        'p',
        { class: 'color-fg-muted' },
        'No component migrations or import renames are included. Copilot stops for compatibility decisions and reports failed checks instead of opening the PR. It will not merge.',
      ),
    ],
    [
      h('button', { class: 'btn', type: 'button', onclick: closeDialog }, 'Cancel'),
      h(
        'button',
        {
          class: 'btn btn-primary',
          type: 'button',
          onclick: async (event) => {
            const button = event.currentTarget;
            button.disabled = true;
            button.textContent = 'Requesting upgrade...';
            button.setAttribute('aria-busy', 'true');
            try {
              const result = await api('/api/upgrades/start', {
                method: 'POST',
                body: { targetVersion },
              });
              report = result.report;
              ui.notice = result.message;
              announce(result.message);
              closeDialog();
              render();
            } catch (error) {
              closeDialog();
              await load();
              ui.error = error.message;
              announce(error.message);
              render();
            }
          },
        },
        'Create issue and draft PR',
      ),
    ],
  );
}

function upgradeControl() {
  const upgrade = report.upgrade;
  if (upgrade.pending) {
    return h(
      'div',
      {},
      h(
        'p',
        { class: 'f6' },
        `Upgrade to ${upgrade.pending.targetVersion} requested `,
        timeEl(upgrade.pending.requestedAt),
      ),
      h(
        'p',
        { class: 'f6 color-fg-muted' },
        'Check its worktree session for issue and PR links. This is a request, not confirmation that either was created.',
      ),
      h(
        'button',
        {
          class: 'btn btn-sm',
          type: 'button',
          onclick: () =>
            openDialog(
              'Clear upgrade request?',
              h(
                'p',
                {},
                'Check your sessions and existing upgrade issues and PRs first. Clearing this request does not stop a running session or close an issue or PR.',
              ),
              [
                h('button', { class: 'btn', type: 'button', onclick: closeDialog }, 'Cancel'),
                h(
                  'button',
                  {
                    class: 'btn',
                    type: 'button',
                    onclick: async () => {
                      closeDialog();
                      try {
                        report = await api('/api/upgrades/clear', { method: 'POST' });
                        announce(
                          'Upgrade request cleared. Existing sessions, issues, and PRs are unchanged.',
                        );
                      } catch (error) {
                        ui.error = error.message;
                      }
                      render();
                    },
                  },
                  'Clear request',
                ),
              ],
            ),
        },
        'Clear request',
      ),
    );
  }
  return [
    h(
      'button',
      {
        class: 'btn btn-sm',
        type: 'button',
        disabled: !upgrade.canStart || ui.refreshing,
        onclick: confirmUpgrade,
      },
      'Upgrade CoreAI',
    ),
    upgrade.reasons.length
      ? h(
          'ul',
          { class: 'f6 color-fg-muted' },
          upgrade.reasons.map((reason) => h('li', {}, reason)),
        )
      : null,
  ];
}

function statusLabel(component) {
  const style = component.awaitingVerification ? 'Label--accent' : STATUS_STYLE[component.status];
  return h('span', { class: `Label ${style ?? ''}` }, component.statusLabel);
}

function prState(pr) {
  const [style, iconName, text] = PR_STATE[pr.status] ?? PR_STATE.unknown;
  return h('span', { class: `State ${style}` }, icon(iconName, 14), text);
}

function blankslate(heading, text, action) {
  return h(
    'div',
    { class: 'Blankslate' },
    h('h3', { class: 'Blankslate-heading' }, heading),
    h('p', {}, text),
    action,
  );
}

function header() {
  const code = report?.freshness.code ?? {};
  const prs = report?.freshness.prs ?? {};
  return h(
    'header',
    { class: 'PageHeader' },
    h(
      'div',
      {},
      h('h1', { class: 'PageHeader-title' }, `CoreAI migration: ${report?.manifest.portal ?? ''}`),
      h(
        'p',
        { class: 'PageHeader-description f6' },
        code.commit
          ? [
              'Code at ',
              h('code', { title: code.commit }, code.shortCommit),
              ` on ${code.ref}, checked `,
              timeEl(code.checkedAt),
            ]
          : 'Code not scanned yet',
        ' · ',
        prs.available ? ['PR status checked ', timeEl(prs.checkedAt)] : 'PR status unavailable',
      ),
    ),
    h(
      'div',
      { class: 'PageHeader-actions' },
      h(
        'button',
        { class: 'btn', type: 'button', onclick: copyReport },
        icon('copy'),
        'Copy status report',
      ),
      h(
        'button',
        {
          class: 'btn btn-primary',
          type: 'button',
          onclick: refresh,
          disabled: ui.refreshing,
          'aria-busy': ui.refreshing ? 'true' : undefined,
        },
        icon('sync'),
        ui.refreshing ? 'Refreshing…' : 'Refresh',
      ),
    ),
  );
}

function banners() {
  const items = [];
  if (ui.error) {
    items.push(
      h(
        'div',
        { class: 'Flash Flash--error', role: 'alert' },
        icon('alert'),
        h('div', { class: 'Flash-body' }, ui.error),
        h(
          'button',
          {
            class: 'btn btn-sm btn-invisible',
            type: 'button',
            'aria-label': 'Dismiss',
            onclick: () => {
              ui.error = null;
              render();
            },
          },
          icon('x'),
        ),
      ),
    );
  }
  if (ui.notice) {
    items.push(
      h(
        'div',
        { class: 'Flash' },
        h('div', { class: 'Flash-body' }, ui.notice),
        h(
          'button',
          {
            class: 'btn btn-sm btn-invisible',
            type: 'button',
            'aria-label': 'Dismiss',
            onclick: () => {
              ui.notice = null;
              render();
            },
          },
          icon('x'),
        ),
      ),
    );
  }
  if (!report) return items;
  if (!report.manifest.exists) {
    items.push(
      h(
        'div',
        { class: 'Flash' },
        h(
          'div',
          { class: 'Flash-body' },
          h('strong', {}, 'No migration manifest yet. '),
          'The dashboard uses defaults. Add a manifest to record owners, priorities, scope, and approved exceptions for everyone on the team.',
        ),
        h(
          'button',
          { class: 'btn btn-sm', type: 'button', onclick: createManifest },
          'Create manifest',
        ),
      ),
    );
  } else if (report.manifest.modified) {
    items.push(
      h(
        'div',
        { class: 'Flash' },
        h(
          'div',
          { class: 'Flash-body' },
          h('code', {}, report.manifest.path),
          ' has uncommitted changes. Commit them so your team sees the same decisions.',
        ),
      ),
    );
  }
  const warnings = [...report.warnings];
  if (report.freshness.prs.stale) {
    warnings.push(
      `Showing saved PR status because the latest check failed: ${report.freshness.prs.error}`,
    );
  } else if (!report.freshness.prs.available && report.freshness.prs.error !== 'Not checked yet.') {
    warnings.push(`PR status is unavailable: ${report.freshness.prs.error}`);
  }
  warnings.push(...report.freshness.prs.errors);
  if (warnings.length) {
    items.push(
      h(
        'div',
        { class: 'Flash Flash--warn' },
        icon('alert'),
        h(
          'div',
          { class: 'Flash-body' },
          h(
            'ul',
            {},
            warnings.map((warning) => h('li', {}, warning)),
          ),
        ),
      ),
    );
  }
  return items;
}

function tabs() {
  const counts = {
    components: report?.totals.tracked,
    patterns: report?.patterns.items.filter((item) =>
      ['needs-alignment', 'review'].includes(item.status),
    ).length,
    next: report?.queue.filter((item) => !item.pass?.active).length,
    prs: report?.pullRequests.inProgress.length,
    decisions: report?.decisions.suggestions.pending.length,
  };
  const onKey = (event) => {
    const index = TABS.findIndex(([id]) => id === ui.tab);
    const offset = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!offset) return;
    event.preventDefault();
    ui.tab = TABS[(index + offset + TABS.length) % TABS.length][0];
    render();
    document.getElementById(`tab-${ui.tab}`)?.focus();
  };
  return h(
    'nav',
    { class: 'UnderlineNav', role: 'tablist', 'aria-label': 'Migration views', onkeydown: onKey },
    TABS.map(([id, label]) =>
      h(
        'button',
        {
          class: 'UnderlineNav-item',
          id: `tab-${id}`,
          role: 'tab',
          type: 'button',
          'aria-selected': String(ui.tab === id),
          'aria-controls': 'panel',
          tabindex: ui.tab === id ? '0' : '-1',
          onclick: () => {
            ui.tab = id;
            render();
          },
        },
        label,
        counts[id] ? h('span', { class: 'Counter' }, counts[id]) : null,
      ),
    ),
  );
}

function goTo(tab, filter) {
  ui.tab = tab;
  ui.filter = filter ?? 'all';
  ui.query = '';
  ui.focusComponent = null;
  ui.focusPending = false;
  ui.focusComponentsPending = tab === 'components';
  render();
}

function showComponentDetails(name) {
  const component = report.components.find((item) => item.name === name);
  if (!component) return;
  ui.tab = 'components';
  ui.filter = 'all';
  ui.query = '';
  ui.focusComponent = name;
  ui.focusPending = true;
  ui.focusComponentsPending = false;
  ui.openDetails.add(`component:${name}`);
  render();
  if (
    component.isComponent &&
    !component.done &&
    (component.legacyInstances || component.flags.length || component.blocked)
  ) {
    enqueueAutomaticEvidence('component', name);
  }
}

function overview() {
  const { totals, versions } = report;
  if (!totals.tracked && !report.freshness.code.commit) {
    return blankslate(
      'Scan your portal to get started',
      'Refresh reads the target branch commit and lists every CoreAI, Fluent, and mapped custom component it finds. It uses no AI.',
      h('button', { class: 'btn btn-primary', type: 'button', onclick: refresh }, 'Refresh now'),
    );
  }
  const tracked = report.components.filter((c) => c.status !== 'not-found');
  const segments = PROGRESS_STATES.map(([filter, label, , color]) => [label, 0, color, filter]);
  for (const component of tracked) {
    const index = PROGRESS_STATES.findIndex(([, , matches]) => matches(component));
    if (index >= 0) segments[index][1] += 1;
  }
  const shown = segments.filter(([, value]) => value > 0);
  const stats = [
    ['Blocked', totals.blocked, 'blocked'],
    ['Regressions', totals.regressions, 'regressed'],
  ];
  const activeQueue = report.queue.filter((item) => !item.pass?.active);
  const attention = activeQueue.filter((item) => item.isComponent && needsAttention(item));
  const ready = activeQueue.filter(readyToStart);
  const cleanup = report.queue.filter((item) => item.isComponent === false);
  const queuePreviews = [
    ['Needs attention', attention],
    ['Ready to start', ready],
    ['Repository cleanup', cleanup],
  ].filter(([, items]) => items.length);
  const driftText = {
    behind: 'Newer version documented',
    current: 'Up to date',
    'not-installed': 'Not installed',
    unknown: 'Documented version unknown',
  };
  const trend = report.history.slice(-30);

  return h(
    'div',
    { class: 'Overview' },
    h(
      'div',
      {},
      renameTask(),
      h(
        'section',
        { class: 'Box', 'aria-labelledby': 'progress-title' },
        h(
          'div',
          { class: 'Box-body' },
          h(
            'h2',
            { class: 'Headline', id: 'progress-title' },
            `${totals.done} of ${totals.tracked} components complete`,
          ),
          h(
            'p',
            { class: 'color-fg-muted', style: 'margin:4px 0 0' },
            `${totals.percentDone}% complete · ${totals.percentInstances}% of component uses come from CoreAI · Done means ${
              report.manifest.definitionOfDone === 'merged'
                ? 'merged'
                : 'merged and design-verified'
            }`,
          ),
          h(
            'div',
            {
              class: 'Progress',
              role: 'img',
              'aria-label': shown.map(([label, value]) => `${label}: ${value}`).join(', '),
            },
            shown.map(([label, value, color]) =>
              h('span', {
                class: 'Progress-item',
                title: `${label}: ${value}`,
                style: `width:${(value / Math.max(tracked.length, 1)) * 100}%;background:${color}`,
              }),
            ),
          ),
          h(
            'ul',
            { class: 'Legend' },
            segments.map(([label, value, color, filter]) =>
              h(
                'li',
                {},
                h(
                  'button',
                  {
                    class: 'Legend-button',
                    type: 'button',
                    disabled: value === 0,
                    title: value
                      ? `Show ${label.toLowerCase()} components`
                      : `No ${label.toLowerCase()} components`,
                    onclick: () => goTo('components', filter),
                  },
                  h('span', { class: 'Legend-swatch', style: `background:${color}` }),
                  `${label} ${value}`,
                ),
              ),
            ),
          ),
        ),
        h(
          'div',
          { class: 'StatGrid' },
          stats.map(([label, value, filter]) =>
            h(
              'button',
              { class: 'Stat', type: 'button', onclick: () => goTo('components', filter) },
              h('span', { class: 'Stat-value' }, value),
              h('span', { class: 'Stat-label' }, label),
            ),
          ),
        ),
      ),
      queuePreviews.map(([title, items]) =>
        h(
          'section',
          { class: 'Box' },
          h(
            'div',
            { class: 'Box-header' },
            h('h2', { class: 'Box-title' }, title),
            h(
              'button',
              { class: 'btn btn-sm', type: 'button', onclick: () => goTo('next') },
              'View all',
            ),
          ),
          items.slice(0, 3).map((item, index) => queueRow(item, index)),
        ),
      ),
    ),
    h(
      'div',
      {},
      h(
        'section',
        { class: 'Box' },
        h('div', { class: 'Box-header' }, h('h2', { class: 'Box-title' }, 'Package versions')),
        h(
          'div',
          { class: 'Box-body' },
          h(
            'dl',
            { class: 'KeyValue' },
            h('dt', {}, 'Installed'),
            h('dd', {}, versions.installed.join(', ') || 'Not installed'),
            h('dt', {}, 'Documented'),
            h('dd', {}, versions.documented ?? 'Unknown'),
            h('dt', {}, 'Latest stable on npm'),
            h('dd', {}, report.upgrade.targetVersion ?? 'Unknown'),
            h('dt', {}, 'npm checked'),
            h('dd', {}, timeEl(report.upgrade.latest?.checkedAt)),
            h('dt', {}, 'Status'),
            h(
              'dd',
              {},
              h(
                'span',
                {
                  class: `Label ${versions.drift === 'current' ? 'Label--success' : versions.drift === 'behind' ? 'Label--attention' : ''}`,
                },
                driftText[versions.drift],
              ),
            ),
            versions.legacyInstalled.length
              ? [
                  h('dt', {}, 'Retired package'),
                  h('dd', {}, `@coreai/fluentui-react ${versions.legacyInstalled.join(', ')}`),
                ]
              : null,
          ),
          versions.documentedError
            ? h('p', { class: 'f6 color-fg-muted' }, versions.documentedError)
            : null,
          upgradeControl(),
        ),
      ),
      h(
        'section',
        { class: 'Box' },
        h('div', { class: 'Box-header' }, h('h2', { class: 'Box-title' }, 'Progress over time')),
        h(
          'div',
          { class: 'Box-body' },
          trend.length > 1
            ? [
                h(
                  'div',
                  {
                    class: 'Trend',
                    role: 'img',
                    'aria-label': `Completion over the last ${trend.length} scanned commits, from ${trend[0].percentDone}% to ${trend.at(-1).percentDone}%`,
                  },
                  trend.map((point) =>
                    h('span', {
                      class: 'Trend-bar',
                      title: `${point.commit}: ${point.percentDone}%`,
                      style: `height:${Math.max(point.percentDone, 2)}%`,
                    }),
                  ),
                ),
                h(
                  'p',
                  { class: 'f6 color-fg-muted', style: 'margin:8px 0 0' },
                  `${trend.length} scanned commits`,
                ),
              ]
            : h(
                'p',
                { class: 'color-fg-muted', style: 'margin:0' },
                'Trends appear after the target branch changes and you refresh again.',
              ),
        ),
      ),
      h(
        'section',
        { class: 'Box' },
        h('div', { class: 'Box-header' }, h('h2', { class: 'Box-title' }, 'Scope')),
        h(
          'div',
          { class: 'Box-body' },
          h(
            'dl',
            { class: 'KeyValue' },
            h('dt', {}, 'Branch'),
            h('dd', {}, report.manifest.targetBranch),
            h('dt', {}, 'Files scanned'),
            h('dd', {}, report.freshness.code.filesScanned ?? 0),
            h('dt', {}, 'Not assessed'),
            h('dd', {}, totals.notAssessed),
            h('dt', {}, 'PR label'),
            h('dd', {}, h('code', {}, report.manifest.prLabel)),
          ),
        ),
      ),
    ),
  );
}

function matchesFilter(component) {
  const query = ui.query.toLowerCase();
  if (
    query &&
    !component.name.toLowerCase().includes(query) &&
    !component.parts?.some((part) => part.name.toLowerCase().includes(query))
  )
    return false;
  const filter = FILTERS.find(([id]) => id === ui.filter) ?? FILTERS[0];
  return filter[2](component);
}

async function cancelComponentEvidence(name) {
  try {
    report = await api('/api/components/evidence/cancel', {
      method: 'POST',
      body: { component: name },
    });
    announce(
      `Hidden the pending screenshot status for ${name}. The capture session may still finish.`,
    );
  } catch (error) {
    ui.error = error.message;
  }
  render();
}

function componentEvidenceSection(component, { autoCapture = true } = {}) {
  const state = report.componentEvidence?.[component.name];
  const result = state?.result;
  const heading = h('h3', { class: 'f5 EvidenceHeading' }, 'Current UI screenshots');
  const retry = h(
    'button',
    {
      class: 'btn btn-sm',
      type: 'button',
      disabled: report.freshness.code.stale,
      'aria-label': `Capture current ${component.name} screenshots again`,
      onclick: () =>
        enqueueAutomaticEvidence('component', component.name, { force: true, manual: true }),
    },
    result ? 'Capture again' : 'Capture screenshots',
  );
  if (state?.pending) {
    return h(
      'div',
      { class: 'Evidence' },
      heading,
      h(
        'div',
        { class: 'Flash', role: 'status', 'aria-live': 'polite' },
        h(
          'div',
          { class: 'Flash-body' },
          'Capturing the current portal UI in a separate session. Screenshots appear here when it finishes.',
        ),
        h(
          'button',
          {
            class: 'btn btn-sm',
            type: 'button',
            title: 'This hides the pending indicator but does not stop the separate session.',
            onclick: () => cancelComponentEvidence(component.name),
          },
          'Hide pending status',
        ),
      ),
    );
  }
  if (result?.status === 'ready') {
    return h(
      'div',
      { class: 'Evidence' },
      heading,
      h(
        'p',
        { class: 'f6 color-fg-muted' },
        `Captured ${plural(result.shots.length, 'page')} at ${result.commit?.slice(0, 7) ?? 'unknown commit'} `,
        timeEl(result.completedAt),
        '. These show the current implementation only.',
      ),
      state.stale
        ? h(
            'div',
            { class: 'Flash Flash--warn' },
            h(
              'div',
              { class: 'Flash-body' },
              'The scanned code changed. Capture again to view current work.',
            ),
          )
        : null,
      h(
        'ul',
        { class: 'Captures' },
        result.shots.map((shot) =>
          h(
            'li',
            { class: 'Capture' },
            h(
              'div',
              { class: 'Capture-title f6' },
              h('strong', {}, shot.page),
              shot.route ? h('code', {}, shot.route) : null,
            ),
            h(
              'figure',
              { class: 'Capture-side' },
              h(
                'a',
                {
                  href: componentEvidenceImageUrl(component.name, shot.image),
                  target: '_blank',
                  rel: 'noreferrer',
                  'aria-label': `View full-size ${shot.page} screenshot`,
                },
                h('img', {
                  src: componentEvidenceImageUrl(component.name, shot.image),
                  alt: `${shot.page} showing the current ${component.name} implementation`,
                  loading: 'lazy',
                }),
              ),
              h(
                'figcaption',
                { class: 'f6 color-fg-muted' },
                'Current portal UI · ',
                h(
                  'a',
                  {
                    href: componentEvidenceImageUrl(component.name, shot.image),
                    download: shot.image,
                    class: 'f6',
                  },
                  'Download',
                ),
              ),
            ),
            shot.note ? h('p', { class: 'f6 color-fg-muted' }, shot.note) : null,
          ),
        ),
      ),
      result.skipped?.length
        ? h(
            'details',
            {},
            h(
              'summary',
              { class: 'f6 color-fg-muted' },
              `${result.skipped.length} location(s) not captured`,
            ),
            h(
              'ul',
              { class: 'Details-list' },
              result.skipped.map((item) =>
                h(
                  'li',
                  {},
                  h('code', {}, item.path),
                  h('span', { class: 'color-fg-muted' }, item.reason),
                ),
              ),
            ),
          )
        : null,
      retry,
    );
  }
  return h(
    'div',
    { class: 'Evidence' },
    heading,
    result?.status === 'failed'
      ? h('div', { class: 'Flash Flash--warn' }, h('div', { class: 'Flash-body' }, result.error))
      : h(
          'p',
          { class: 'f6 color-fg-muted' },
          report.freshness.code.stale
            ? 'Refresh the scan before capturing screenshots.'
            : autoCapture
              ? 'No screenshots available yet. Capture the current UI to see how this component looks in the portal.'
              : 'No screenshots saved. You can capture the current UI if you need more evidence.',
        ),
    retry,
  );
}

function componentSourceLocations(component) {
  return h(
    'ul',
    { class: 'Details-list' },
    component.flags.map((flag) =>
      h(
        'li',
        {},
        h('span', { class: 'Label Label--attention' }, 'Review'),
        h('code', {}, `${flag.path}:${flag.line}`),
        flag.label,
        flag.note ? h('span', { class: 'color-fg-muted' }, flag.note) : null,
      ),
    ),
    component.locations.map((location) =>
      h(
        'li',
        {},
        h(
          'span',
          { class: `Label ${location.state === 'coreai' ? 'Label--success' : ''}` },
          location.state === 'coreai' ? 'CoreAI' : 'Migrate',
        ),
        h('code', {}, `${location.path}:${location.line}`),
        h('span', { class: 'color-fg-muted' }, location.label),
      ),
    ),
  );
}

function componentRow(component) {
  const requested = ui.focusComponent?.toLowerCase();
  const focused =
    requested === component.name.toLowerCase() ||
    Boolean(component.parts?.some((part) => part.name.toLowerCase() === requested));
  const meta = [
    component.owner ? `Owner ${component.owner}` : 'No owner',
    `${component.coreaiInstances} CoreAI ${component.coreaiInstances === 1 ? 'use' : 'uses'}`,
    component.legacyInstances ? `${component.legacyInstances} to migrate` : null,
    plural(component.files, 'file'),
  ].filter(Boolean);
  return h(
    'div',
    {
      class: `Box-row${focused ? ' ComponentRow--focused' : ''}`,
      'data-component-name': component.name,
      tabindex: focused ? '-1' : undefined,
    },
    h(
      'div',
      { class: 'Box-row-main' },
      h(
        'div',
        { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center' },
        h('span', { class: 'Box-row-title' }, component.name),
        statusLabel(component),
        component.inProgress
          ? h('span', { class: 'Label Label--done' }, icon('pr', 12), 'In progress')
          : null,
        component.blocked
          ? h('span', { class: 'Label Label--danger' }, icon('blocked', 12), 'Blocked')
          : null,
        component.regression ? h('span', { class: 'Label Label--danger' }, 'Regressed') : null,
        component.verified
          ? h(
              'span',
              {
                class: 'Label Label--success',
                title: [component.verifiedAt, component.verifiedNote].filter(Boolean).join(': '),
              },
              icon('check', 12),
              `Verified by ${component.verifiedBy}`,
            )
          : null,
      ),
      h(
        'div',
        { class: 'Box-row-meta' },
        meta.map((item) => h('span', {}, item)),
      ),
      component.parts?.length
        ? h(
            'div',
            { class: 'Box-row-meta' },
            h('span', {}, `Includes ${component.parts.map((part) => part.name).join(', ')}`),
          )
        : null,
      component.prs.length ? h('ul', { class: 'PrLinks' }, component.prs.map(prLink)) : null,
      component.legacyKinds.length
        ? h('div', { class: 'Box-row-meta' }, component.legacyKinds.join(' · '))
        : null,
      component.blockedBy.length
        ? h(
            'div',
            { class: 'Box-row-meta' },
            component.blockedBy.map((item) =>
              item.url
                ? h('a', { href: item.url, target: '_blank', rel: 'noreferrer' }, item.reason)
                : item.reason,
            ),
          )
        : null,
      component.flags.length ||
        component.locations.length ||
        report.componentEvidence?.[component.name]
        ? persistentDetails(
            `component:${component.name}`,
            {
              style: 'margin-top:8px',
              open: focused,
              onToggle: (event) => {
                if (
                  event.currentTarget.open &&
                  component.isComponent &&
                  !component.done &&
                  (component.legacyInstances || component.flags.length || component.blocked)
                ) {
                  enqueueAutomaticEvidence('component', component.name);
                }
              },
            },
            h(
              'summary',
              { class: 'f6 color-fg-muted' },
              `Show ${plural(component.flags.length, 'flag')} and ${plural(component.locations.length, 'location')}`,
            ),
            componentSourceLocations(component),
            component.isComponent &&
              !component.done &&
              (component.legacyInstances || component.flags.length || component.blocked)
              ? componentEvidenceSection(component)
              : null,
          )
        : null,
    ),
    h(
      'div',
      { class: 'Box-row-actions' },
      reviewOverridesControl(component) ?? migrationControl(component),
      verifyControl(component),
    ),
  );
}

function components() {
  const list = report.components.filter(matchesFilter);
  const filterLabel = FILTERS.find(([id]) => id === ui.filter)?.[1] ?? FILTERS[0][1];
  const activeFilters = ui.filter !== 'all' || ui.query;
  return [
    h(
      'div',
      { class: 'Toolbar' },
      h(
        'select',
        {
          class: 'FormControl-select',
          'aria-label': 'Filter components by status',
          onchange: (event) => {
            ui.filter = event.target.value;
            render();
          },
        },
        FILTERS.map(([id, label, predicate]) =>
          h(
            'option',
            { value: id, selected: ui.filter === id },
            `${label} (${report.components.filter(predicate).length})`,
          ),
        ),
      ),
      h('input', {
        class: 'FormControl-input',
        type: 'search',
        placeholder: 'Filter by name',
        'aria-label': 'Filter components by name',
        value: ui.query,
        oninput: (event) => {
          ui.query = event.target.value;
          renderPanel();
        },
      }),
      h(
        'div',
        { class: 'FilterSummary', role: 'status', 'aria-live': 'polite' },
        h(
          'span',
          {},
          `Showing ${list.length} of ${report.components.length} components`,
          activeFilters
            ? ` · ${ui.filter !== 'all' ? filterLabel : ''}${ui.filter !== 'all' && ui.query ? ' · ' : ''}${ui.query ? `Name: ${ui.query}` : ''}`
            : '',
        ),
        activeFilters
          ? h(
              'button',
              {
                class: 'btn btn-sm btn-invisible',
                type: 'button',
                onclick: () => {
                  ui.filter = 'all';
                  ui.query = '';
                  render();
                },
              },
              'Clear filters',
            )
          : null,
      ),
    ),
    h(
      'section',
      { class: 'Box', 'aria-label': 'Components' },
      h(
        'div',
        { class: 'Box-header' },
        h('h2', { class: 'Box-title', id: 'components-heading', tabindex: '-1' }, 'Components'),
      ),
      list.length
        ? list.map(componentRow)
        : blankslate(
            'No matching components',
            'Try another filter or refresh after new work merges.',
          ),
    ),
    report.stylingRisks.total
      ? [
          h(
            'div',
            { class: 'Subhead' },
            h('h2', { class: 'Subhead-heading' }, 'Hard-coded colors'),
            h(
              'span',
              { class: 'f6 color-fg-muted' },
              `${report.stylingRisks.total} found; replace with CoreAI tokens where possible`,
            ),
          ),
          h(
            'details',
            { class: 'Box' },
            h(
              'summary',
              { class: 'Box-body' },
              `Show ${Math.min(report.stylingRisks.total, report.stylingRisks.items.length)} locations`,
            ),
            h(
              'ul',
              { class: 'Details-list', style: 'padding:0 16px 8px' },
              report.stylingRisks.items.map((item) =>
                h('li', {}, h('code', {}, `${item.path}:${item.line}`), h('code', {}, item.value)),
              ),
            ),
          ),
        ]
      : null,
  ];
}

const isWorkRecommendation = (item) =>
  item.isComponent &&
  item.workTypes.some((type) => type === 'import-migration' || type === 'override-review');

const workReviewId = (name) => `review-work-${name}`;

function openWorkReview(item) {
  ui.workReview = item.name;
  render();
  document.getElementById('work-review-title')?.focus();
  if (!item.pass?.active && !report.freshness.code.stale) {
    enqueueAutomaticEvidence('component', item.name);
  }
}

function workAssessmentEvidence(assessment) {
  return [
    h('p', { class: 'f6' }, assessment.rationale),
    h(
      'ul',
      { class: 'Details-list' },
      assessment.evidence.map((location) =>
        h('li', {}, h('code', {}, `${location.path}:${location.line}`)),
      ),
    ),
    h(
      'p',
      { class: 'f6 color-fg-muted' },
      `Confidence: ${assessment.confidence}. This is not a completion decision.`,
    ),
  ];
}

function confirmWorkDecision(item) {
  const reopen = item.pass?.active;
  const note = h('textarea', {
    class: 'FormControl-input ReviewNote',
    id: 'work-pass-note',
    maxlength: 1000,
    rows: 3,
    required: true,
  });
  const errorMessage = h('p', { id: 'work-decision-error', role: 'alert' });
  const cancel = h('button', { class: 'btn', type: 'button', onclick: closeDialog }, 'Cancel');
  const save = h(
    'button',
    {
      class: 'btn btn-primary',
      type: 'button',
      onclick: async () => {
        if (!reopen && !note.value.trim()) {
          errorMessage.textContent = 'Enter a reason for passing on this recommendation.';
          note.setAttribute('aria-invalid', 'true');
          note.setAttribute('aria-describedby', errorMessage.id);
          note.focus();
          return;
        }
        errorMessage.textContent = '';
        note.removeAttribute('aria-invalid');
        save.disabled = cancel.disabled = true;
        try {
          report = await api('/api/work/decide', {
            method: 'POST',
            body: {
              component: item.name,
              evidence: item.evidence,
              action: reopen ? 'reopen' : 'pass',
              ...(reopen ? {} : { note: note.value }),
            },
          });
        } catch (error) {
          errorMessage.textContent = `Could not save: ${error.message}`;
          if (!dialog.open || !dialog.contains(errorMessage)) announce(errorMessage.textContent);
          return;
        } finally {
          save.disabled = cancel.disabled = false;
        }
        if (dialog.open && dialog.contains(errorMessage)) closeDialog();
        render();
        if (ui.tab === 'next' && ui.workReview === item.name) {
          document.getElementById('work-review-title')?.focus();
        }
        announce(
          reopen ? 'Recommendation reopened.' : 'Pass saved to the local migration manifest.',
        );
      },
    },
    reopen ? 'Reopen recommendation' : 'Save pass',
  );
  openDialog(
    `${reopen ? 'Reopen' : 'Pass on'} ${item.name}`,
    [
      h(
        'p',
        {},
        reopen
          ? 'This returns the recommendation to Next up and removes the pass note from the local manifest.'
          : 'This sets the recommendation aside without marking it complete. It returns if the scanned source evidence changes.',
      ),
      reopen ? null : h('label', { for: note.id }, 'Reason for passing (required)'),
      reopen ? null : note,
      reopen
        ? null
        : h(
            'p',
            { class: 'f6 color-fg-muted' },
            'Saved locally to .github/coreai-migration.json. Commit the manifest to share the note.',
          ),
      errorMessage,
    ],
    [cancel, save],
  );
  if (!reopen) note.focus();
}

function workReview(name) {
  const item = report.queue.find((entry) => entry.name === name && isWorkRecommendation(entry));
  const component = report.components.find((entry) => entry.name === name);
  const code = report.freshness.code;
  const assessment = item?.workAssessment;
  const back = h(
    'button',
    {
      class: 'btn btn-sm',
      id: 'back-to-next-up',
      type: 'button',
      onclick: () => {
        if (item?.pass?.active) ui.openDetails.add('passed-work');
        ui.workReview = null;
        render();
        (
          document.getElementById(workReviewId(name)) ?? document.getElementById('work-type-filter')
        )?.focus();
      },
    },
    'Back to Next up',
  );
  if (!item || !component) {
    return [
      back,
      blankslate(
        'Recommendation no longer available',
        'The latest scan no longer lists this work in Next up.',
      ),
    ];
  }
  return [
    h('div', { class: 'Toolbar' }, back),
    h(
      'section',
      { class: 'Box', 'aria-labelledby': 'work-review-title' },
      h(
        'div',
        { class: 'Box-header' },
        h('h2', { class: 'Box-title', id: 'work-review-title', tabindex: '-1' }, `Review ${name}`),
        item.pass?.active ? h('span', { class: 'Label' }, 'Passed') : null,
      ),
      h(
        'div',
        { class: 'Box-body' },
        h(
          'p',
          { class: 'f6 color-fg-muted' },
          `Scanned source: ${code.shortCommit} on ${code.ref}${code.stale ? ' (stale)' : ''}`,
        ),
        item.pass
          ? h(
              'div',
              { class: 'Flash' },
              h(
                'div',
                { class: 'Flash-body' },
                h(
                  'strong',
                  {},
                  item.pass.active
                    ? 'Reason for passing'
                    : 'Source evidence changed. Previous pass reason:',
                ),
                h('p', {}, item.pass.note),
              ),
            )
          : null,
        h('h3', { class: 'f5' }, 'Why this was flagged'),
        h(
          'ul',
          { class: 'Details-list' },
          item.reasons.map((reason) => h('li', {}, reason)),
        ),
        h('h3', { class: 'f5' }, 'What the work involves'),
        item.workTypes.includes('import-migration')
          ? h(
              'p',
              {},
              'Replace the flagged imports or mapped components with CoreAI equivalents. Check the affected pages for behavior and visual changes.',
            )
          : null,
        item.workTypes.includes('override-review')
          ? h(
              'p',
              {},
              'Review the flagged styles. Remove or replace overrides that CoreAI already covers, and keep product-specific styles where needed.',
            )
          : null,
        h('h3', { class: 'f5' }, 'AI assessment'),
        assessment
          ? [
              h(
                'p',
                {},
                `${ATTENTION_TEXT[assessment.attention]} · ${COMPLEXITY_TEXT[assessment.complexity]}`,
              ),
              workAssessmentEvidence(assessment),
            ]
          : h(
              'p',
              { class: 'color-fg-muted' },
              'Not assessed. Attention and complexity are unknown.',
            ),
        h('h3', { class: 'f5' }, 'Pull requests and blockers'),
        component.prs.length ? h('ul', { class: 'PrLinks' }, component.prs.map(prLink)) : null,
        component.blockedBy.length
          ? h(
              'ul',
              { class: 'Details-list' },
              component.blockedBy.map(({ reason, url }) =>
                h(
                  'li',
                  {},
                  url ? h('a', { href: url, target: '_blank', rel: 'noreferrer' }, reason) : reason,
                ),
              ),
            )
          : null,
        !component.prs.length && !component.blockedBy.length
          ? h('p', { class: 'color-fg-muted' }, 'No linked pull requests or recorded blockers.')
          : null,
        persistentDetails(
          `work-source:${name}`,
          {},
          h('summary', {}, 'Scanned locations and style flags'),
          componentSourceLocations(component),
        ),
        componentEvidenceSection(component, { autoCapture: !item.pass?.active }),
      ),
      h(
        'div',
        { class: 'Box-body' },
        h(
          'div',
          { class: 'Box-row-actions' },
          item.pass?.active ? null : migrationControl(component),
          !code.stale && item.evidence
            ? h(
                'button',
                {
                  class: 'btn btn-sm',
                  id: 'work-decision',
                  type: 'button',
                  onclick: () => confirmWorkDecision(item),
                },
                item.pass?.active ? 'Reopen recommendation' : 'Pass with note',
              )
            : h(
                'p',
                { class: 'f6 color-fg-muted' },
                'Refresh to get current source evidence before saving a decision.',
              ),
        ),
      ),
    ),
  ];
}

function queueRow(item, index) {
  const component = report.components.find((candidate) => candidate.name === item.name);
  const assessment = item.workAssessment;
  const action =
    item.awaitingVerification && component
      ? verifyControl(component)
      : item.migration?.pending && component
        ? migrationControl(component)
        : null;
  return h(
    'div',
    { class: 'Box-row' },
    index === undefined ? null : h('span', { class: 'Counter', 'aria-hidden': 'true' }, index + 1),
    h(
      'div',
      { class: 'Box-row-main' },
      h(
        'div',
        { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center' },
        h('span', { class: 'Box-row-title' }, item.name),
        h('span', { class: `Label ${STATUS_STYLE[item.status] ?? ''}` }, item.statusLabel),
        item.blocked
          ? h('span', { class: 'Label Label--danger' }, icon('blocked', 12), 'Blocked')
          : null,
        item.pass && !item.pass.active
          ? h('span', { class: 'Label Label--attention' }, 'Evidence changed since pass')
          : null,
        ...item.workTypes.map((type) =>
          h('span', { class: 'Label' }, WORK_TYPE_TEXT[type] ?? type),
        ),
        h(
          'span',
          { class: 'Label' },
          item.pass?.active ? h('p', {}, item.pass.note) : null,
          assessment && !isWorkRecommendation(item)
            ? `AI: ${ATTENTION_TEXT[assessment.attention] ?? 'Unknown attention'}`
            : 'AI: Not assessed',
        ),
        h(
          'span',
          { class: 'Label' },
          assessment
            ? `AI: ${COMPLEXITY_TEXT[assessment.complexity] ?? 'Unknown complexity'}`
            : 'AI: Unknown complexity',
        ),
      ),
      h(
        'div',
        { class: 'Box-row-meta' },
        item.reasons.map((reason) => h('span', {}, reason)),
      ),
      item.prs?.length ? h('ul', { class: 'PrLinks' }, item.prs.map(prLink)) : null,
      assessment
        ? h(
            'details',
            {},
            h('summary', { class: 'f6 color-fg-muted' }, 'View AI assessment and evidence'),
            workAssessmentEvidence(assessment),
          )
        : null,
    ),
    item.owner ? h('span', { class: 'f6 color-fg-muted' }, item.owner) : null,
    item.workItem
      ? h(
          'a',
          { href: item.workItem, target: '_blank', rel: 'noreferrer', class: 'f6' },
          'Work item',
        )
      : null,
    h(
      'div',
      { class: 'Box-row-actions' },
      isWorkRecommendation(item)
        ? h(
            'button',
            {
              class: 'btn btn-sm',
              id: workReviewId(item.name),
              type: 'button',
              'aria-label': `Review recommendation for ${item.name}`,
              onclick: () => openWorkReview(item),
            },
            'Review recommendation',
          )
        : [action, component ? workDetailsControl(item.name) : null],
    ),
  );
}

function renameTask() {
  const rename = report.packageRename;
  if (!rename) return null;
  return h(
    'section',
    { class: 'Box', 'aria-labelledby': 'rename-title', style: 'margin-bottom:16px' },
    h(
      'div',
      { class: 'Box-header' },
      h(
        'h2',
        { class: 'Box-title', id: 'rename-title' },
        'Repository-wide: rename the old package',
      ),
      h('span', { class: 'Label' }, 'Cleanup'),
    ),
    h(
      'div',
      { class: 'Box-body' },
      h(
        'p',
        { style: 'margin:0 0 8px' },
        `${plural(rename.uses, 'import')} in ${plural(rename.files, 'file')} use `,
        h('code', {}, rename.from),
        ', which an npm alias already resolves to ',
        h('code', {}, rename.to),
        '. These count as CoreAI. Rename the imports and remove the alias in one change.',
      ),
      h(
        'details',
        {},
        h(
          'summary',
          { class: 'f6 color-fg-muted' },
          `Show ${plural(rename.items.length, 'location')}`,
        ),
        h(
          'ul',
          { class: 'Details-list' },
          rename.items.map((item) => h('li', {}, h('code', {}, `${item.path}:${item.line}`))),
        ),
      ),
    ),
  );
}

function nextUp() {
  if (ui.workReview) return workReview(ui.workReview);
  const active = report.queue.filter((item) => !item.pass?.active);
  const passed = report.queue.filter((item) => item.pass?.active);
  const filtered = active.filter((item) => {
    const assessment = item.workAssessment;
    return (
      (ui.workTypeFilter === 'all' || item.workTypes.includes(ui.workTypeFilter)) &&
      (ui.workAttentionFilter === 'all' ||
        (assessment?.attention ?? 'unknown') === ui.workAttentionFilter) &&
      (ui.workComplexityFilter === 'all' ||
        (assessment?.complexity ?? 'unknown') === ui.workComplexityFilter)
    );
  });
  const attention = filtered.filter(
    (item) => item.isComponent && (needsAttention(item) || !readyToStart(item)),
  );
  const ready = filtered.filter((item) => !needsAttention(item) && readyToStart(item));
  const cleanup = filtered.filter((item) => item.isComponent === false);
  const noMatchingWork = active.length > 0 && filtered.length === 0;
  const clearWorkFilters = () => {
    ui.workTypeFilter = 'all';
    ui.workAttentionFilter = 'all';
    ui.workComplexityFilter = 'all';
    render();
  };
  const queueSection = (title, items, emptyMessage) =>
    h(
      'section',
      { class: 'Box', 'aria-label': title },
      h(
        'div',
        { class: 'Box-header' },
        h('h2', { class: 'Box-title' }, title),
        h('span', { class: 'Counter' }, items.length),
      ),
      items.length
        ? h(
            'ol',
            { class: 'Queue-list' },
            items.map((item, index) => h('li', {}, queueRow(item, index))),
          )
        : h('div', { class: 'Box-body color-fg-muted' }, emptyMessage),
    );
  return [
    renameTask(),
    h(
      'div',
      { class: 'Toolbar', 'aria-label': 'Filter migration work' },
      h(
        'select',
        {
          id: 'work-type-filter',
          class: 'FormControl-select',
          'aria-label': 'Filter by work type',
          onchange: (event) => {
            ui.workTypeFilter = event.target.value;
            render();
          },
        },
        [['all', 'All work types'], ...Object.entries(WORK_TYPE_TEXT)].map(([value, label]) =>
          h('option', { value, selected: ui.workTypeFilter === value }, label),
        ),
      ),
      h(
        'select',
        {
          id: 'work-attention-filter',
          class: 'FormControl-select',
          'aria-label': 'Filter by AI attention assessment',
          onchange: (event) => {
            ui.workAttentionFilter = event.target.value;
            render();
          },
        },
        [['all', 'All attention levels'], ...Object.entries(ATTENTION_TEXT)].map(([value, label]) =>
          h('option', { value, selected: ui.workAttentionFilter === value }, label),
        ),
      ),
      h(
        'select',
        {
          id: 'work-complexity-filter',
          class: 'FormControl-select',
          'aria-label': 'Filter by AI complexity assessment',
          onchange: (event) => {
            ui.workComplexityFilter = event.target.value;
            render();
          },
        },
        [['all', 'All complexity levels'], ...Object.entries(COMPLEXITY_TEXT)].map(
          ([value, label]) =>
            h('option', { value, selected: ui.workComplexityFilter === value }, label),
        ),
      ),
      h(
        'button',
        {
          class: 'btn btn-sm',
          type: 'button',
          onclick: requestWorkAssessment,
          disabled: report.freshness.code.stale,
          title: report.freshness.code.stale
            ? 'Refresh the scan before assessing work.'
            : undefined,
        },
        'Assess work with AI',
      ),
      h(
        'span',
        { class: 'f6 color-fg-muted', role: 'status' },
        `Showing ${filtered.length} of ${active.length} active work items. Unassessed values appear under Unknown.`,
      ),
    ),
    noMatchingWork
      ? h(
          'section',
          { class: 'Box', 'aria-label': 'No matching migration work' },
          h(
            'div',
            { class: 'Box-body' },
            h('p', { role: 'status' }, 'No work matches these filters.'),
            h(
              'button',
              { class: 'btn btn-sm', type: 'button', onclick: clearWorkFilters },
              'Clear filters',
            ),
          ),
        )
      : queueSection('Needs attention', attention, 'No items need follow-up.'),
    noMatchingWork
      ? null
      : queueSection('Ready to start', ready, 'No components are ready to start.'),
    cleanup.length && !noMatchingWork
      ? queueSection('Repository cleanup', cleanup, 'No repository-wide cleanup found.')
      : null,
    passed.length
      ? persistentDetails(
          'passed-work',
          { class: 'Box' },
          h('summary', { class: 'Box-body' }, `Passed recommendations (${passed.length})`),
          h(
            'ul',
            { class: 'Queue-list' },
            passed.map((item) => h('li', {}, queueRow(item))),
          ),
        )
      : null,
  ];
}

function prRow(pr) {
  return h(
    'div',
    { class: 'Box-row' },
    prState(pr),
    h(
      'div',
      { class: 'Box-row-main' },
      h(
        'a',
        {
          class: 'Box-row-title',
          href: pr.url,
          target: '_blank',
          rel: 'noreferrer',
          style: 'color:inherit',
        },
        pr.title ?? `#${pr.number}`,
      ),
      h(
        'div',
        { class: 'Box-row-meta' },
        h('span', {}, `#${pr.number}`),
        pr.author ? h('span', {}, `by ${pr.author}`) : null,
        pr.updatedAt ? h('span', {}, 'updated ', timeEl(pr.updatedAt)) : null,
        pr.checks
          ? h(
              'span',
              {},
              icon(
                pr.checks.state === 'failing'
                  ? 'x'
                  : pr.checks.state === 'passing'
                    ? 'check'
                    : 'dot',
                12,
              ),
              ' ',
              CHECK_TEXT[pr.checks.state],
            )
          : null,
        pr.review && pr.review !== 'NONE'
          ? h('span', {}, pr.review.replaceAll('_', ' ').toLowerCase())
          : null,
        pr.components?.length ? h('span', {}, `Covers ${pr.components.join(', ')}`) : null,
      ),
    ),
  );
}

function prSection(title, description, list, empty) {
  return [
    h(
      'div',
      { class: 'Subhead' },
      h(
        'h2',
        { class: 'Subhead-heading' },
        title,
        ' ',
        h('span', { class: 'Counter' }, list.length),
      ),
      h('span', { class: 'f6 color-fg-muted' }, description),
    ),
    h(
      'section',
      { class: 'Box', 'aria-label': title },
      list.length ? list.map(prRow) : h('div', { class: 'Box-body color-fg-muted' }, empty),
    ),
  ];
}

function pullRequests() {
  const prs = report.pullRequests;
  if (!report.freshness.prs.available && !report.freshness.prs.stale) {
    return blankslate(
      'PR status is unavailable',
      report.freshness.prs.error ?? 'Refresh to check pull requests with the GitHub CLI.',
    );
  }
  return [
    prSection(
      'In progress',
      'Open and draft PRs. These do not count as complete.',
      prs.inProgress,
      'No migration PRs are open.',
    ),
    prSection(
      'Closed without merging',
      'Work that may need to be picked up again.',
      prs.closedUnmerged,
      'None.',
    ),
    prSection(
      'Not linked to a component',
      `Labeled ${report.manifest.prLabel} but not listed in the manifest.`,
      prs.unlinked,
      'Every labeled PR is linked.',
    ),
    prSection(
      'Merged',
      'Completed migration PRs.',
      prs.merged.slice(-20).reverse(),
      'No merged migration PRs yet.',
    ),
  ];
}

function suggestionRow(suggestion) {
  const proposal = suggestion.proposal;
  const summary =
    suggestion.kind === 'mapping'
      ? `Replace ${proposal.customComponent} with CoreAI ${proposal.coreaiComponent}`
      : proposal.classification === 'likely-intentional'
        ? `Keep ${proposal.component} override at ${proposal.path}:${proposal.line} (no code change)`
        : `${proposal.component} at ${proposal.path}:${proposal.line} is ${proposal.classification.replace('likely-', 'likely ').replace('-', ' ')}`;
  return h(
    'div',
    { class: 'Box-row' },
    h(
      'div',
      { class: 'Box-row-main' },
      h(
        'div',
        { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center' },
        h('span', { class: 'Box-row-title' }, summary),
        h('span', { class: 'Label' }, `${suggestion.confidence} confidence`),
        suggestion.stale
          ? h('span', { class: 'Label Label--attention' }, 'Code changed since suggested')
          : null,
      ),
      h('p', { style: 'margin:4px 0 0' }, suggestion.rationale),
      h(
        'div',
        { class: 'Box-row-meta' },
        'Evidence: ',
        suggestion.evidence.map((item) => h('code', {}, `${item.path}:${item.line}`)),
        suggestion.model ? h('span', {}, `Model ${suggestion.model}`) : null,
        h('span', {}, 'Suggested ', timeEl(suggestion.createdAt)),
      ),
    ),
    h(
      'div',
      { class: 'Box-row-actions' },
      suggestion.kind === 'triage' && proposal.classification === 'needs-decision'
        ? null
        : h(
            'button',
            {
              class: 'btn btn-sm',
              type: 'button',
              onclick: () => decide(suggestion.id, 'approve'),
            },
            icon('check'),
            suggestion.kind === 'triage' && proposal.classification === 'likely-intentional'
              ? 'Approve exception'
              : 'Approve',
          ),
      h(
        'button',
        {
          class: 'btn btn-sm btn-danger',
          type: 'button',
          onclick: () => decide(suggestion.id, 'reject'),
        },
        suggestion.kind === 'triage' && proposal.classification === 'needs-decision'
          ? 'Dismiss'
          : 'Reject',
      ),
    ),
  );
}

function decisions() {
  const { suggestions, exceptions, mappings } = report.decisions;
  return [
    h(
      'section',
      { class: 'Box' },
      h(
        'div',
        { class: 'Box-header' },
        h('h2', { class: 'Box-title' }, 'Ask Copilot for suggestions'),
      ),
      h(
        'div',
        { class: 'Box-row' },
        h(
          'div',
          { class: 'Box-row-main' },
          h('div', { class: 'Box-row-title' }, 'Map custom components'),
          h(
            'div',
            { class: 'Box-row-meta' },
            'Find CoreAI components that can replace your own. Approved mappings count those uses as remaining work.',
          ),
        ),
        h(
          'button',
          {
            class: 'btn btn-sm',
            type: 'button',
            onclick: () => requestSuggestions('mapping'),
            disabled: !report.freshness.code.commit,
          },
          'Suggest mappings',
        ),
      ),
      h(
        'div',
        { class: 'Box-row' },
        h(
          'div',
          { class: 'Box-row-main' },
          h('div', { class: 'Box-row-title' }, 'Triage style overrides'),
          h(
            'div',
            { class: 'Box-row-meta' },
            `Classify custom className and style props on CoreAI components. ${report.totals.needsReview ? `${plural(report.totals.needsReview, 'component')} need review.` : 'Nothing needs review.'}`,
          ),
        ),
        h(
          'button',
          {
            class: 'btn btn-sm',
            type: 'button',
            onclick: () => requestSuggestions('triage'),
            disabled: !report.totals.needsReview,
          },
          'Triage overrides',
        ),
      ),
    ),
    h(
      'div',
      { class: 'Subhead' },
      h(
        'h2',
        { class: 'Subhead-heading' },
        'Pending suggestions ',
        h('span', { class: 'Counter' }, suggestions.pending.length),
      ),
      h(
        'span',
        { class: 'f6 color-fg-muted' },
        'Approving writes the decision to the migration manifest for review in a PR.',
      ),
    ),
    h(
      'section',
      { class: 'Box', 'aria-label': 'Pending suggestions' },
      suggestions.pending.length
        ? suggestions.pending.map(suggestionRow)
        : h('div', { class: 'Box-body color-fg-muted' }, 'No suggestions are waiting for review.'),
    ),
    h(
      'div',
      { class: 'Subhead' },
      h(
        'h2',
        { class: 'Subhead-heading' },
        'Approved exceptions ',
        h('span', { class: 'Counter' }, exceptions.length),
      ),
    ),
    h(
      'section',
      { class: 'Box', 'aria-label': 'Approved exceptions' },
      exceptions.length
        ? exceptions.map((exception) =>
            h(
              'div',
              { class: 'Box-row' },
              h(
                'div',
                { class: 'Box-row-main' },
                h(
                  'div',
                  { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
                  h('span', { class: 'Box-row-title' }, exception.component),
                  exception.overdue
                    ? h('span', { class: 'Label Label--danger' }, 'Review overdue')
                    : null,
                ),
                h('p', { style: 'margin:4px 0 0' }, exception.reason),
                h(
                  'div',
                  { class: 'Box-row-meta' },
                  exception.files.length
                    ? h('span', {}, exception.files.join(', '))
                    : h('span', {}, 'All files'),
                  exception.owner ? h('span', {}, `Owner ${exception.owner}`) : null,
                  exception.reviewBy ? h('span', {}, `Review by ${exception.reviewBy}`) : null,
                  exception.issue
                    ? h(
                        'a',
                        { href: exception.issue, target: '_blank', rel: 'noreferrer' },
                        'Issue',
                      )
                    : null,
                ),
              ),
            ),
          )
        : h(
            'div',
            { class: 'Box-body color-fg-muted' },
            'No exceptions. Product-specific differences you approve appear here with a review date.',
          ),
    ),
    h(
      'div',
      { class: 'Subhead' },
      h(
        'h2',
        { class: 'Subhead-heading' },
        'Component mappings ',
        h('span', { class: 'Counter' }, mappings.length),
      ),
    ),
    h(
      'section',
      { class: 'Box', 'aria-label': 'Component mappings' },
      mappings.length
        ? mappings.map((mapping) =>
            h(
              'div',
              { class: 'Box-row' },
              h(
                'div',
                { class: 'Box-row-main' },
                h('span', { class: 'Box-row-title' }, `${mapping.custom} → ${mapping.coreai}`),
                h(
                  'div',
                  { class: 'Box-row-meta' },
                  mapping.approvedBy ? h('span', {}, `Approved by ${mapping.approvedBy}`) : null,
                  mapping.approvedAt ? h('span', {}, mapping.approvedAt) : null,
                ),
              ),
            ),
          )
        : h(
            'div',
            { class: 'Box-body color-fg-muted' },
            'No custom components are mapped to CoreAI yet.',
          ),
    ),
    report.notAssessed.length
      ? [
          h(
            'div',
            { class: 'Subhead' },
            h(
              'h2',
              { class: 'Subhead-heading' },
              'Not assessed ',
              h('span', { class: 'Counter' }, report.notAssessed.length),
            ),
            h('span', { class: 'f6 color-fg-muted' }, 'These files are excluded from progress.'),
          ),
          h(
            'section',
            { class: 'Box' },
            report.notAssessed
              .slice(0, 50)
              .map((item) =>
                h(
                  'div',
                  { class: 'Box-row f6' },
                  h('code', {}, item.path),
                  h('span', { class: 'color-fg-muted' }, item.reason),
                ),
              ),
          ),
        ]
      : null,
  ];
}

function patternReviewButtons(location, pattern) {
  const reviewed = location.state === 'reviewed';
  return [
    pattern && ['review', 'audit'].includes(location.state) && location.name
      ? h(
          'button',
          {
            class: 'btn btn-sm',
            type: 'button',
            'aria-label': `Mark ${location.name} as reviewed for ${pattern.name}`,
            onclick: () => confirmPatternReview(pattern, location),
          },
          'Mark as reviewed',
        )
      : null,
    pattern && reviewed && location.name
      ? h(
          'button',
          {
            class: 'btn btn-sm btn-invisible',
            type: 'button',
            'aria-label': `Undo the ${pattern.name} review of ${location.name}`,
            onclick: () => savePatternReview(pattern, location, 'undo'),
          },
          'Undo',
        )
      : null,
  ];
}

function locationLabel(location) {
  if (location.state !== 'reviewed') return PATTERN_LOCATION[location.state];
  return location.decision === 'matches'
    ? ['Label--success', 'Reviewed: matches']
    : ['', 'Reviewed: not this pattern'];
}

function reviewedBy(location) {
  if (location.state !== 'reviewed') return null;
  const by = [location.reviewedBy, location.reviewedAt].filter(Boolean).join(', ');
  return location.note || by
    ? h(
        'span',
        { class: 'color-fg-muted f6' },
        [location.note, by && `Reviewed by ${by}`].filter(Boolean).join(' · '),
      )
    : null;
}

function patternLocationList(locations, pattern) {
  return h(
    'ul',
    { class: 'Details-list' },
    locations.map((location) => {
      const [style, text] = locationLabel(location);
      return h(
        'li',
        {},
        h('span', { class: `Label ${style}` }, text),
        h('code', {}, `${location.path}:${location.line}`),
        h('span', { class: 'color-fg-muted' }, location.label),
        reviewedBy(location),
        patternReviewButtons(location, pattern),
      );
    }),
  );
}

async function savePatternReview(pattern, location, decision, note) {
  try {
    report = await api('/api/patterns/review', {
      method: 'POST',
      body: { pattern: pattern.name, path: location.path, name: location.name, decision, note },
    });
    ui.notice =
      decision === 'undo'
        ? `Removed the review of ${location.name}. Commit ${report.manifest.path} to share it.`
        : `Saved the review of ${location.name} to ${report.manifest.path}. Commit it to share the decision with your team.`;
    ui.error = null;
    announce(ui.notice);
  } catch (error) {
    ui.error = error.message;
    announce(error.message);
  }
  render();
}

function confirmPatternReview(pattern, location) {
  let decision = 'matches';
  const note = h('input', {
    class: 'FormControl-input ReviewNote',
    type: 'text',
    id: 'pattern-review-note',
    placeholder: 'Optional, for example “Top bar only; no side navigation”',
  });
  const option = (value, title, help) =>
    h(
      'label',
      { class: 'ReviewOption' },
      h('input', {
        type: 'radio',
        name: 'pattern-review-decision',
        value,
        checked: value === decision,
        onchange: () => {
          decision = value;
        },
      }),
      h('span', {}, h('strong', {}, title), h('span', { class: 'color-fg-muted f6' }, help)),
    );
  openDialog(
    `Review ${location.name}`,
    [
      h(
        'p',
        {},
        location.state === 'audit'
          ? 'Found by a structural audit of the scanned code: '
          : 'Flagged for ',
        h('a', { href: pattern.url, target: '_blank', rel: 'noreferrer' }, pattern.name),
        location.state === 'audit' ? ': ' : ' because of its name or composition: ',
        h('code', {}, `${location.path}:${location.line}`),
        '.',
      ),
      h(
        'fieldset',
        { class: 'ReviewOptions' },
        h('legend', { class: 'f6 color-fg-muted' }, 'Decision'),
        option('matches', 'Matches the pattern', 'It already follows the CoreAI guidance.'),
        option(
          'not-this-pattern',
          'Not this pattern',
          'It isn’t an instance of this pattern, so there’s nothing to align.',
        ),
      ),
      h('label', { class: 'f6', for: 'pattern-review-note' }, 'Note'),
      note,
      h(
        'p',
        { class: 'color-fg-muted' },
        'The decision is saved to the manifest, so commit it to share it. It stays until you undo it; new code the scan finds is still flagged.',
      ),
    ],
    [
      h('button', { class: 'btn', type: 'button', onclick: closeDialog }, 'Cancel'),
      h(
        'button',
        {
          class: 'btn btn-primary',
          type: 'button',
          onclick: async (event) => {
            event.currentTarget.disabled = true;
            closeDialog();
            await savePatternReview(pattern, location, decision, note.value);
          },
        },
        'Save review',
      ),
    ],
  );
}

function confirmPatternAlignment(name) {
  const pattern = report.patterns.items.find((item) => item.name === name);
  if (!pattern) return;
  const code = report.freshness.code;
  const toAlign = pattern.locations.filter((location) =>
    ['mismatch', 'review'].includes(location.state),
  );
  const facts = [
    ['Mismatches', String(pattern.counts.mismatches)],
    ['To review', String(pattern.counts.candidates)],
    ['Check', pattern.checkDescription],
    ['Evidence', `Commit ${code.shortCommit} on ${code.ref}`],
  ];
  openDialog(
    `Align ${name} with CoreAI`,
    [
      h(
        'p',
        {},
        `Copilot creates a separate worktree session and branch, confirms which locations really are ${name} instances, then aligns them with the documented pattern.`,
      ),
      h(
        'dl',
        { class: 'Facts' },
        facts.map(([term, value]) => [h('dt', {}, term), h('dd', {}, value)]),
        h('dt', {}, 'Guidance'),
        h('dd', {}, h('a', { href: pattern.url, target: '_blank', rel: 'noreferrer' }, 'Open')),
      ),
      toAlign.length
        ? h(
            'details',
            { open: true },
            h(
              'summary',
              { class: 'f6 color-fg-muted' },
              `Show ${plural(toAlign.length, 'scanned location')}`,
            ),
            patternLocationList(toAlign),
          )
        : h(
            'p',
            { class: 'color-fg-muted' },
            'There is no automatic check for this pattern, so the session finds and lists implementations before editing.',
          ),
      h(
        'p',
        { class: 'color-fg-muted' },
        'Review items are name and composition matches, not confirmed instances. The session lists planned changes and asks before changing behavior or copy, and won’t open a pull request until you ask.',
      ),
    ],
    [
      h('button', { class: 'btn', type: 'button', onclick: closeDialog }, 'Cancel'),
      h(
        'button',
        {
          class: 'btn btn-primary',
          type: 'button',
          onclick: async (event) => {
            event.currentTarget.disabled = true;
            try {
              const result = await api('/api/patterns/align', {
                method: 'POST',
                body: { pattern: name },
              });
              report = result.report;
              ui.notice = result.message;
              ui.error = null;
              announce(result.message);
            } catch (error) {
              ui.error = error.message;
              announce(error.message);
            }
            closeDialog();
            render();
          },
        },
        'Start alignment',
      ),
    ],
  );
}

async function cancelPatternAlignment(name) {
  try {
    report = await api('/api/patterns/cancel', { method: 'POST', body: { pattern: name } });
    announce(`Cleared the alignment request for ${name}.`);
  } catch (error) {
    ui.error = error.message;
  }
  render();
}

function patternControl(pattern) {
  const { alignment } = pattern;
  if (alignment.pending) {
    return h(
      'div',
      { class: 'MigrationRequest' },
      h(
        'span',
        { class: 'Label Label--accent' },
        'Alignment requested ',
        timeEl(alignment.pending.requestedAt),
      ),
      h(
        'button',
        {
          class: 'btn btn-sm btn-invisible',
          type: 'button',
          'aria-label': `Clear the alignment request for ${pattern.name}`,
          title: 'Clear this request if the session was abandoned',
          onclick: () => cancelPatternAlignment(pattern.name),
        },
        'Clear',
      ),
    );
  }
  if (!alignment.canStart) return null;
  return h(
    'button',
    {
      class: 'btn btn-sm',
      type: 'button',
      'aria-label': `Align ${pattern.name} with CoreAI`,
      onclick: () => confirmPatternAlignment(pattern.name),
    },
    'Align to pattern',
  );
}

async function requestPatternAudit(pattern) {
  try {
    const result = await api('/api/patterns/audit', {
      method: 'POST',
      body: { pattern: pattern.name },
    });
    report = result.report;
    ui.notice = result.message;
    ui.error = null;
    announce(result.message);
  } catch (error) {
    ui.error = error.message;
    announce(error.message);
  }
  render();
}

async function cancelPatternAudit(pattern) {
  try {
    report = await api('/api/patterns/audit/cancel', {
      method: 'POST',
      body: { pattern: pattern.name },
    });
    announce(`Cleared the audit request for ${pattern.name}.`);
  } catch (error) {
    ui.error = error.message;
  }
  render();
}

function patternAuditControl(pattern) {
  if (pattern.audit.status === 'pending') {
    return h(
      'div',
      { class: 'MigrationRequest' },
      h(
        'span',
        { class: 'Label Label--accent' },
        'Audit requested ',
        timeEl(pattern.audit.requestedAt),
      ),
      h(
        'button',
        {
          class: 'btn btn-sm btn-invisible',
          type: 'button',
          'aria-label': `Clear the audit request for ${pattern.name}`,
          onclick: () => cancelPatternAudit(pattern),
        },
        'Clear',
      ),
    );
  }
  return h(
    'button',
    {
      class: 'btn btn-sm',
      type: 'button',
      disabled: report.freshness.code.stale,
      'aria-label': `Audit code for ${pattern.name}`,
      title: report.freshness.code.stale ? 'Refresh the scan before auditing.' : undefined,
      onclick: () => requestPatternAudit(pattern),
    },
    pattern.audit.status === 'complete' || pattern.audit.status === 'stale'
      ? 'Refresh audit'
      : 'Audit code',
  );
}

function persistentDetails(key, attrs, summary, ...content) {
  const { onToggle, ...elementAttrs } = attrs;
  return h(
    'details',
    {
      ...elementAttrs,
      open: ui.openDetails.has(key) || attrs.open,
      ontoggle: (event) => {
        if (event.currentTarget.open) ui.openDetails.add(key);
        else ui.openDetails.delete(key);
        onToggle?.(event);
      },
    },
    summary,
    ...content,
  );
}

function ratingLabel(rating, prefix) {
  const [style, text] = RATING[rating] ?? RATING['cant-judge'];
  return h('span', { class: `Label ${style}` }, `${prefix}: ${text}`);
}

function ratingCounts(ratings = {}) {
  return Object.keys(RATING)
    .filter((rating) => ratings[rating])
    .map((rating) => `${ratings[rating]} ${RATING[rating][1].toLowerCase()}`)
    .join(', ');
}

function patternAuditItems(pattern) {
  return h(
    'ul',
    { class: 'Details-list AuditFindings' },
    pattern.audit.items.map((item) => {
      const [style, text] = locationLabel(item);
      const { assessment } = item;
      const differences = assessment?.differences ?? [];
      return h(
        'li',
        { class: 'AuditFinding' },
        h(
          'div',
          { class: 'AuditFinding-head' },
          h('strong', {}, item.name),
          assessment
            ? ratingLabel(assessment.rating, 'AI rating')
            : h('span', { class: 'Label' }, 'No assessment; refresh the audit'),
          h('span', { class: `Label ${style}` }, text),
          h('code', {}, `${item.path}:${item.line}`),
          patternReviewButtons(item, pattern),
        ),
        h('p', { class: 'f6' }, item.summary),
        assessment ? h('p', { class: 'f6 color-fg-muted' }, assessment.rationale) : null,
        differences.length
          ? persistentDetails(
              `differences:${pattern.name}:${item.path}:${item.line}:${item.name}`,
              { class: 'AuditDifferences' },
              h(
                'summary',
                { class: 'f6 color-fg-muted' },
                `${plural(differences.length, 'difference')}`,
              ),
              h(
                'ul',
                { class: 'Details-list' },
                differences.map((difference) =>
                  h(
                    'li',
                    {},
                    h('span', { class: 'Label' }, AREA_TEXT[difference.area] ?? difference.area),
                    h('code', {}, `${difference.path}:${difference.line}`),
                    h(
                      'span',
                      { class: 'f6' },
                      h('span', { class: 'color-fg-muted' }, 'Template: '),
                      difference.template,
                      h('span', { class: 'color-fg-muted' }, ' · Portal: '),
                      difference.portal,
                    ),
                  ),
                ),
              ),
            )
          : null,
        reviewedBy(item),
      );
    }),
  );
}

function patternAuditResults(pattern) {
  if (pattern.audit.status === 'not-audited') return null;
  const items = pattern.audit.items;
  const counts = ratingCounts(pattern.audit.ratings);
  const summary =
    pattern.audit.status === 'pending'
      ? 'Structural audit in progress'
      : pattern.audit.status === 'stale'
        ? 'Structural audit is stale'
        : [
            `Structural audit · ${plural(items.length, 'instance')}${counts ? ` (${counts})` : ''} · `,
            timeEl(pattern.audit.checkedAt),
          ];
  return persistentDetails(
    `audit:${pattern.name}`,
    { class: 'PatternAudit' },
    h('summary', { class: 'f6 color-fg-muted' }, summary),
    pattern.audit.status === 'pending'
      ? h(
          'p',
          { class: 'color-fg-muted f6' },
          'Copilot is inspecting source files. Results are suggestions, not a complete guarantee.',
        )
      : pattern.audit.status === 'stale'
        ? h(
            'p',
            { class: 'color-fg-muted f6' },
            'The source code changed after this audit. Refresh the audit to review current results.',
          )
        : [
            pattern.audit.summary
              ? h(
                  'div',
                  { class: 'AuditSummary' },
                  h('strong', { class: 'f6' }, 'AI opinion from code'),
                  h('p', { class: 'f6' }, pattern.audit.summary),
                  h(
                    'p',
                    { class: 'f6 color-fg-muted' },
                    'Ratings are Copilot’s opinion from reading the code, not a visual check or a decision. Mark each finding as reviewed to record yours.',
                  ),
                )
              : null,
            items.length
              ? patternAuditItems(pattern)
              : h(
                  'p',
                  { class: 'color-fg-muted f6' },
                  'No instances were returned. This does not prove that the pattern is absent; compare with the reference and inspect the source.',
                ),
            items.length ? patternEvidenceSection(pattern) : null,
          ],
  );
}

function evidenceImageUrl(name, file) {
  const params = new URLSearchParams({ pattern: name, file, token });
  return `/api/patterns/evidence/image?${params}`;
}

async function startPatternEvidence(name, auth) {
  try {
    const result = await api('/api/patterns/evidence/start', {
      method: 'POST',
      body: { pattern: name, auth },
    });
    report = result.report;
    ui.notice = result.message;
    ui.error = null;
    announce(result.message);
  } catch (error) {
    ui.error = error.message;
    announce(error.message);
  }
  render();
}

async function cancelPatternEvidence(name) {
  try {
    report = await api('/api/patterns/evidence/cancel', {
      method: 'POST',
      body: { pattern: name },
    });
    announce(`Hid the pending screenshot status for ${name}. The session may still finish.`);
  } catch (error) {
    ui.error = error.message;
  }
  render();
}

function confirmPatternEvidence(pattern) {
  const needsAuth = !report.manifest.preview?.auth;
  const authSelect = h(
    'select',
    { class: 'FormControl-select', id: 'evidence-auth' },
    h('option', { value: 'fixtures' }, 'Use test fixtures and mock data'),
    h('option', { value: 'signed-in' }, 'Use my signed-in dev session'),
  );
  const count = Math.min(
    6,
    pattern.audit.items.filter(
      (item) => !(item.state === 'reviewed' && item.decision === 'not-this-pattern'),
    ).length,
  );
  openDialog(
    `Capture ${pattern.name} screenshots`,
    [
      h(
        'p',
        {},
        `Copilot starts a separate worktree session that runs the portal at commit ${report.freshness.code.shortCommit}, screenshots up to ${plural(count, 'audit finding')}${
          pattern.templatePreviewUrl ? ' next to the published template' : ''
        }, and gives a visual rating for each pair.`,
      ),
      h(
        'p',
        { class: 'color-fg-muted' },
        'It doesn’t change code, mark findings as reviewed, or attach screenshots anywhere. Findings it can’t reach are listed as skipped instead of replaced with another screen.',
      ),
      needsAuth
        ? [
            h('label', { class: 'f6', for: 'evidence-auth' }, 'How the app gets past sign-in'),
            authSelect,
            h(
              'p',
              { class: 'f6 color-fg-muted' },
              `Saved to the manifest’s preview settings for ${report.manifest.portal}, so it’s only asked once.`,
            ),
          ]
        : null,
    ],
    [
      h('button', { class: 'btn', type: 'button', onclick: closeDialog }, 'Cancel'),
      h(
        'button',
        {
          class: 'btn btn-primary',
          type: 'button',
          onclick: async (event) => {
            event.currentTarget.disabled = true;
            const auth = needsAuth ? authSelect.value : undefined;
            closeDialog();
            await startPatternEvidence(pattern.name, auth);
          },
        },
        'Capture screenshots',
      ),
    ],
  );
}

function evidenceImage(pattern, file, alt, caption) {
  return h(
    'figure',
    { class: 'Capture-side' },
    h(
      'a',
      {
        href: evidenceImageUrl(pattern.name, file),
        target: '_blank',
        rel: 'noreferrer',
        'aria-label': `View full-size ${alt}`,
      },
      h('img', { src: evidenceImageUrl(pattern.name, file), alt, loading: 'lazy' }),
    ),
    h(
      'figcaption',
      { class: 'f6 color-fg-muted' },
      caption,
      ' · ',
      h(
        'a',
        { href: evidenceImageUrl(pattern.name, file), download: file, class: 'f6' },
        'Download',
      ),
    ),
  );
}

function patternEvidenceSection(pattern) {
  const { evidence } = pattern;
  const heading = h('h3', { class: 'f5 EvidenceHeading' }, 'Screenshot evidence');
  if (evidence.pending) {
    return h(
      'div',
      { class: 'Evidence' },
      heading,
      h(
        'div',
        { class: 'Flash', role: 'status', 'aria-live': 'polite' },
        h(
          'div',
          { class: 'Flash-body' },
          'Capturing screenshots in a separate session, requested ',
          timeEl(evidence.request.requestedAt),
          '. They appear here when it finishes.',
        ),
        h(
          'button',
          {
            class: 'btn btn-sm',
            type: 'button',
            title: 'This hides the pending indicator but does not stop the separate session.',
            onclick: () => cancelPatternEvidence(pattern.name),
          },
          'Hide pending status',
        ),
      ),
    );
  }
  const result = evidence.result;
  const startButton = h(
    'button',
    {
      class: result?.status === 'ready' ? 'btn btn-sm' : 'btn btn-sm btn-primary',
      type: 'button',
      disabled: !evidence.canStart,
      title: evidence.canStart ? undefined : evidence.reasons.join(' '),
      'aria-label': `${result ? 'Capture again' : 'Capture screenshots'} for ${pattern.name}`,
      onclick: () => confirmPatternEvidence(pattern),
    },
    result ? 'Capture again' : 'Capture screenshots',
  );
  if (result?.status === 'ready') {
    const commit = result.commit ? result.commit.slice(0, 7) : 'unknown commit';
    return h(
      'div',
      { class: 'Evidence' },
      heading,
      h(
        'p',
        { class: 'f6 color-fg-muted' },
        `Captured ${plural(result.shots.length, 'finding')} at ${commit} `,
        timeEl(result.completedAt),
        '. Static screenshots for evidence, not a live preview.',
      ),
      evidence.stale
        ? h(
            'div',
            { class: 'Flash Flash--warn' },
            h(
              'div',
              { class: 'Flash-body' },
              'The code changed after these screenshots. Capture again before using them as evidence.',
            ),
          )
        : null,
      result.summary
        ? h(
            'div',
            { class: 'AuditSummary' },
            h('strong', { class: 'f6' }, 'AI opinion from screenshots'),
            h('p', { class: 'f6' }, result.summary),
          )
        : null,
      h(
        'ul',
        { class: 'Captures' },
        result.shots.map((shot) =>
          h(
            'li',
            { class: 'Capture' },
            h(
              'div',
              { class: 'Capture-title f6' },
              h('strong', {}, shot.item),
              shot.route ? h('code', {}, shot.route) : null,
              shot.visual ? ratingLabel(shot.visual.rating, 'Visual') : null,
            ),
            h(
              'div',
              { class: shot.template ? 'Capture-pair' : 'Capture-single' },
              evidenceImage(
                pattern,
                shot.portal,
                `${shot.item} in the portal`,
                `Portal${shot.page ? ` · ${shot.page}` : ''}`,
              ),
              shot.template
                ? evidenceImage(
                    pattern,
                    shot.template,
                    `Published ${pattern.name} template`,
                    'Published CoreAI template',
                  )
                : null,
            ),
            shot.visual?.notes ? h('p', { class: 'f6 color-fg-muted' }, shot.visual.notes) : null,
          ),
        ),
      ),
      result.skipped.length
        ? h(
            'ul',
            { class: 'Details-list' },
            result.skipped.map((item) =>
              h(
                'li',
                {},
                h('span', { class: 'Label' }, 'Not captured'),
                h('strong', { class: 'f6' }, item.item),
                h('span', { class: 'f6 color-fg-muted' }, item.reason),
              ),
            ),
          )
        : null,
      result.notes ? h('p', { class: 'f6 color-fg-muted' }, result.notes) : null,
      h('div', { class: 'Capture-actions' }, startButton),
    );
  }
  return h(
    'div',
    { class: 'Evidence' },
    heading,
    result?.status === 'failed'
      ? h(
          'div',
          { class: 'Flash Flash--warn' },
          h('div', { class: 'Flash-body' }, `The last capture didn’t finish: ${result.error}`),
        )
      : null,
    h(
      'p',
      { class: 'f6 color-fg-muted' },
      `Screenshot each finding in the running portal${
        pattern.templatePreviewUrl ? ' next to the published template' : ''
      }, with a visual rating to check the opinion from code.`,
    ),
    !evidence.canStart && evidence.reasons.length
      ? h('p', { class: 'f6 color-fg-muted' }, evidence.reasons.join(' '))
      : null,
    h('div', { class: 'Capture-actions' }, startButton),
  );
}

function patternTemplatePreview(pattern) {
  if (!pattern.templatePreviewUrl) return null;
  return persistentDetails(
    `reference:${pattern.name}`,
    { class: 'PatternReference' },
    h(
      'summary',
      { class: 'f6 color-fg-muted' },
      pattern.reference
        ? 'Open published CoreAI design reference'
        : 'View published CoreAI template',
    ),
    h(
      'p',
      { class: 'color-fg-muted f6' },
      pattern.reference
        ? 'This pattern is a design reference and does not have a runnable template preview.'
        : 'Live published template reference; this is not a screenshot of your portal.',
      ' ',
      h(
        'a',
        { href: pattern.templatePreviewUrl, target: '_blank', rel: 'noreferrer' },
        'Open in new tab',
      ),
    ),
    pattern.reference
      ? null
      : h('iframe', {
          src: pattern.templatePreviewUrl,
          title: `${pattern.name} published CoreAI template`,
          loading: 'lazy',
          referrerpolicy: 'no-referrer',
          sandbox: 'allow-scripts',
        }),
  );
}

function patternRow(pattern) {
  const focused =
    Boolean(ui.focusPattern) && patternKey(ui.focusPattern) === patternKey(pattern.name);
  const counts = [
    pattern.counts.mismatches
      ? `${pattern.counts.mismatches} mismatch${pattern.counts.mismatches === 1 ? '' : 'es'}`
      : null,
    pattern.counts.candidates ? `${pattern.counts.candidates} to review` : null,
    pattern.counts.matches ? `${pattern.counts.matches} matching` : null,
    pattern.counts.reviewed ? `${pattern.counts.reviewed} reviewed` : null,
  ].filter(Boolean);
  return h(
    'div',
    {
      class: `Box-row${focused ? ' ComponentRow--focused' : ''}`,
      'data-pattern-name': pattern.name,
      tabindex: focused ? '-1' : undefined,
    },
    h(
      'div',
      { class: 'Box-row-main' },
      h(
        'div',
        { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center' },
        h(
          'a',
          { class: 'Box-row-title', href: pattern.url, target: '_blank', rel: 'noreferrer' },
          pattern.name,
        ),
        h(
          'span',
          { class: `Label ${PATTERN_STATUS_STYLE[pattern.status] ?? ''}` },
          pattern.statusLabel,
        ),
        pattern.reference ? h('span', { class: 'Label' }, 'Figma reference') : null,
      ),
      pattern.summary ? h('div', { class: 'Box-row-meta' }, pattern.summary) : null,
      h(
        'div',
        { class: 'Box-row-meta' },
        [...counts, pattern.checkDescription].map((item) => h('span', {}, item)),
      ),
      pattern.locations.length
        ? h(
            'details',
            { style: 'margin-top:8px', open: focused },
            h(
              'summary',
              { class: 'f6 color-fg-muted' },
              `Show ${plural(pattern.locations.length, 'location')}`,
            ),
            patternLocationList(pattern.locations, pattern),
          )
        : null,
      patternAuditResults(pattern),
      patternTemplatePreview(pattern),
      !pattern.alignment.canStart && !pattern.alignment.pending && pattern.alignment.reasons.length
        ? h('div', { class: 'Box-row-meta' }, pattern.alignment.reasons.join(' '))
        : null,
    ),
    h('div', { class: 'Box-row-actions' }, patternAuditControl(pattern), patternControl(pattern)),
  );
}

function patternsView() {
  const { source, items } = report.patterns;
  const sourceText =
    source.from === 'llms.txt'
      ? [
          'Patterns from the published ',
          h('code', {}, 'llms.txt'),
          ', checked ',
          timeEl(source.checkedAt),
          '.',
        ]
      : [
          'Showing the bundled pattern list because the published ',
          h('code', {}, 'llms.txt'),
          ' hasn’t been read yet.',
        ];
  return [
    h(
      'div',
      { class: 'Subhead' },
      h('h2', { class: 'Subhead-heading' }, 'Design-system patterns'),
      h('span', { class: 'f6 color-fg-muted' }, sourceText),
    ),
    source.error
      ? h(
          'div',
          { class: 'Flash Flash--warn' },
          icon('alert'),
          h(
            'div',
            { class: 'Flash-body' },
            `The latest pattern list check failed: ${source.error}`,
          ),
        )
      : null,
    h(
      'p',
      { class: 'color-fg-muted f6' },
      'Static matches are limited. Run a structural audit to find likely instances by implementation, then review each result. Audits are suggestions, not proof of completeness. Compare them with the published template before aligning.',
    ),
    h('section', { class: 'Box', 'aria-label': 'Patterns' }, items.map(patternRow)),
  ];
}

function panelContent() {
  switch (ui.tab) {
    case 'components':
      return components();
    case 'patterns':
      return patternsView();
    case 'next':
      return nextUp();
    case 'prs':
      return pullRequests();
    case 'decisions':
      return decisions();
    default:
      return overview();
  }
}

function renderPanel() {
  const panel = document.getElementById('panel');
  if (!panel || !report) return;
  const active = document.activeElement;
  const restoreSearch = active?.type === 'search';
  panel.replaceChildren(...[panelContent()].flat(Infinity).filter(Boolean));
  if (ui.focusComponentsPending && ui.tab === 'components') {
    panel.querySelector('#components-heading')?.focus({ preventScroll: true });
    ui.focusComponentsPending = false;
  }
  if (ui.focusPending && ui.tab === 'components') {
    const row = [...panel.querySelectorAll('[data-component-name]')].find(
      (item) =>
        item.dataset.componentName.toLowerCase() === ui.focusComponent.toLowerCase() ||
        item.classList.contains('ComponentRow--focused'),
    );
    if (row) {
      row.scrollIntoView({ block: 'center' });
      row.focus({ preventScroll: true });
    }
    if (row || report.components.length) ui.focusPending = false;
  }
  if (ui.focusPatternPending && ui.tab === 'patterns') {
    const row = [...panel.querySelectorAll('[data-pattern-name]')].find(
      (item) => patternKey(item.dataset.patternName) === patternKey(ui.focusPattern),
    );
    if (row) {
      row.scrollIntoView({ block: 'center' });
      row.focus({ preventScroll: true });
    } else {
      ui.notice = `${ui.focusPattern} isn’t in the documented pattern list.`;
      queueMicrotask(render);
    }
    ui.focusPatternPending = false;
  }
  if (restoreSearch) {
    const input = panel.querySelector('input[type="search"]');
    input?.focus();
    input?.setSelectionRange(input.value.length, input.value.length);
  }
}

function render() {
  const focusedId = document.activeElement?.id;
  const children = [header(), ...banners()];
  if (report) {
    children.push(
      tabs(),
      h('div', { id: 'panel', role: 'tabpanel', 'aria-labelledby': `tab-${ui.tab}` }),
    );
  }
  app.replaceChildren(...children);
  renderPanel();
  if (focusedId) document.getElementById(focusedId)?.focus();
}

const events = new EventSource(`/api/events?token=${encodeURIComponent(token)}`);
events.onmessage = (message) => {
  const event = JSON.parse(message.data);
  if (event.type === 'changed' && !ui.refreshing) load();
};

// Capture sessions write results to disk, so check for them while one is running.
setInterval(() => {
  const pending =
    Object.values(report?.captures ?? {}).some((capture) => capture.pending) ||
    Object.values(report?.componentEvidence ?? {}).some((capture) => capture.pending) ||
    Boolean(report?.patterns?.items.some((pattern) => pattern.evidence?.pending));
  if (pending && !ui.refreshing) load();
}, 15000);

await load();
refresh();
