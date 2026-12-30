// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { readReferencePages } from '../scripts/ReadReferencePages.mjs';
import { readSourceCatalog, storyRoot, referencePageName } from '../scripts/sources/Catalog.mjs';
import { serveReferenceProof } from '../scripts/ServeDocsite.mjs';
import { layoutAnatomy } from '../src/reference-proof/AnatomyLayout.mjs';
import {
  normalizeBase,
  escapeHtml,
  codeFence,
  normalizeSource,
  assertSimpleStory,
  accountForStories,
  pageMarkdown,
  exampleHeadingHtml,
  componentPageGuidanceHtml,
  anatomyHtml,
  scopeExampleIds,
  initialThemeStyles,
  searchableGuidance,
  shell,
  paginationHtml,
  addRelatedSections,
} from '../scripts/BuildDocsite.mjs';

test('page pagination links neighbors under the base path and keeps next on the right', () => {
  const first = paginationHtml(
    undefined,
    { path: '/overview/Faq/', title: 'FAQ & help' },
    '/docs/',
  );
  assert.match(first, /reference-pagination__spacer.*rel="next" href="\/docs\/overview\/Faq\/"/);
  assert.ok(first.includes('FAQ &amp; help'));
  assert.doesNotMatch(first, /rel="prev"/);
  assert.equal(paginationHtml(undefined, undefined, '/'), '');
});

test('page shells use the real favicon at the deployment root on home and nested routes', () => {
  for (const basePath of ['/', '/coreai-design-system/']) {
    for (const route of ['', 'components/Button/', 'foundations/Spacing/']) {
      const html = shell(
        'Example',
        '<h1>Example</h1>',
        {
          basePath,
          documentation: { lastUpdated: '2026-11-17T00:00:00Z' },
          versions: {
            '@coreai-ds/react-components': '0.12.0',
            '@fluentui/react-components': '9.74.9',
          },
        },
        { initialThemeStyles: '', initialThemeScript: '', css: [], entry: 'assets/main.js' },
        '',
        '[]',
        route,
      );
      assert.ok(
        html.includes(
          `<link rel="icon" href="${basePath}assets/favicon.svg" type="image/svg+xml">`,
        ),
      );
      assert.doesNotMatch(html, /href="data:,"/);
    }
  }
});

test('search indexes readable Markdown guidance without source code or link destinations', () => {
  assert.equal(
    searchableGuidance(
      '# Button\n\nAn **important** action.\n\n[Field guidance](./Field.md).\n\n```tsx\nsecretSource();\n```\n\n<div>Raw HTML</div>',
    ),
    'Button An important action. Field guidance.',
  );
  assert.equal(
    searchableGuidance(
      '- First item.\n- Second item.\n\n| Token | Use |\n| --- | --- |\n| Color | Text |',
    ),
    'First item. Second item. Token Use Color Text',
  );
});

test('HTML advertises exact Markdown and agent discovery before page content at both deployment bases', () => {
  for (const basePath of ['/', '/coreai-design-system/']) {
    for (const route of ['', 'components/DataGrid', 'guides/Package']) {
      const markdownPath = route ? `${route}.md` : 'index.md';
      const html = shell(
        'Documentation',
        '<h1>Page content</h1>',
        {
          basePath,
          documentation: { lastUpdated: '2026-11-17T18:00:00.000Z' },
          versions: {
            '@coreai-ds/react-components': '0.12.0',
            '@fluentui/react-components': '9.74.9',
          },
        },
        { css: [], entry: 'assets/Main.js', initialThemeStyles: '', initialThemeScript: '' },
        '',
        '[]',
        route ? `${route}/` : '',
        markdownPath,
      );
      assert.ok(
        html.includes(
          `<link rel="alternate" type="text/markdown" href="${basePath}${markdownPath}">`,
        ),
      );
      const notice = html.match(
        /<p class="reference-agent-discovery sr-only" data-agent-discovery>[\s\S]*?<\/p>/,
      )?.[0];
      assert.ok(notice, 'Ordinary page text exposes discovery without a menu or JavaScript.');
      assert.ok(
        notice.includes(
          `<a data-agent-markdown href="${basePath}${markdownPath}">Read this page as Markdown</a>`,
        ),
      );
      assert.ok(notice.includes(`<a href="${basePath}llms.txt">browse the agent index</a>`));
      assert.ok(html.indexOf(notice) < html.indexOf('<h1>Page content</h1>'));
      assert.doesNotMatch(notice, /aria-hidden|hidden=|inert/);
      assert.ok(html.includes(`<a href="${basePath}${markdownPath}">Open page as Markdown</a>`));
      assert.ok(html.includes('<footer class="reference-footer">'));
      assert.ok(
        html.includes('<time datetime="2026-11-17T18:00:00.000Z">2026-11-17T18:00:00.000Z</time>'),
      );
      assert.ok(html.includes(`<a href="${basePath}overview/Changelog/">Site updates</a>`));
      assert.doesNotMatch(html, /Docs\/skill|undefined/);
    }
  }
});

