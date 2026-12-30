// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import { escapeHtml } from './PageTemplate.mjs';

const coreaiRepository = 'https://github.com/microsoft/coreai-design-system';
const fluentRepository = 'https://github.com/microsoft/fluentui';
const fluentStorybook = 'https://storybooks.fluentui.dev/react/';
const accessibilityPattern =
  /\b(?:accessib\w*|aria\w*|focus\w*|keyboard|screen readers?|announce\w*|alert\w*|labell?ed|labels?)\b/i;

export function storybookId(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

export const componentOrigins = {
  coreai: {
    label: 'CoreAI',
    description: 'Built by CoreAI. Not part of Fluent UI React v9.',
  },
  customized: {
    label: 'Customized Fluent',
    description: 'Fluent UI React v9 component with CoreAI defaults or styles.',
  },
  fluent: {
    label: 'Fluent',
    description: 'Fluent UI React v9 component, unchanged apart from the CoreAI theme.',
  },
};

/** Style hook names CoreAI registers on FluentProvider, such as `MenuPopover` or `Card`. */
export function readStyleHookTargets(source) {
  return [...source.matchAll(/^\s+use(\w+?)Styles_unstable:/gm)].map((match) => match[1]);
}

export function componentOrigin({ name, customizedFile, styleHookTargets, fluentExports }) {
  if (!fluentExports.has(name)) return 'coreai';
  if (customizedFile || styleHookTargets.some((target) => target.startsWith(name)))
    return 'customized';
  return 'fluent';
}

let styleHookTargets;
let fluentExports;

function sourceFile(file, source) {
  return ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}

function literalText(node, source) {
  if (ts.isStringLiteralLike(node) || ts.isNumericLiteral(node)) return node.text;
  return node.getText(source);
}

function propertyName(node, source) {
  if (!node.name) return '';
  if (ts.isIdentifier(node.name) || ts.isStringLiteralLike(node.name)) return node.name.text;
  return node.name.getText(source);
}

// Defaults CoreAI passes to withComponentDefaults(FluentComponent, { ... }).
export function readComponentDefaults(file, source) {
  const defaults = [];
  const tree = sourceFile(file, source);
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      node.expression.getText(tree) === 'withComponentDefaults' &&
      node.arguments[1] &&
      ts.isObjectLiteralExpression(node.arguments[1])
    ) {
      for (const property of node.arguments[1].properties) {
        if (ts.isPropertyAssignment(property))
          defaults.push({
            prop: propertyName(property, tree),
            value: literalText(property.initializer, tree),
          });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return defaults;
}

// Literal CSS declarations from makeStyles({ slot: { property: value } }) calls.
export function readStyleOverrides(file, source) {
  const overrides = [];
  const tree = sourceFile(file, source);
  const collect = (part, object, selector = '') => {
    for (const property of object.properties) {
      if (!ts.isPropertyAssignment(property)) continue;
      const name = propertyName(property, tree);
      if (ts.isObjectLiteralExpression(property.initializer)) {
        collect(part, property.initializer, `${selector}${selector ? ' ' : ''}${name}`);
      } else if (
        ts.isStringLiteralLike(property.initializer) ||
        ts.isNumericLiteral(property.initializer)
      ) {
        if (name === 'content') continue;
        overrides.push({ part, selector, property: name, value: property.initializer.text });
      }
    }
  };
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      node.expression.getText(tree) === 'makeStyles' &&
      node.arguments[0] &&
      ts.isObjectLiteralExpression(node.arguments[0])
    ) {
      for (const slot of node.arguments[0].properties) {
        if (ts.isPropertyAssignment(slot) && ts.isObjectLiteralExpression(slot.initializer))
          collect(propertyName(slot, tree), slot.initializer);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return overrides;
}

const cell = (value) => value.replace(/\|/g, '\\|').replace(/\r?\n+/g, ' ');
const code = (value) => `\`${cell(value)}\``;
const tokenValue = (value) =>
  code(value.replace(/var\(--([\w-]+)\)/g, (_, token) => token).replace(/^['"]|['"]$/g, ''));

function firstSentence(text = '') {
  const flat = text.replace(/\s+/g, ' ').trim();
  const match = flat.match(/^.+?[.!?](?=\s|$)/);
  return match ? match[0] : flat;
}

function variantOptions(type) {
  const options = type.split(' | ').map((option) => option.trim());
  if (options.length < 2 || !options.every((option) => /^(["'])[^"']*\1$/.test(option)))
    return undefined;
  return options.map((option) => option.slice(1, -1));
}

function variantsMarkdown(apis, examples, exampleLink) {
  const sections = [];
  for (const api of apis) {
    if (api.kind !== 'component') continue;
    const rows = api.props.flatMap((prop) => {
      const options = variantOptions(prop.type);
      if (!options || prop.deprecated) return [];
      const example = examples.find(
        (candidate) => candidate.name.toLowerCase() === prop.name.toLowerCase(),
      );
      return [
        `| ${code(prop.name)} | ${options.map(code).join(', ')} | ${prop.defaultValue ? tokenValue(prop.defaultValue) : '—'} | ${cell(firstSentence(prop.description))}${example ? ` [See example](${exampleLink(example)}).` : ''} |`,
      ];
    });
    if (rows.length)
      sections.push(
        [
          apis.length > 1 ? `### ${api.name}` : '',
          '| Prop | Options | Default | Description |',
          '| --- | --- | --- | --- |',
          ...rows,
        ]
          .filter(Boolean)
          .join('\n'),
      );
  }
  if (!sections.length) return '';
  return [
    '## Variants',
    'Generated from the CoreAI DS TypeScript API. Defaults assume the standard CoreAI provider.',
    ...sections,
  ].join('\n\n');
}

function changesMarkdown({ defaults, overrides, wrapperUrl, stylesUrl }) {
  if (!defaults.length && !overrides.length) return '';
  const parts = ['## CoreAI changes from Fluent'];
  if (defaults.length)
    parts.push(
      `CoreAI DS changes these Fluent defaults ([source](${wrapperUrl})):`,
      defaults.map(({ prop, value }) => `- ${code(prop)}: ${tokenValue(value)}`).join('\n'),
    );
  if (overrides.length)
    parts.push(
      `CoreAI DS style overrides ([source](${stylesUrl})). Values are design tokens where possible. Consumers that set \`withComponentDefaults={false}\` on \`CoreAIFluentProvider\` get stock Fluent styles.`,
      [
        '| Part | State or selector | Property | Value |',
        '| --- | --- | --- | --- |',
        ...overrides.map(
          ({ part, selector, property, value }) =>
            `| ${code(part)} | ${selector ? code(selector) : '—'} | ${code(property)} | ${tokenValue(value)} |`,
        ),
      ].join('\n'),
    );
  return parts.join('\n\n');
}

export function adaptFluentAccessibilitySpec(source) {
  let inFence = false;
  return source
    .split(/\r?\n/)
    .filter((line) => {
      if (/^\s*(`{3,}|~{3,})/.test(line)) inFence = !inFence;
      if (inFence) return true;
      return !/^import\s.+from\s/.test(line) && !/^<Meta\b.*\/>$/.test(line.trim());
    })
    .join('\n')
    .replace(/^#\s+.+$/m, '')
    .replace(/<kbd>([^<]+)<\/kbd>/g, '`$1`')
    .trim();
}

const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Fluent links to its own story anchors; point them at the matching CoreAI example or drop the link.
function rewriteStoryAnchors(markdown, { examples, exampleLink }) {
  return markdown.replace(/\[([^\]]+)\]\(#([\w-]+)\)/g, (match, text, anchor) => {
    const example = examples.find((item) => slug(item.name) === anchor);
    return example ? `[${text}](${exampleLink(example)})` : text;
  });
}

export function adaptFluentA11yNotes(source) {
  return adaptFluentAccessibilitySpec(source)
    .replace(/^##\s+Accessibility\s*$/m, '')
    .trim();
}

// Keeps only the Do/Don't items from a Fluent BestPractices.md that concern accessibility.
export function fluentAccessibilityPractices(source) {
  const groups = [];
  let current;
  let item;
  for (const line of source.split(/\r?\n/)) {
    const heading = /^###\s+(.+?)\s*$/.exec(line);
    if (heading) {
      current = { title: heading[1], items: [] };
      groups.push(current);
      item = undefined;
    } else if (/^#{1,2}\s/.test(line)) {
      current = undefined;
      item = undefined;
    } else if (current && /^\s*[-*]\s+/.test(line)) {
      item = [line.trim()];
      current.items.push(item);
    } else if (item && /^\s+\S/.test(line)) {
      item.push(line.trim());
    }
  }
  return groups
    .map((group) => ({
      title: group.title,
      items: group.items
        .map((lines) => lines.join(' '))
        .filter((text) => accessibilityPattern.test(text)),
    }))
    .filter((group) => group.items.length)
    .map((group) => `### ${group.title}\n\n${group.items.join('\n')}`)
    .join('\n\n');
}

// Points relative links in a Fluent source file at that file's commit on GitHub;
// Fluent writes `packages/...` paths from the repo root.
export function fluentSourceLinks(markdown, filePath, fluentRef) {
  return markdown.replace(/\]\((?![a-z][\w+.-]*:|[#/?])([^)\s]+)\)/gi, (_, link) => {
    const target = link.startsWith('packages/')
      ? link
      : path.posix.join(path.posix.dirname(filePath), link);
    return `](${fluentRepository}/blob/${fluentRef}/${path.posix.normalize(target)})`;
  });
}

function accessibilityMarkdown({ fluent, name, examples, exampleLink }) {
  const parts = [];
  const { spec, notes, practices } = fluent;
  const sources = [
    spec && `[accessibility spec](${spec.url})`,
    notes && `[screen reader notes](${notes.url})`,
    practices && `[best practices](${practices.url})`,
  ].filter(Boolean);
  if (sources.length)
    parts.push(
      `Adapted from Fluent UI React v9's ${name} ${sources.length > 1 ? `${sources.slice(0, -1).join(', ')} and ${sources.at(-1)}` : sources[0]} (MIT). CoreAI DS builds on Fluent's ${name}, so this behavior applies unless CoreAI guidance says otherwise.`,
    );
  if (spec) parts.push(rewriteStoryAnchors(spec.markdown, { examples, exampleLink }));
  if (practices) parts.push('## Accessibility best practices', practices.markdown);
  if (notes)
    parts.push(
      '## Known screen reader issues',
      rewriteStoryAnchors(notes.markdown, { examples, exampleLink }),
    );
  const related = examples.filter(
    (example) =>
      example.exportName !== 'Default' &&
      accessibilityPattern.test(`${example.name} ${example.description ?? ''}`),
  );
  if (related.length)
    parts.push(
      '## Accessibility examples',
      'Examples that show focus, labelling, keyboard or assistive technology behavior.',
      related
        .map(
          (example) =>
            `- [${example.name}](${exampleLink(example)})${example.description ? `: ${firstSentence(example.description)}` : ''}`,
        )
        .join('\n'),
    );
  return parts.join('\n\n');
}

export async function readComponentDetails({
  page,
  component,
  storyRoot,
  repositoryRoot,
  fluentRef,
  storybookBase,
  exampleHeadingId,
}) {
  const name = page.api.find((api) => api.kind === 'component')?.name ?? page.title;
  const componentsDirectory = path.join(repositoryRoot, 'packages/react-components/src/components');
  const coreaiFile = async (suffixes) => {
    for (const suffix of suffixes) {
      const file = path.join(componentsDirectory, `${name}${suffix}`);
      if (await exists(file)) return file;
    }
    return undefined;
  };
  const wrapperFile = await coreaiFile(['.ts', '.tsx']);
  const stylesFile = await coreaiFile(['.styles.ts']);
  const githubUrl = (file) =>
    `${coreaiRepository}/blob/main/${path.relative(repositoryRoot, file).replaceAll('\\', '/')}`;
  const fluentSource = component.sources.find((source) => source.origin === 'fluent');
  const fluentStoryDirectory = fluentSource
    ? path.dirname(fluentSource.sourceFile.replace(/^fluent-stories\//, ''))
    : undefined;
  const fluentPackage = fluentStoryDirectory?.split('/stories/')[0];
  const fluentComponentDirectory = fluentStoryDirectory?.split('/').at(-1);
  const examples = page.examples;
  const exampleLink = (example) => `#${exampleHeadingId(example)}`;

  const defaults = wrapperFile
    ? readComponentDefaults(wrapperFile, await fs.readFile(wrapperFile, 'utf8'))
    : [];
  styleHookTargets ??= readStyleHookTargets(
    await fs.readFile(
      path.join(repositoryRoot, 'packages/react-components/src/contexts/styleHooks.ts'),
      'utf8',
    ),
  );
  fluentExports ??= new Set(Object.keys(await import('@fluentui/react-components')));
  const origin = componentOrigin({
    name,
    customizedFile: wrapperFile ?? stylesFile,
    styleHookTargets,
    fluentExports,
  });
  const overrides = stylesFile
    ? readStyleOverrides(stylesFile, await fs.readFile(stylesFile, 'utf8'))
    : [];
  const specificationsMarkdown = [
    variantsMarkdown(page.api, examples, exampleLink),
    changesMarkdown({
      defaults,
      overrides,
      wrapperUrl: wrapperFile && githubUrl(wrapperFile),
      stylesUrl: stylesFile && githubUrl(stylesFile),
    }),
  ]
    .filter(Boolean)
    .join('\n\n');

  const fluent = {};
  if (fluentStoryDirectory && fluentComponentDirectory) {
    const readFluent = async (suffix, adapt) => {
      const filePath = `${fluentStoryDirectory}/${fluentComponentDirectory}${suffix}`;
      const file = path.join(storyRoot, 'fluent-stories', filePath);
      if (!(await exists(file))) return undefined;
      const markdown = adapt(await fs.readFile(file, 'utf8'));
      return markdown
        ? {
            markdown: fluentSourceLinks(markdown, filePath, fluentRef),
            url: `${fluentRepository}/blob/${fluentRef}/${filePath}`,
          }
        : undefined;
    };
    fluent.spec = await readFluent('AccessibilitySpec.mdx', adaptFluentAccessibilitySpec);
    fluent.notes = await readFluent('A11y.md', adaptFluentA11yNotes);
    fluent.practices = await readFluent('BestPractices.md', fluentAccessibilityPractices);
  }

  const libraries = [
    {
      id: 'coreai',
      label: 'CoreAI DS React',
      implementation: wrapperFile ? 'CoreAI wrapper' : stylesFile ? 'CoreAI styles' : 'Fluent',
      links: [
        {
          kind: 'github',
          label: 'GitHub',
          href: githubUrl(
            wrapperFile ??
              stylesFile ??
              path.join(repositoryRoot, 'packages/react-components/src/index.ts'),
          ),
        },
        ...(storybookBase
          ? [
              {
                kind: 'storybook',
                label: 'Storybook',
                href: `${storybookBase}?path=/story/${page.defaultExampleId}`,
              },
            ]
          : []),
      ],
    },
    ...(fluentSource && fluentPackage && fluentComponentDirectory
      ? [
          {
            id: 'fluent',
            label: 'Fluent UI React v9',
            implementation: 'Fluent',
            links: [
              {
                kind: 'github',
                label: 'GitHub',
                href: `${fluentRepository}/tree/${fluentRef}/${fluentPackage}/library/src/components/${fluentComponentDirectory}`,
              },
              {
                kind: 'storybook',
                label: 'Storybook',
                href: `${fluentStorybook}?path=/docs/${storybookId(fluentSource.title)}--docs`,
              },
            ],
          },
        ]
      : []),
  ];

  return {
    name,
    origin,
    libraries,
    specificationsMarkdown,
    accessibilityMarkdown: accessibilityMarkdown({ fluent, name, examples, exampleLink }),
  };
}

export function libraryLinksHtml(libraries) {
  return `<nav class="page-libraries" data-page-libraries aria-label="Source and Storybook">${libraries
    .map(
      (library) =>
        `<div data-library="${library.id}" data-library-label="${escapeHtml(library.label)}" data-library-implementation="${escapeHtml(library.implementation)}"><span>${escapeHtml(library.label)}:</span> ${library.links
          .map(
            (link) =>
              `<a data-library-link="${link.kind}" href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`,
          )
          .join(' ')}</div>`,
    )
    .join('')}</nav>`;
}

// Agent Markdown nests the generated tab content under one heading per tab.
export function demoteHeadings(markdown, levels = 1) {
  let inFence = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s*(`{3,}|~{3,})/.test(line)) inFence = !inFence;
      return !inFence && /^#{1,5}\s/.test(line) ? `${'#'.repeat(levels)}${line}` : line;
    })
    .join('\n');
}
