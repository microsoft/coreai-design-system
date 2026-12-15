// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

const token = document.querySelector('meta[name="dashboard-token"]').content;
const app = document.getElementById('app');
const dialog = document.getElementById('dialog');
const announcer = document.getElementById('announcer');
const focusComponent = new URL(location.href).searchParams.get('component');

let report = null;
let busy = false;
let error = '';
let notice = '';
const expanded = new Set();

const plural = (count, word, many = `${word}s`) => `${count} ${count === 1 ? word : many}`;
const TYPE = {
  fluent: { title: 'Still using Fluent', unit: 'use' },
  override: { title: 'Style overrides', unit: 'override' },
};

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false || value === null) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === undefined || child === null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

async function api(pathname, body) {
  const response = await fetch(pathname, {
    method: body ? 'POST' : 'GET',
    headers: { 'X-Dashboard-Token': token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = response.headers.get('Content-Type')?.includes('json')
    ? await response.json()
    : await response.text();
  if (!response.ok) throw new Error(data.error ?? `Request failed (${response.status}).`);
  return data;
}

function announce(message) {
  announcer.textContent = '';
  setTimeout(() => (announcer.textContent = message), 50);
}

function timeAgo(iso) {
  if (!iso) return 'never';
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return plural(hours, 'hour') + ' ago';
  return new Date(iso).toLocaleDateString();
}

async function load() {
  try {
    report = await api('/api/state');
    error = '';
  } catch (err) {
    error = err.message;
  }
  render();
}

async function refresh() {
  if (busy) return;
  busy = true;
  notice = '';
  render();
  try {
    report = await api('/api/refresh', {});
    error = '';
    announce('Scan complete.');
  } catch (err) {
    error = err.message;
  } finally {
    busy = false;
    render();
  }
}

async function copyReport() {
  try {
    await navigator.clipboard.writeText(await api('/api/report.md'));
    notice = 'Copied a Markdown summary.';
  } catch (err) {
    error = `Couldn't copy the summary: ${err.message}`;
  }
  render();
}

function locationKey(item) {
  return `${item.type}:${item.name}`;
}

function openDialog(content) {
  dialog.replaceChildren(content);
  dialog.showModal();
  dialog.querySelector('textarea, .btn-primary')?.focus();
}

function closeDialog() {
  dialog.close();
}

function ignoreDialog(row) {
  const reason = h('textarea', {
    id: 'ignore-reason',
    class: 'form-control',
    rows: 3,
    maxlength: 500,
    required: true,
  });
  const status = h('p', { class: 'form-error', role: 'alert' });
  const updatedEvidence = Boolean(row.resurfaced);
  const submit = async (event) => {
    event.preventDefault();
    if (!reason.value.trim()) {
      status.textContent = 'Enter a reason so your team knows why.';
      reason.focus();
      return;
    }
    try {
      report = await api('/api/ignore', {
        component: row.name,
        type: row.type,
        reason: reason.value,
      });
      closeDialog();
      notice = `Ignored ${row.name}. Commit .github/coreai-migration.json to share it.`;
      render();
    } catch (err) {
      status.textContent = err.message;
    }
  };
  openDialog(
    h(
      'form',
      { class: 'Overlay-body', onSubmit: submit },
      h(
        'h2',
        { id: 'dialog-title' },
        `Ignore ${row.name} ${row.type === 'fluent' ? 'Fluent imports' : 'style overrides'}`,
      ),
      h(
        'p',
        { class: 'color-fg-muted' },
        updatedEvidence
          ? 'Save a current reason to ignore these findings again. This replaces the previous note and records the updated source evidence.'
          : 'It moves to Ignored and stops counting. The reason is saved in .github/coreai-migration.json so your team sees it. You can restore it anytime.',
      ),
      updatedEvidence
        ? h('p', { class: 'Row-reason' }, `Previous reason: “${row.resurfaced.reason}”`)
        : null,
      h('label', { for: 'ignore-reason' }, 'Reason'),
      reason,
      status,
      h(
        'div',
        { class: 'Overlay-footer' },
        h('button', { type: 'button', class: 'btn', onClick: closeDialog }, 'Cancel'),
        h('button', { type: 'submit', class: 'btn btn-primary' }, 'Ignore'),
      ),
    ),
  );
}

function auditDialog(row) {
  const status = h('p', { class: 'form-error', role: 'alert' });
  const start = async (event) => {
    event.preventDefault();
    const button = event.submitter;
    if (button) button.disabled = true;
    try {
      const result = await api('/api/audit', { component: row.name, type: row.type });
      closeDialog();
      notice = result.message;
      render();
    } catch (err) {
      status.textContent = err.message;
      if (button) button.disabled = false;
    }
  };
  const what =
    row.type === 'fluent'
      ? `review Fluent imports in ${plural(row.files, 'file')}`
      : `review ${plural(row.count, 'style override')}`;
  openDialog(
    h(
      'form',
      { class: 'Overlay-body', onSubmit: start },
      h('h2', { id: 'dialog-title' }, `Audit ${row.name}`),
      h(
        'p',
        {},
        `Copilot will ${what} in a separate chat, show the current screen where it can, and ask you to decide on each finding. It changes code only for findings you mark Fix now.`,
      ),
      status,
      h(
        'div',
        { class: 'Overlay-footer' },
        h('button', { type: 'button', class: 'btn', onClick: closeDialog }, 'Cancel'),
        h('button', { type: 'submit', class: 'btn btn-primary' }, 'Start audit'),
      ),
    ),
  );
}

async function restore(row) {
  try {
    report = await api('/api/restore', { component: row.name, type: row.type });
    notice = row.resurfaced
      ? `Cleared the previous ignore note for ${row.name}. The finding remains active.`
      : `Restored ${row.name}.`;
  } catch (err) {
    error = err.message;
  }
  render();
}

function prBadges(row) {
  return row.prs.map((pr) =>
    h(
      'a',
      { class: 'Label', href: pr.url, target: '_blank', rel: 'noreferrer', title: pr.title },
      `#${pr.number} ${pr.status === 'draft' ? 'draft' : 'open'}`,
    ),
  );
}

function fileGroups(locations) {
  const groups = new Map();
  for (const item of locations) {
    if (!groups.has(item.path)) groups.set(item.path, []);
    groups.get(item.path).push(item);
  }
  return [...groups].map(([path, items]) => {
    const slash = path.lastIndexOf('/');
    return { path, dir: path.slice(0, slash + 1), file: path.slice(slash + 1), items };
  });
}

function locationsView(row, panelId) {
  const truncated = row.count > row.locations.length;
  return h(
    'ul',
    { id: panelId, class: 'Locations' },
    fileGroups(row.locations).map((group) => {
      // Fluent rows usually share one source, so only name it when it isn't Fluent UI v9.
      const sources = [...new Set(group.items.map((item) => item.label))].filter(
        (label) => label !== 'Fluent UI v9',
      );
      return h(
        'li',
        { class: 'Locations-file', title: group.path },
        h(
          'span',
          {},
          h('span', { class: 'Locations-dir' }, group.dir),
          h('strong', {}, group.file),
        ),
        row.type === 'fluent'
          ? h(
              'span',
              { class: 'Locations-lines' },
              `${group.items.length === 1 ? 'Line' : 'Lines'} ${group.items.map((item) => item.line).join(', ')}`,
              sources.length ? ` · ${sources.join(', ')}` : '',
            )
          : h(
              'ul',
              { class: 'Locations-overrides' },
              group.items.map((item) =>
                h(
                  'li',
                  {},
                  h('span', { class: 'Locations-line' }, `Line ${item.line}`),
                  h('code', {}, item.label),
                ),
              ),
            ),
      );
    }),
    truncated
      ? h(
          'li',
          { class: 'color-fg-muted' },
          `Showing the first ${row.locations.length} of ${row.count}.`,
        )
      : null,
  );
}

function rowView(row) {
  const key = locationKey(row);
  const isOpen = expanded.has(key);
  const panelId = `locations-${row.type}-${row.name}`.replace(/[^\w-]/g, '-');
  const toggle = () => {
    if (isOpen) expanded.delete(key);
    else expanded.add(key);
    render();
    document.getElementById(`toggle-${panelId}`)?.focus();
  };
  return h(
    'li',
    { class: 'Row', 'data-component': row.name },
    h(
      'div',
      { class: 'Row-main' },
      h(
        'button',
        {
          id: `toggle-${panelId}`,
          class: 'Row-toggle',
          'aria-expanded': String(isOpen),
          'aria-controls': panelId,
          onClick: toggle,
        },
        h('span', { class: 'Row-chevron', 'aria-hidden': 'true' }, isOpen ? '▾' : '▸'),
        h('span', { class: 'Row-name' }, row.name),
        row.parts.length ? h('span', { class: 'Row-parts' }, `+ ${row.parts.join(', ')}`) : null,
      ),
      h(
        'span',
        { class: 'Row-meta' },
        `${plural(row.count, TYPE[row.type].unit)} · ${plural(row.files, 'file')}`,
      ),
      h('span', { class: 'Row-prs' }, prBadges(row)),
      h(
        'span',
        { class: 'Row-actions' },
        row.ignored
          ? h('button', { class: 'btn btn-sm', onClick: () => restore(row) }, 'Restore')
          : [
              h(
                'button',
                {
                  class: 'btn btn-sm',
                  disabled: report.freshness.code.stale || undefined,
                  title: report.freshness.code.stale ? 'Refresh the scan first.' : undefined,
                  onClick: () => auditDialog(row),
                },
                'Audit with Copilot',
              ),
              h(
                'button',
                { class: 'btn btn-sm btn-invisible', onClick: () => ignoreDialog(row) },
                row.resurfaced ? 'Review ignore' : 'Ignore',
              ),
              row.resurfaced
                ? h(
                    'button',
                    {
                      class: 'btn btn-sm btn-invisible',
                      onClick: () => restore(row),
                    },
                    'Clear old note',
                  )
                : null,
            ],
      ),
    ),
    row.resurfaced
      ? h(
          'p',
          { class: 'Row-reason Flash Flash--warn', role: 'status' },
          row.resurfaced.baselineMissing
            ? `Previously ignored: “${row.resurfaced.reason}”. No evidence baseline was saved, so review whether the decision still applies.`
            : `Evidence changed since this was ignored${row.resurfaced.changedFiles.length ? ` in ${row.resurfaced.changedFiles.slice(0, 3).join(', ')}${row.resurfaced.changedFiles.length > 3 ? ` and ${row.resurfaced.changedFiles.length - 3} more` : ''}` : ''}. Previous reason: “${row.resurfaced.reason}”.`,
        )
      : null,
    row.ignored
      ? h(
          'p',
          { class: 'Row-reason' },
          `“${row.ignored.reason}”`,
          row.ignored.by
            ? ` — ${row.ignored.by}${row.ignored.date ? `, ${row.ignored.date}` : ''}`
            : '',
        )
      : null,
    isOpen ? locationsView(row, panelId) : null,
  );
}

function section(type, rows, description, empty) {
  return h(
    'section',
    { class: 'Section', 'aria-labelledby': `heading-${type}` },
    h(
      'h2',
      { id: `heading-${type}` },
      TYPE[type].title,
      h('span', { class: 'Counter' }, rows.length),
    ),
    h('p', { class: 'color-fg-muted' }, description),
    rows.length ? h('ul', { class: 'Rows' }, rows.map(rowView)) : h('p', { class: 'Blank' }, empty),
  );
}

function summaryCard(type, components, count) {
  return h(
    'a',
    {
      class: `Summary ${components ? 'Summary--attention' : 'Summary--clear'}`,
      href: `#heading-${type}`,
    },
    h('span', { class: 'Summary-value' }, components),
    h('span', { class: 'Summary-label' }, TYPE[type].title),
    h(
      'span',
      { class: 'Summary-detail' },
      components
        ? `${plural(components, 'component')} · ${plural(count, TYPE[type].unit)}`
        : 'None found',
    ),
  );
}

function render() {
  const scrollY = window.scrollY;
  if (!report) {
    app.replaceChildren(
      error
        ? h('div', { class: 'Flash Flash--error', role: 'alert' }, error)
        : h('p', { class: 'color-fg-muted' }, 'Loading…'),
    );
    return;
  }
  const { totals, freshness } = report;
  const code = freshness.code;
  const scanned = code.commit
    ? [
        `Scanned ${code.shortCommit} on ${code.ref}`,
        timeAgo(code.scannedAt),
        plural(code.filesScanned, 'file'),
        report.coreaiVersions.length
          ? `CoreAI ${report.coreaiVersions.join(', ')}`
          : 'CoreAI not installed',
      ].join(' · ')
    : 'Not scanned yet.';
  const allClear = code.commit && !totals.fluentComponents && !totals.overrideComponents;

  const content = [
    h(
      'header',
      { class: 'Header' },
      h(
        'div',
        {},
        h('h1', {}, `CoreAI status: ${report.manifest.portal}`),
        h('p', { class: 'color-fg-muted f6' }, scanned),
      ),
      h(
        'div',
        { class: 'Header-actions' },
        h(
          'button',
          { class: 'btn', onClick: copyReport, disabled: !code.commit || undefined },
          'Copy summary',
        ),
        h(
          'button',
          {
            class: 'btn btn-primary',
            onClick: refresh,
            disabled: busy || undefined,
            'aria-busy': String(busy),
          },
          busy ? 'Scanning…' : 'Refresh',
        ),
      ),
    ),
    error ? h('div', { class: 'Flash Flash--error', role: 'alert' }, error) : null,
    notice ? h('div', { class: 'Flash', role: 'status' }, notice) : null,
    code.stale && code.commit
      ? h(
          'div',
          { class: 'Flash Flash--warn' },
          `The last scan failed, so these results may be out of date. ${code.error ?? ''}`,
        )
      : null,
    report.warnings.length
      ? h(
          'div',
          { class: 'Flash Flash--warn' },
          h(
            'ul',
            {},
            report.warnings.map((warning) => h('li', {}, warning)),
          ),
        )
      : null,
    code.commit
      ? h(
          'div',
          { class: 'Summaries' },
          summaryCard('fluent', totals.fluentComponents, totals.fluentUses),
          summaryCard('override', totals.overrideComponents, totals.overrides),
        )
      : null,
    code.commit
      ? h(
          'p',
          { class: 'color-fg-muted f6' },
          `${totals.percentCoreai}% of component uses come from CoreAI.`,
          totals.openPrs ? ` ${plural(totals.openPrs, 'migration PR')} open.` : '',
        )
      : null,
    allClear
      ? h(
          'div',
          { class: 'Flash Flash--success' },
          'All clear. Every component comes from CoreAI, with no style overrides.',
        )
      : null,
    code.commit
      ? section(
          'fluent',
          report.fluent,
          'These import from Fluent UI instead of @coreai-ds/react-components. Switching the import is usually enough, but check for visual differences.',
          'None. Every component comes from CoreAI.',
        )
      : null,
    code.commit
      ? section(
          'override',
          report.overrides,
          'These change how a component looks with className, style, or Fluent’s internal .fui-* classes. Some are intentional; others repeat what CoreAI already does.',
          'None found.',
        )
      : null,
    report.ignored.length
      ? h(
          'details',
          { class: 'Section' },
          h(
            'summary',
            {},
            h('h2', {}, 'Ignored', h('span', { class: 'Counter' }, report.ignored.length)),
          ),
          h('ul', { class: 'Rows' }, report.ignored.map(rowView)),
        )
      : null,
    totals.notAssessed
      ? h(
          'p',
          { class: 'color-fg-muted f6' },
          `${plural(totals.notAssessed, 'file')} couldn't be scanned.`,
        )
      : null,
  ];
  app.replaceChildren(...content.filter(Boolean));
  window.scrollTo(0, scrollY);
}

dialog.addEventListener('click', (event) => {
  if (event.target === dialog) closeDialog();
});

const events = new EventSource(`/api/events?token=${encodeURIComponent(token)}`);
events.addEventListener('message', (event) => {
  const data = JSON.parse(event.data);
  if (data.type === 'changed' && !busy) load();
});

await load();
if (focusComponent && report) {
  const wanted = focusComponent.toLowerCase();
  const match = [...report.fluent, ...report.overrides].find(
    (row) =>
      row.name.toLowerCase() === wanted || row.parts.some((part) => part.toLowerCase() === wanted),
  );
  if (match) {
    for (const row of [...report.fluent, ...report.overrides]) {
      if (row.name === match.name) expanded.add(locationKey(row));
    }
    render();
    document.querySelector(`[data-component="${CSS.escape(match.name)}"]`)?.scrollIntoView();
  }
}
if (report) refresh();