test('component guidance links use published routes, section anchors and the deployment base', () => {
  const html = componentPageGuidanceHtml(
    {
      id: 'field',
      title: 'Field',
      summary: 'Form guidance.',
      route: 'components/Field',
      guidance:
        '# Field\n\nForm guidance.\n\n## Forms\n\n[Dropdown](./dropdown.md) and [Forms in dialogs](./dialog.md#forms-in-dialogs).',
      resources: [],
    },
    {
      basePath: '/repo/',
      pages: [{ route: 'components/Dropdown' }, { route: 'components/Dialog' }],
    },
  );
  assert.match(html, /href="\/repo\/components\/Dropdown\/"/);
  assert.match(html, /href="\/repo\/components\/Dialog\/#guidance-forms-in-dialogs"/);
  assert.doesNotMatch(html, /href="[^"]*\.md#forms-in-dialogs"/);
});

test('initial paint uses the active CoreAI tokens, including referenced token aliases', () => {
  const light = {
    colorNeutralForeground1: '#102030',
    colorNeutralForeground2: '#304050',
    colorNeutralForeground3: '#506070',
    colorNeutralBackground1: '#f0f1f2',
    colorNeutralBackground4: '#e0e1e2',
    colorNeutralBackground6: '#c0c1c2',
    colorNeutralStrokeSubtle: 'var(--colorNeutralBackground4)',
    colorBrandBackground: '#501090',
  };
  const dark = {
    ...light,
    colorNeutralForeground1: '#f0e0d0',
    colorNeutralForeground2: '#d0c0b0',
    colorNeutralForeground3: '#a09080',
    colorNeutralBackground1: '#202122',
    colorNeutralBackground4: '#101112',
    colorNeutralBackground6: '#000102',
  };
  const styles = initialThemeStyles(
    { coreai: { light, dark } },
    'h1{color:var(--colorNeutralForeground1)}main{border-color:var(--colorNeutralStrokeSubtle);color:var(--mf-text-low)}',
  );
  assert.match(styles, /:root\{[^}]*--colorNeutralForeground1:#102030/);
  assert.match(styles, /:root\{[^}]*--colorNeutralForeground2:#304050/);
  assert.match(styles, /:root\{[^}]*--colorNeutralForeground3:#506070/);
  assert.match(styles, /:root\{[^}]*--colorNeutralBackground4:#e0e1e2/);
  assert.match(styles, /:root\[data-theme="dark"\]\{[^}]*--colorNeutralForeground2:#d0c0b0/);
  assert.match(styles, /:root\[data-theme="dark"\]\{[^}]*--colorNeutralForeground3:#a09080/);
  assert.match(styles, /:root\[data-theme="dark"\]\{[^}]*--colorNeutralBackground4:#101112/);
  assert.match(styles, /background:var\(--colorNeutralBackground1\)/);
  assert.match(styles, /background:var\(--colorNeutralBackground6\)/);
  assert.match(styles, /color:var\(--colorNeutralForeground3\)/);
  assert.match(styles, /@media\(prefers-color-scheme:dark\)\{:root:not\(\[data-theme\]\)/);
  assert.doesNotMatch(styles, /--mf-text-low:|--colorBrandBackground:/);
});

test('initial paint includes each brand in both color modes and the system fallback', () => {
  const themes = Object.fromEntries(
    ['coreai', 'azure'].map((brand) => [
      brand,
      Object.fromEntries(
        ['light', 'dark'].map((mode) => [
          mode,
          {
            colorBrandBackground: `${brand}-${mode}`,
            colorNeutralBackground1: 'neutral-light',
            colorNeutralBackground6: 'neutral-dark',
            colorNeutralForeground2: 'neutral-text',
            colorNeutralForeground3: 'neutral-body',
          },
        ]),
      ),
    ]),
  );
  const styles = initialThemeStyles(themes, 'button{background:var(--colorBrandBackground)}');
  for (const brand of ['coreai', 'azure']) {
    const root = brand === 'coreai' ? ':root' : ':root[data-brand="azure"]';
    const rules = [
      [root, 'light'],
      [`${root}[data-theme="dark"]`, 'dark'],
      [`@media(prefers-color-scheme:dark){${root}:not([data-theme])`, 'dark'],
    ];
    for (const [selector, mode] of rules) {
      const rule = styles.split(`${selector}{`)[1]?.split('}')[0];
      assert.ok(rule, `${brand} ${mode} selector is present`);
      assert.ok(rule.includes(`--colorBrandBackground:${brand}-${mode}`));
      assert.ok(rule.includes('--colorNeutralForeground2:neutral-text'));
      assert.ok(rule.includes('--colorNeutralForeground3:neutral-body'));
      assert.ok(rule.includes('color:var(--colorNeutralForeground3)'));
      assert.ok(
        rule.includes(`background:var(--colorNeutralBackground${mode === 'dark' ? 6 : 1})`),
      );
    }
  }
});

test('local preview retains lazy chunks for open tabs across rebuilds', async () => {
  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), 'reference-preview-'));
  let server;
  try {
    await fs.mkdir(path.join(outDir, 'llms'));
    await fs.mkdir(path.join(outDir, 'assets'));
    await fs.writeFile(
      path.join(outDir, 'llms/index.json'),
      JSON.stringify({ basePath: '/repo/' }),
    );
    const before = path.join(outDir, 'assets/view-before.js');
    await fs.writeFile(before, 'export const view = "before";');
    server = await serveReferenceProof({ port: 0, outDir });
    const origin = `http://127.0.0.1:${server.httpServer.address().port}/repo/assets/`;
    await fs.rm(before);
    await fs.writeFile(path.join(outDir, 'assets/main-after.js'), 'import "./view-after.js";');
    const after = path.join(outDir, 'assets/view-after.js');
    await fs.writeFile(after, 'export const view = "after";');
    assert.equal((await globalThis.fetch(`${origin}main-after.js`)).status, 200);
    await fs.rm(after);
    for (const version of ['before', 'after']) {
      const response = await globalThis.fetch(`${origin}view-${version}.js`);
      assert.equal(response.status, 200);
      assert.match(response.headers.get('content-type'), /javascript/);
      assert.equal(await response.text(), `export const view = "${version}";`);
    }
    assert.equal((await globalThis.fetch(`${origin}missing.js`)).status, 404);
  } finally {
    if (server) await new Promise((resolve) => server.httpServer.close(resolve));
    await fs.rm(outDir, { recursive: true, force: true });
  }
});

test('the Markdown catalog resolves documented core and template groups', async () => {
  const pages = await readReferencePages(path.resolve(storyRoot, '..', 'docsite', 'content'));
  const catalog = await readSourceCatalog();
  assert.ok(!pages.some((page) => page.component === 'components-portal-tomountnodeprops'));
  assert.ok(!pages.some((page) => page.component === 'components-nav'));
  const illicon = pages.find((page) => page.component === 'components-illicon');
  const illiconSource = catalog.components.find(
    (component) => component.id === 'components-illicon',
  );
  const illiconCoverage = accountForStories(illiconSource, illicon.examples, illicon.exclude);
  for (const story of illiconSource.stories.filter((story) => story.tags.includes('!manifest'))) {
    assert.equal(illiconCoverage.find((record) => record.id === story.id).status, 'excluded');
  }
  for (const page of pages) {
    if (page.component) {
      const component = catalog.components.find((component) => component.id === page.component);
      assert.ok(component, `${page.component}: documented source exists`);
      assert.equal(path.basename(page.guidance, '.md'), referencePageName(component));
    }
    assert.equal(page.examples, undefined, `${page.component}: include all selected examples`);
    if (page.kind === 'templates' && page.component) {
      for (const source of page.sources) await fs.access(path.join(storyRoot, source));
    }
  }
});

test('Markdown owns page routes, scope, and template downloads without a scripted page list', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'reference-pages-'));
  try {
    await fs.mkdir(path.join(root, 'components'));
    await fs.mkdir(path.join(root, 'templates'));
    await fs.mkdir(path.join(root, 'generated'));
    const writePage = (filename, reference) =>
      fs.writeFile(
        path.join(root, filename),
        `---\nid: example\ntitle: Example\nsummary: Useful guidance.\nreference:\n${reference}\n---\n\nGuidance.`,
      );
    await writePage('components/Button.md', '  component: components-button');
    await writePage(
      'templates/Example.md',
      '  component: templates-example\n  sources: [src/stories/templates/Example.tsx]',
    );
    await fs.writeFile(path.join(root, 'generated/ignored.md'), '---\nreference: invalid\n---');
    const pages = await readReferencePages(root);
    assert.deepEqual(
      pages.map((page) => page.route),
      ['components/Button', 'templates/Example'],
    );
    assert.equal(pages[0].examples, undefined, 'All examples are selected by default');
    await writePage('components/Button.md', '  component: components-button\n  examples: []');
    await assert.rejects(readReferencePages(root), /nonempty list/);
    await writePage('components/Button.md', '  component: components-button\n  unknown: true');
    await assert.rejects(readReferencePages(root), /unknown reference field/);
    await writePage(
      'components/Button.md',
      '  component: components-button\n  route: components/../outside',
    );
    await assert.rejects(readReferencePages(root), /reference route/);
    await writePage(
      'components/Button.md',
      '  component: components-button\n  route: templates/example',
    );
    await assert.rejects(readReferencePages(root), /template pages must provide/);
    await writePage('components/Button.md', '  component: components-button');
    await writePage(
      'templates/Example.md',
      '  component: templates-example\n  sources: [src/stories/templates/../private.tsx]',
    );
    await assert.rejects(readReferencePages(root), /reference.sources must name/);
    await writePage(
      'templates/Example.md',
      '  component: templates-example\n  route: components/Button',
    );
    await assert.rejects(readReferencePages(root), /Duplicate reference page route/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('base paths preserve a repository prefix and reject unsafe or ambiguous paths', () => {
  assert.equal(normalizeBase(), '/');
  assert.equal(normalizeBase('/coreai-design-system'), '/coreai-design-system/');
  assert.equal(normalizeBase('/docs/v1/'), '/docs/v1/');
  for (const value of [
    'docs',
    'https://example.com/',
    '//example.com/',
    '/docs//',
    '/docs/../',
    '/./',
    '/docs?version=1',
    '/docs#example',
    '/docs\\example',
  ]) {
    assert.throws(() => normalizeBase(value), /Base path/);
  }
});

test('source is HTML-escaped and Markdown fences survive embedded code fences', () => {
  assert.equal(
    escapeHtml('<script>"&\'</script>'),
    '&lt;script&gt;&quot;&amp;&#39;&lt;/script&gt;',
  );
  const source = 'const markdown = "```tsx\\nexample\\n```";\n';
  assert.equal(codeFence(source), `\`\`\`\`tsx\n${source.trimEnd()}\n\`\`\`\``);
});

test('generated source uses LF so browser copy, downloads and Markdown agree on Windows', () => {
  assert.equal(normalizeSource('first\r\nsecond\rthird\n'), 'first\nsecond\nthird\n');
  assert.equal(normalizeSource('const escaped = "\\r\\n";\r\n'), 'const escaped = "\\r\\n";\n');
});

test('co-located examples scope literal and template DOM IDs with matching accessibility references', () => {
  const source =
    'export const Example = () => <><label htmlFor="menu">Menu</label><div id="menu" /><a href="#menu">Jump</a><div id={`card-${index}`} aria-labelledby={`card-${index}`} /><span aria-controls="menu other" /></>;';
  const result = scopeExampleIds(source, 'component--example');
  assert.match(result, /id="component--example-menu"/);
  assert.match(result, /htmlFor="component--example-menu"/);
  assert.match(result, /href="#component--example-menu"/);
  assert.match(result, /aria-controls="component--example-menu other"/);
  assert.match(result, /id=\{`component--example-card-\$\{index\}`\}/);
  assert.match(result, /aria-labelledby=\{`component--example-card-\$\{index\}`\}/);
  assert.equal(
    scopeExampleIds('export const Example = () => <div id={useId("unique")} />;', 'example'),
    'export const Example = () => <div id={useId("unique")} />;',
  );
});

test('hook-generated IDs retain combined labels and focus selectors', () => {
  const source = `
    const Example = () => {
      const comboId = useId('combo');
      const focus = () => document.querySelector(\`#\${comboId}-remove-0\`);
      return <><span id={\`\${comboId}-remove\`}>Remove</span>
        <button id={\`\${comboId}-remove-\${index}\`}
          aria-labelledby={\`\${comboId}-remove \${comboId}-remove-\${index}\`} onClick={focus} />
        <label htmlFor="fixed">Fixed</label><input id="fixed" /></>;
    };`;
  const result = scopeExampleIds(source, 'example');
  assert.match(result, /id=\{`\$\{comboId\}-remove-\$\{index\}`\}/);
  assert.match(
    result,
    /aria-labelledby=\{`\$\{comboId\}-remove \$\{comboId\}-remove-\$\{index\}`\}/,
  );
  assert.match(result, /querySelector\(`#\$\{comboId\}-remove-0`\)/);
  assert.match(result, /id="example-fixed"/);
  assert.match(result, /htmlFor="example-fixed"/);
});

test('example headings cannot collide with authored component headings', () => {
  const html = exampleHeadingHtml({
    id: 'templates-empty-state--default',
    name: 'Empty state',
    origin: 'local',
    description: '[Return to example](#empty-state).',
  });
  assert.match(html, /id="templates-empty-state--default-empty-state"/);
  assert.doesNotMatch(html, /Return to example|Source:/);
  assert.doesNotMatch(html, /id="guidance-empty-state"/);
});

test('simple function and object examples do not require Storybook runtime', () => {
  for (const source of [
    'export const Default = () => <button>Example</button>;',
    'export function Default(props: { label?: string }) { return <button>{props.label}</button>; }',
    'export const Default: StoryObj = { render: () => <button>Example</button>, parameters: { controls: { disable: true } } };',
    'export const Default = () => null; Default.play = async () => {};',
  ]) {
    assert.doesNotThrow(() => assertSimpleStory(source, 'Default'));
  }
});

test('literal story defaults are retained and unsupported setup is not silently dropped', () => {
  assert.equal(
    assertSimpleStory(
      'export const Default = { render: (props) => null, args: { radius: 1, pitch: 5 } };',
      'Default',
    ),
    '{ radius: 1, pitch: 5 }',
  );
  for (const source of [
    'export const Default = { render: () => null, args: { label: computeLabel() } };',
    'export const Default = () => null; Default.args = { label: "Fixed" };',
    'export const Default = { render: () => null, decorators: [withProvider] };',
    'export const Default = { render: () => null, loaders: [loadData] };',
    'export const Default = { ...baseStory, render: () => null };',
    'export const Default = { args: {} };',
    'export const Default = (args, context) => null;',
  ]) {
    assert.throws(() => assertSimpleStory(source, 'Default'), /adaptation or exclusion/);
  }
  assert.throws(
    () => assertSimpleStory('export const Default = () => null;', 'Default', { decorators: '[]' }),
    /component decorators/,
  );
});

test('coverage accounts for upstream replacements and deliberately unselected examples', () => {
  const upstream = {
    id: 'button--default',
    origin: 'fluent',
    exportName: 'Default',
    sourceFile: 'upstream/index.tsx',
    implementationFile: 'upstream/Default.tsx',
  };
  const local = {
    ...upstream,
    origin: 'local',
    sourceFile: 'local.tsx',
    implementationFile: 'local.tsx',
  };
  const another = { ...upstream, id: 'button--size', exportName: 'Size' };
  const component = {
    id: 'button',
    sources: [{ stories: [upstream, another] }, { stories: [local] }],
    stories: [local, another],
  };
  const report = accountForStories(component, ['Default']);
  assert.deepEqual(
    report.map(({ status }) => status),
    ['replaced', 'excluded', 'included'],
  );
  assert.ok(report.every((entry) => entry.status === 'included' || entry.reason));
  assert.throws(() => accountForStories(component, ['Missing']), /does not exist/);
  const excluded = accountForStories(component, undefined, {
    Size: 'The first pass omits this example.',
  });
  assert.equal(
    excluded.find((entry) => entry.id === 'button--size').reason,
    'The first pass omits this example.',
  );
  assert.throws(
    () => accountForStories(component, undefined, { Missing: 'Unknown' }),
    /does not exist/,
  );
});

test('Markdown puts authored guidance before examples and APIs without losing source or links', () => {
  const source = 'export default function Example() { return null; }\n';
  const page = {
    guidance:
      '# Empty state\n\nDo not confuse no results with missing permissions.\n\n## Behavior and states\n\nExplain how to recover before offering an action.',
    kind: 'templates',
    defaultExampleId: 'empty-state--default',
    examples: [
      {
        id: 'empty-state--default',
        name: 'Default',
        origin: 'local',
        description: 'A complete example.',
        sourcePath: 'source/examples/default.tsx',
        source,
      },
    ],
    api: [
      {
        name: 'EmptyState',
        kind: 'component',
        props: [{ name: 'label', type: 'string', required: true }],
      },
    ],
    templateSources: [{ name: 'EmptyState.tsx', path: 'source/templates/EmptyState.tsx', source }],
  };
  const markdown = pageMarkdown(page, {
    basePath: '/repo/',
    versions: { '@coreai-ds/react-components': '0.11.1', '@fluentui/react-components': '9.74.9' },
  });
  assert.match(markdown, /Do not confuse no results with missing permissions/);
  assert.match(markdown, /## Behavior and states\n\nExplain how to recover/);
  assert.ok(markdown.indexOf('Explain how to recover') < markdown.indexOf('## Default'));
  assert.ok(markdown.indexOf('Explain how to recover') < markdown.indexOf('## API'));
  assert.match(markdown, /Source: CoreAI\./);
  assert.match(markdown, /label: string/);
  assert.match(markdown, /A complete example\./);
  assert.match(markdown, /not an npm export/);
  assert.match(markdown, /\(\/repo\/guides\/Package\.md\)/);
  assert.match(markdown, /\(\/repo\/source\/examples\/default\.tsx\)/);
  assert.equal(markdown.split(codeFence(source)).length - 1, 2);
  assert.doesNotMatch(markdown, /<Example|<ApiTable/);
});

test('related components render before resources and must name another page', () => {
  const page = (route, related = []) => ({
    id: route.toLowerCase(),
    kind: 'components',
    route: `components/${route}`,
    label: route,
    summary: `${route} summary.`,
    related,
    guidance: `# ${route}\n\n${route} summary.\n\n## Usage\n\nText.\n\n## Resources\n\n- [Figma](https://figma.com)\n`,
  });
  const pages = [page('Menu', ['Popover']), page('Popover')];
  const generated = {};
  addRelatedSections(pages, generated);
  assert.equal(
    generated['related-menu'],
    '- [Popover](/components/Popover.md)\n  Popover summary.',
  );
  assert.match(
    pages[0].guidance,
    /## Usage\n\nText\.\n\n## Related components\n\n<!-- generated:related-menu -->\n\n## Resources/,
  );
  assert.equal(pages[1].guidance.includes('Related components'), false);
  assert.throws(() => addRelatedSections([page('Menu', ['Missing'])], {}), /related page Missing/);
  assert.throws(() => addRelatedSections([page('Menu', ['Menu'])], {}), /related page Menu/);
});

test('anatomy target starts hidden so pages without Fluent slots stay unchanged', () => {
  assert.equal(anatomyHtml(undefined, 'Button'), '');
  assert.equal(anatomyHtml('card-default', undefined), '');
  const html = anatomyHtml('card-default', 'Card');
  assert.match(html, /<h2 id="specifications-anatomy" hidden>Anatomy<\/h2>/);
  assert.match(html, /data-anatomy-example="card-default" data-anatomy-component="Card" hidden/);
});

test('anatomy leaders end on an edge point that belongs to one part', () => {
  const boxes = [
    { key: 'root', top: 20, left: 100, width: 200, height: 40 },
    { key: 'header', top: 20, left: 100, width: 200, height: 40 },
    { key: 'button', top: 20, left: 100, width: 200, height: 40 },
    { key: 'icon', top: 30, left: 101, width: 20, height: 20 },
    { key: 'action', top: 30, left: 260, width: 30, height: 20 },
  ];
  const annotations = layoutAnatomy(boxes, { width: 400, height: 100 });
  assert.equal(annotations.length, boxes.length);
  annotations.forEach((item, index) => {
    const box = boxes.find((candidate) => candidate.key === item.key);
    const onVertical =
      [box.left, box.left + box.width].includes(item.anchorX) &&
      item.anchorY >= box.top &&
      item.anchorY <= box.top + box.height;
    const onHorizontal =
      [box.top, box.top + box.height].includes(item.anchorY) &&
      item.anchorX >= box.left &&
      item.anchorX <= box.left + box.width;
    assert.ok(onVertical || onHorizontal, `${item.key} anchor is on its own edge`);
    assert.ok(item.markerX < 100 || item.markerX > 300, `${item.key} marker sits in a gutter`);
    assert.deepEqual(item.points.at(-1), { x: item.anchorX, y: item.anchorY });
    for (const other of annotations.slice(index + 1)) {
      const apart = Math.hypot(other.anchorX - item.anchorX, other.anchorY - item.anchorY);
      assert.ok(apart >= 8, `${item.key} and ${other.key} anchors are distinct`);
      if (other.side === item.side)
        assert.ok(Math.abs(other.markerY - item.markerY) >= 20, 'markers do not overlap');
    }
  });
  const icon = annotations.find((item) => item.key === 'icon');
  assert.notEqual(icon.edge, 'left', 'icon avoids the left edge it shares with its parents');
  assert.notEqual(icon.edge, 'right', 'icon leader does not cross the content');
  assert.equal(annotations.find((item) => item.key === 'action').side, 'right');
});

test('anatomy markers clear example text that is not a part', () => {
  const boxes = [
    { key: 'root', top: 20, left: 200, width: 120, height: 30 },
    { key: 'thumb', top: 25, left: 205, width: 20, height: 20 },
  ];
  const content = { top: 20, left: 100, width: 220, height: 30 };
  for (const item of layoutAnatomy(boxes, { width: 400, height: 80 }, { content })) {
    assert.equal(item.side, 'right', `${item.key} leader avoids the inline label`);
    assert.ok(item.markerX > 320);
  }
});
