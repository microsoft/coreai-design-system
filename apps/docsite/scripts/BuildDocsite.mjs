// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import matter from 'gray-matter';
import ts from 'typescript';
import { unwrap } from './sources/TypeScriptAst.mjs';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { toString } from 'mdast-util-to-string';
import { guidanceMarkdown, renderGuidance } from '../../../shared/guidance.mjs';
import { extractStorySource } from './sources/StorySource.mjs';
import { readStoryDescriptions } from './sources/StoryDescriptions.mjs';
import { assertFluentStoryVersion } from './sources/FluentStoryVersion.mjs';
import {
  readReferencePages,
  standaloneRendererNames,
  wholePageRendererNames,
} from './ReadReferencePages.mjs';
import { readSourceCatalog } from './sources/Catalog.mjs';
import { createComponentApiReader, componentApiMarkdown } from './sources/ComponentApi.mjs';
import {
  componentOrigins,
  demoteHeadings,
  libraryLinksHtml,
  readComponentDetails,
} from './ComponentDetails.mjs';
import {
  expandStandaloneMarkdown,
  rewriteDocumentationLinks,
  tokenSwatches,
} from './StandaloneMarkdown.mjs';
import { standaloneSections, readFoundationData } from './StandaloneSections.mjs';
import { readDocumentationMetadata } from './DocumentationMetadata.mjs';
import {
  escapeHtml,
  codeFence,
  pageGuidanceParts,
  pageTemplateHeader,
  pageTemplateResources,
  homeHeroFallback,
  slug,
} from './PageTemplate.mjs';
import { stripPresentationMarkers } from './StandaloneMarkdown.mjs';
import { groupNavigationEntries } from '../src/reference-proof/Navigation.mjs';
import { buildPlayground } from './BuildPlayground.mjs';
export { escapeHtml, codeFence } from './PageTemplate.mjs';

export const appRoot = fileURLToPath(new URL('../', import.meta.url));
export const outputDirectory = path.join(appRoot, 'dist');
const storyRoot = path.resolve(appRoot, '../storybook');
const repositoryRoot = path.resolve(appRoot, '../..');
const require = createRequire(import.meta.url);

export const componentStatuses = {
  preview: { label: 'Preview', description: 'Available to try. The API or design may change.' },
  deprecated: {
    label: 'Deprecated',
    description: 'Avoid in new work. See the page for alternatives.',
  },
};

export function addRelatedSections(pages, generated) {
  const byName = new Map(
    pages
      .filter((page) => ['components', 'templates'].includes(page.kind))
      .map((page) => [page.route.split('/').at(-1), page]),
  );
  for (const page of pages) {
    if (!page.related?.length) continue;
    const related = page.related.map((name) => {
      const target = byName.get(name);
      if (!target || target === page)
        throw new Error(
          `${page.route}: related page ${name} is not another component or template.`,
        );
      return target;
    });
    const key = `related-${page.id}`;
    generated[key] = related
      .map((target) => `- [${target.label}](/${target.route}.md)\n  ${target.summary}`)
      .join('\n');
    const section = `## Related components\n\n<!-- generated:${key} -->\n\n`;
    const resources = page.guidance.lastIndexOf('\n## Resources\n');
    page.guidance =
      resources >= 0
        ? `${page.guidance.slice(0, resources + 1)}${section}${page.guidance.slice(resources + 1)}`
        : `${page.guidance.trimEnd()}\n\n${section}`;
  }
}

export function componentStatusMarkdown(page) {
  const origin = componentOrigins[page.details?.origin];
  const status = componentStatuses[page.status];
  return [
    origin ? `Origin: ${origin.label}. ${origin.description}` : '',
    status ? `Status: ${status.label}. ${status.description}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export const providerSource = `import * as React from 'react';
import { CoreAIFluentProvider, coreaiLightTheme } from '@coreai-ds/react-components';
import '@coreai-ds/react-components/fonts/fonts.css';
import Example from './Example';

export default function App() {
  return (
    <CoreAIFluentProvider theme={coreaiLightTheme}>
      <Example />
    </CoreAIFluentProvider>
  );
}
`;

export function normalizeBase(value = '/') {
  if (
    !/^\/(?:[A-Za-z0-9._~-]+\/?)*$/.test(value) ||
    value.split('/').some((segment) => segment === '.' || segment === '..')
  ) {
    throw new Error('Base path must be / or an absolute URL path such as /coreai-design-system/.');
  }
  return value.endsWith('/') ? value : `${value}/`;
}

export function normalizeSource(source) {
  return source.replace(/\r\n?/g, '\n');
}

export function searchableGuidance(markdown) {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown);
  const text = (node) => {
    if (['code', 'html'].includes(node.type)) return '';
    if (!node.children) return toString(node);
    const separator = ['root', 'blockquote', 'list', 'listItem', 'table', 'tableRow'].includes(
      node.type,
    )
      ? ' '
      : '';
    return node.children.map(text).join(separator);
  };
  return text(tree).replace(/\s+/g, ' ').trim();
}

export function scopeExampleIds(source, exampleId) {
  const ast = ts.createSourceFile(
    'example.tsx',
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const ids = new Set();
  const templateIds = new Set();
  const uniqueIds = new Set();
  const collectUniqueIds = (node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      ts.isCallExpression(node.initializer) &&
      (ts.isIdentifier(node.initializer.expression)
        ? node.initializer.expression.text === 'useId'
        : ts.isPropertyAccessExpression(node.initializer.expression) &&
          node.initializer.expression.name.text === 'useId')
    )
      uniqueIds.add(node.name.text);
    ts.forEachChild(node, collectUniqueIds);
  };
  collectUniqueIds(ast);
  const usesUniqueId = (node) => {
    if (ts.isIdentifier(node) && uniqueIds.has(node.text)) return true;
    return ts.forEachChild(node, usesUniqueId) ?? false;
  };
  const collect = (node) => {
    if (
      ts.isJsxAttribute(node) &&
      node.name.getText(ast) === 'id' &&
      node.initializer &&
      ts.isStringLiteral(node.initializer)
    )
      ids.add(node.initializer.text);
    if (
      ts.isJsxAttribute(node) &&
      node.name.getText(ast) === 'id' &&
      node.initializer &&
      ts.isJsxExpression(node.initializer) &&
      node.initializer.expression &&
      ts.isTemplateExpression(node.initializer.expression) &&
      !usesUniqueId(node.initializer.expression)
    ) {
      templateIds.add(node.initializer.expression.getText(ast));
    }
    ts.forEachChild(node, collect);
  };
  collect(ast);
  if (!ids.size && !templateIds.size) return source;
  const result = ts.transform(ast, [
    (context) => {
      const visit = (node) => {
        if (
          ts.isJsxAttribute(node) &&
          [
            'id',
            'htmlFor',
            'aria-controls',
            'aria-labelledby',
            'aria-describedby',
            'aria-owns',
            'aria-activedescendant',
          ].includes(node.name.getText(ast)) &&
          node.initializer &&
          ts.isJsxExpression(node.initializer) &&
          node.initializer.expression &&
          ts.isTemplateExpression(node.initializer.expression) &&
          templateIds.has(node.initializer.expression.getText(ast))
        ) {
          const expression = node.initializer.expression;
          return ts.factory.updateJsxAttribute(
            node,
            node.name,
            ts.factory.updateJsxExpression(
              node.initializer,
              ts.factory.updateTemplateExpression(
                expression,
                ts.factory.createTemplateHead(`${exampleId}-${expression.head.text}`),
                expression.templateSpans,
              ),
            ),
          );
        }
        if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer)) {
          const name = node.name.getText(ast);
          const value = node.initializer.text;
          const reference = [
            'id',
            'htmlFor',
            'aria-controls',
            'aria-labelledby',
            'aria-describedby',
            'aria-owns',
            'aria-activedescendant',
          ].includes(name);
          const next = reference
            ? value
                .split(' ')
                .map((id) => (ids.has(id) ? `${exampleId}-${id}` : id))
                .join(' ')
            : name === 'href' && value.startsWith('#') && ids.has(value.slice(1))
              ? `#${exampleId}-${value.slice(1)}`
              : value;
          if (next !== value)
            return ts.factory.updateJsxAttribute(
              node,
              node.name,
              ts.factory.createStringLiteral(next),
            );
        }
        return ts.visitEachChild(node, visit, context);
      };
      return (node) => ts.visitNode(node, visit);
    },
  ]);
  try {
    return ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(result.transformed[0]);
  } finally {
    result.dispose();
  }
}

export function assertSimpleStory(source, exportName, metadata = {}, label = exportName) {
  const unsupported = new Set([
    'args',
    'decorators',
    'loaders',
    'globals',
    'beforeEach',
    'afterEach',
    'render',
  ]);
  const fail = (field) => {
    throw new Error(
      `${label}: ${field} needs an explicit fixed-example adaptation or exclusion. ` +
        'The reference proof does not emulate Storybook setup.',
    );
  };
  for (const key of Object.keys(metadata)) {
    if (unsupported.has(key)) fail(`component ${key}`);
  }
  const ast = ts.createSourceFile('example.tsx', source, ts.ScriptTarget.Latest, true);
  if (ast.parseDiagnostics.length) throw new Error(`${label}: invalid TSX source.`);
  let implementation;
  let fixedArgs;
  for (const statement of ast.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === exportName) {
      implementation = statement;
    }
    if (ts.isVariableStatement(statement)) {
      const declaration = statement.declarationList.declarations.find(
        (item) => ts.isIdentifier(item.name) && item.name.text === exportName,
      );
      if (declaration) implementation = unwrap(declaration.initializer);
    }
    if (
      ts.isExpressionStatement(statement) &&
      ts.isBinaryExpression(statement.expression) &&
      ts.isPropertyAccessExpression(statement.expression.left) &&
      statement.expression.left.expression.getText(ast) === exportName &&
      unsupported.has(statement.expression.left.name.text)
    ) {
      fail(`example ${statement.expression.left.name.text}`);
    }
  }
  if (implementation && ts.isObjectLiteralExpression(implementation)) {
    for (const property of implementation.properties) {
      if (ts.isSpreadAssignment(property)) fail('spread story metadata');
      if (ts.isPropertyAssignment(property) && property.name.getText(ast) === 'args') {
        const literal = (node) =>
          ts.isStringLiteral(node) ||
          ts.isNumericLiteral(node) ||
          [
            ts.SyntaxKind.TrueKeyword,
            ts.SyntaxKind.FalseKeyword,
            ts.SyntaxKind.NullKeyword,
          ].includes(node.kind) ||
          (ts.isPrefixUnaryExpression(node) &&
            [ts.SyntaxKind.PlusToken, ts.SyntaxKind.MinusToken].includes(node.operator) &&
            ts.isNumericLiteral(node.operand));
        if (
          !ts.isObjectLiteralExpression(property.initializer) ||
          !property.initializer.properties.every(
            (item) =>
              ts.isPropertyAssignment(item) &&
              !ts.isComputedPropertyName(item.name) &&
              literal(item.initializer),
          )
        )
          fail('nonliteral example args');
        fixedArgs = property.initializer.getText(ast);
        continue;
      }
      if (unsupported.has(property.name?.getText(ast)) && property.name.getText(ast) !== 'render') {
        fail(`example ${property.name.getText(ast)}`);
      }
    }
    implementation = unwrap(
      implementation.properties.find(
        (property) => ts.isPropertyAssignment(property) && property.name.getText(ast) === 'render',
      )?.initializer,
    );
  }
  if (
    !implementation ||
    !(
      ts.isArrowFunction(implementation) ||
      ts.isFunctionExpression(implementation) ||
      ts.isFunctionDeclaration(implementation)
    ) ||
    implementation.parameters.length > 1
  ) {
    fail('non-function render or Storybook context');
  }
  return fixedArgs;
}

export function accountForStories(component, selectedNames, exclusions = {}) {
  const chosen = new Map(component.stories.map((story) => [story.id, story]));
  if (selectedNames) {
    for (const name of selectedNames) {
      if (!component.stories.some((story) => story.exportName === name)) {
        throw new Error(`${component.id}: selected example ${name} does not exist.`);
      }
    }
  }
  for (const name of Object.keys(exclusions)) {
    if (!component.stories.some((story) => story.exportName === name)) {
      throw new Error(`${component.id}: excluded example ${name} does not exist.`);
    }
  }
  return component.sources.flatMap((source) =>
    source.stories.map((story) => {
      const owner = chosen.get(story.id);
      const included =
        (!selectedNames || selectedNames.includes(owner.exportName)) &&
        !exclusions[owner.exportName];
      const replaced = owner.origin !== story.origin || owner.sourceFile !== story.sourceFile;
      return {
        id: story.id,
        origin: story.origin,
        source: story.implementationFile,
        status: !included ? 'excluded' : replaced ? 'replaced' : 'included',
        reason: !included
          ? (exclusions[owner.exportName] ??
            'Outside the representative proof set; not a statement of component support.')
          : replaced
            ? 'Replaced by the matching CoreAI example.'
            : undefined,
      };
    }),
  );
}

function packageManifest(name) {
  const filename =
    name === '@coreai-ds/react-components'
      ? path.join(repositoryRoot, 'packages/react-components/package.json')
      : require.resolve(`${name}/package.json`);
  return JSON.parse(require('node:fs').readFileSync(filename, 'utf8'));
}

/** Installed version of a package whose exports may hide package.json. */
function installedVersion(name) {
  try {
    return packageManifest(name).version;
  } catch (error) {
    if (error?.code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') throw error;
  }
  let directory = path.dirname(fileURLToPath(import.meta.resolve(name)));
  for (;;) {
    const filename = path.join(directory, 'package.json');
    const manifest = require('node:fs').existsSync(filename)
      ? JSON.parse(require('node:fs').readFileSync(filename, 'utf8'))
      : undefined;
    if (manifest?.name === name) return manifest.version;
    const parent = path.dirname(directory);
    if (parent === directory) throw new Error(`Cannot find the installed version of ${name}.`);
    directory = parent;
  }
}

function packageName(specifier) {
  return specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');
}

function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function exampleHeading(example) {
  return `## ${example.name}\n\nSource: ${example.origin === 'fluent' ? 'Fluent, adapted for CoreAI' : 'CoreAI'}.\n\n${example.description}`.trim();
}

export function exampleHeadingHtml(example) {
  return renderGuidance(`## ${example.name}`)
    .html.replaceAll('id="guidance-', `id="${example.id}-`)
    .replaceAll('href="#guidance-', `href="#${example.id}-`);
}

function exampleHeadingId(example) {
  const id = exampleHeadingHtml(example).match(/id="([^"]+)"/)?.[1];
  if (!id) throw new Error(`${example.id}: example heading has no id.`);
  return id;
}

function libraryLinksMarkdown(libraries) {
  return libraries
    .map(
      (library) =>
        `${library.label}: ${library.links.map((link) => `[${link.label}](${link.href})`).join(', ')}.`,
    )
    .join('\n');
}

function componentTabHtml(name, markdown, leadingHtml = '') {
  if (!markdown) return '';
  const html = renderGuidance(markdown)
    .html.replaceAll('id="guidance-', `id="${name}-`)
    .replaceAll('href="#guidance-', `href="#${name}-`);
  return `<section class="reference-component-tab" data-component-tab="${name}">${leadingHtml}${html}</section>`;
}

// Hidden until the client finds at least two named Fluent slots in the rendered example.
export function anatomyHtml(exampleId, componentName) {
  if (!exampleId || !componentName) return '';
  return `<h2 id="specifications-anatomy" hidden>Anatomy</h2><div class="reference-anatomy" data-anatomy-example="${escapeHtml(exampleId)}" data-anatomy-component="${escapeHtml(componentName)}" hidden></div>`;
}

function implementationMarkdown(page, metadata, extension = '.md') {
  return [
    `## Implementation\n\nCoreAI ${metadata.versions['@coreai-ds/react-components']}; Fluent ${metadata.versions['@fluentui/react-components']}.\n\n[Setup and dependencies](${metadata.basePath}guides/Package${extension}).`,
    page.kind === 'templates'
      ? 'Copy this template into your app. It is not an npm export. Adapt actions and navigation to your product.'
      : 'Import components from `@coreai-ds/react-components`. CoreAI guidance above takes precedence over API demonstration examples.',
    ...(page.notes ?? []).map((note) => `Note: ${note}`),
  ].join('\n\n');
}

export function pageMarkdown(page, metadata) {
  if (page.standalone) return stripPresentationMarkers(page.guidance);
  const parts = pageGuidanceParts(page.guidance, page.resources);
  const basic = page.examples.find((example) => example.id === page.defaultExampleId);
  const exampleMarkdown = (example) =>
    [
      exampleHeading(example),
      `[Download source](${metadata.basePath}${example.sourcePath})`,
      codeFence(example.source),
    ].join('\n\n');
  return [
    parts.introduction,
    componentStatusMarkdown(page),
    ...(page.details ? [libraryLinksMarkdown(page.details.libraries)] : []),
    parts.body,
    ...(page.details?.specificationsMarkdown
      ? [`## Specifications\n\n${demoteHeadings(page.details.specificationsMarkdown)}`]
      : []),
    ...(page.details?.accessibilityMarkdown
      ? [`## Accessibility\n\n${demoteHeadings(page.details.accessibilityMarkdown)}`]
      : []),
    ...(basic ? [exampleMarkdown(basic)] : []),
    componentApiMarkdown(page.api),
    implementationMarkdown(page, metadata),
    ...page.examples.filter((example) => example !== basic).map(exampleMarkdown),
    ...page.templateSources.map((source) =>
      [
        `## Template source: ${source.name}`,
        `[Download ${source.name}](${metadata.basePath}${source.path})`,
        codeFence(source.source),
      ].join('\n\n'),
    ),
    parts.resourcesMarkdown,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export async function resolveStandalonePage(page, { pages, basePath, generated, allExamples }) {
  const examples = [];
  const guidance = await expandStandaloneMarkdown(page.guidance, {
    route: page.route,
    pages,
    basePath,
    generated: Object.fromEntries(
      Object.entries(generated).map(([key, content]) => [key, content]),
    ),
    fence: codeFence,
    sourceFile: `apps/docsite/${page.guidanceSource}`,
    renderExample(id) {
      const example = allExamples.get(id);
      if (!example) throw new Error(`${page.route}: unknown embedded example ${id}`);
      if (examples.some((item) => item.id === id))
        throw new Error(`${page.route}: duplicate embedded example ${id}`);
      examples.push(example);
      return `${exampleHeading(example)}\n\n<!-- live-example:${id} -->\n\n[Download source](/${example.sourcePath})\n\n${codeFence(example.source)}`;
    },
  });
  return { guidance, examples };
}

export function standalonePageHtml(page, metadata) {
  const markdown = rewriteDocumentationLinks(page.guidance, {
    route: page.route,
    pages: metadata.pages,
    basePath: metadata.basePath,
    html: true,
  });
  const parts = pageGuidanceParts(markdown, page.resources);
  const unfinished = page.layout === 'work-in-progress' || !parts.body;
  const bodyMarkdown = wholePageRendererNames.includes(page.renderer)
    ? `<!-- view:${page.renderer} -->\n\n${parts.body}\n\n<!-- /view:${page.renderer} -->`
    : parts.body;
  const body = lowerBestPracticesHeading(
    renderGuidance(bodyMarkdown, {
      sections: true,
      examples: Object.fromEntries(page.examples.map((example) => [example.id, example])),
      views: Object.fromEntries([
        ...standaloneRendererNames.map((name) => [name, true]),
        ['data-visualization', true],
        ['color-accessibility', true],
        ['font-families', true],
      ]),
    }).html,
  );
  const guidance = `<article class="standalone-guidance"${page.showMergedPreviews ? ' data-inline-example-list' : ''}>${tokenSwatches(body)}</article>`;
  const content = unfinished
    ? `<div data-page-widget="work-in-progress" class="reference-work-in-progress"><h1>Page under construction</h1><p>We're still working on this page.</p></div>`
    : guidance;
  const header = pageTemplateHeader(page, metadata, parts);
  return `<div class="reference-page-introduction${page.renderer === 'home' ? ' reference-home-introduction' : ''}${page.layout ? ` reference-page--${page.layout}` : ''}">${unfinished ? header.replace('data-page-header', 'hidden data-page-header') : header}${pageTemplateResources(page, metadata)}${page.renderer === 'home' ? homeHeroFallback(page, metadata, parts) : content}</div>`;
}

function lowerBestPracticesHeading(html) {
  return html.replace(
    '<h2 id="guidance-best-practices">Best practices</h2>',
    '<h3 id="guidance-best-practices">Best practices</h3>',
  );
}

export function componentPageGuidanceHtml(page, metadata) {
  const markdown = rewriteDocumentationLinks(page.guidance, {
    route: page.route,
    pages: metadata.pages ?? [],
    basePath: metadata.basePath,
    html: true,
  });
  const parts = pageGuidanceParts(markdown, page.resources);
  const basic = page.examples?.find((example) => example.id === page.defaultExampleId);
  const api = componentApiMarkdown(page.api);
  const guidanceHtml = lowerBestPracticesHeading(renderGuidance(parts.body).html);
  const details = page.details;
  const header = pageTemplateHeader(page, metadata, parts);
  const origin = componentOrigins[details?.origin];
  const pageStatus = componentStatuses[page.status];
  const status = [
    origin
      ? ` data-page-origin="${details.origin}" data-page-origin-label="${escapeHtml(origin.label)}" data-page-origin-description="${escapeHtml(origin.description)}"`
      : '',
    pageStatus
      ? ` data-page-status="${page.status}" data-page-status-label="${escapeHtml(pageStatus.label)}" data-page-status-description="${escapeHtml(pageStatus.description)}"`
      : '',
  ].join('');
  const statusHeader = header.replace('data-page-header', `data-page-header${status}`);
  return `<div class="reference-page-introduction${page.layout ? ` reference-page--${page.layout}` : ''}${details ? ' reference-page--detailed' : ''}">${details ? statusHeader.replace(/<\/header>$/, `${libraryLinksHtml(details.libraries)}</header>`) : statusHeader}${details && basic ? '<h2 id="guidance-live-demo">Live demo</h2>' : ''}${basic ? exampleHtml(basic, metadata.basePath, true) : ''}${pageTemplateResources(page, metadata)}<div class="component-markdown">${guidanceHtml}</div>${api ? `<section class="reference-api"><details><summary><strong>API reference</strong><span>Generated CoreAI prop and type summaries</span></summary><div class="reference-api__content">${renderGuidance(api).html}</div></details></section>` : ''}${details ? componentTabHtml('specifications', details.specificationsMarkdown, anatomyHtml(basic?.id, details.name)) + componentTabHtml('accessibility', details.accessibilityMarkdown) : ''}</div>`;
}

export function initialThemeStyles(themes, stylesheets) {
  const referencedTokens = [...stylesheets.matchAll(/var\(--([\w-]+)/g)].map((match) => match[1]);
  function declarations(theme, mode) {
    const pending = [
      ...referencedTokens,
      'colorNeutralBackground1',
      'colorNeutralBackground6',
      'colorNeutralForeground2',
      'colorNeutralForeground3',
    ];
    const resolved = new Map();
    for (const token of pending) {
      if (resolved.has(token) || !(token in theme)) continue;
      const value = String(theme[token]);
      resolved.set(token, value);
      pending.push(...[...value.matchAll(/var\(--([\w-]+)/g)].map((match) => match[1]));
    }
    return [
      ...[...resolved].map(([token, value]) => `--${token}:${value}`),
      `background:var(--colorNeutralBackground${mode === 'dark' ? 6 : 1})`,
      'color:var(--colorNeutralForeground3)',
      `color-scheme:${mode}`,
    ].join(';');
  }
  return Object.entries(themes)
    .map(([brand, modes]) => {
      const selector = brand === 'coreai' ? ':root' : `:root[data-brand="${brand}"]`;
      const light = declarations(modes.light, 'light');
      const dark = declarations(modes.dark, 'dark');
      return `${selector}{${light}}${selector}[data-theme="dark"]{${dark}}@media(prefers-color-scheme:dark){${selector}:not([data-theme]){${dark}}}`;
    })
    .join('');
}

export function shell(
  title,
  body,
  metadata,
  assets,
  navigation,
  searchIndex,
  currentPath = '',
  markdownPath = 'index.md',
) {
  const home = currentPath === '';
  const markdownUrl = `${metadata.basePath}${markdownPath}`;
  const logo = `<span class="app-sidenav__search-logo-static" data-shell-fallback><svg viewBox="-0.74 -0.59 44 44" aria-hidden="true" focusable="false"><path d="M27.43 2.896H39.77V15.236H27.43V2.896Z" fill="currentColor"></path><path d="M2.749 2.896H15.089V15.236H2.749V2.896Z" fill="currentColor"></path><path d="M15.09 15.236H27.431V27.576H15.09V15.236Z" fill="currentColor"></path><path d="M2.749 27.576H15.089V39.916H2.749V27.576Z" fill="currentColor"></path><path d="M27.43 27.576H39.77V39.916H27.43V27.576Z" fill="currentColor"></path></svg></span>`;
  const settings = `<span class="reference-theme-fallback" data-shell-fallback aria-hidden="true"><svg fill="currentColor" width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path d="M14.95 5a2.5 2.5 0 0 0-4.9 0H2.5a.5.5 0 0 0 0 1h7.55a2.5 2.5 0 0 0 4.9 0h2.55a.5.5 0 0 0 0-1zM12.5 7a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3m-2.55 7a2.5 2.5 0 0 0-4.9 0H2.5a.5.5 0 0 0 0 1h2.55a2.5 2.5 0 0 0 4.9 0h7.55a.5.5 0 0 0 0-1zM7.5 16a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3" fill="currentColor"></path></svg></span>`;
  const search = `<div class="reference-search-fallback" data-shell-fallback aria-hidden="true"><span>Search</span><span class="app-sidenav__search-shortcut"><span class="app-sidenav__search-shortcut-command">⌘</span><span class="app-sidenav__search-shortcut-control">Ctrl</span><span class="app-sidenav__search-shortcut-key">K</span></span></div>`;
  const searchText = assets.searchText
    ? ` data-search-text="${metadata.basePath}${assets.searchText}"`
    : '';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} | CoreAI design system</title>
<link rel="alternate" type="text/markdown" href="${escapeHtml(markdownUrl)}">
<link rel="icon" href="${metadata.basePath}assets/favicon.svg" type="image/svg+xml">
<style>${assets.initialThemeStyles}</style>
<script>${assets.initialThemeScript}</script>
${assets.css.map((file) => `<link rel="stylesheet" href="${metadata.basePath}${file}">`).join('\n')}
</head><body><script type="application/json" id="reference-search-index"${searchText}>${searchIndex}</script><div id="reference-root"><div id="reference-content"><div class="app-shell reference-shell"><a class="skip-link" href="#main">Skip to content</a>
<div class="app-body"><aside class="app-sidenav" id="app-navigation" aria-label="Site navigation">
<div class="app-sidenav__header"><div class="app-sidenav__search-row"><a class="app-sidenav__search-logo" data-shell-logo href="${metadata.basePath}" aria-label="CoreAI home">${logo}</a>
<div data-shell-search>${search}</div><div data-shell-theme>${settings}</div><button type="button" class="app-sidenav__dismiss" data-close-navigation aria-label="Close navigation"><span></span><span></span><span></span></button></div></div>
<nav class="app-sidenav__nav" id="app-navigation-links" aria-label="Documentation">${navigation}</nav>
<div class="app-sidenav__footer"><a class="app-sidenav__link" href="https://github.com/microsoft/coreai-design-system/issues">Questions?</a><a class="app-sidenav__link" href="https://github.com/microsoft/coreai-design-system/issues/new">Feedback</a></div></aside>
<div class="app-content${home ? ' app-content--home' : ''}"><div data-shell-header></div><div class="app-page${home ? ' app-page--home' : ''}"><main class="site-main" id="main" tabindex="-1"><p class="reference-agent-discovery sr-only" data-agent-discovery>For agents: <a data-agent-markdown href="${escapeHtml(markdownUrl)}">Read this page as Markdown</a> or <a href="${metadata.basePath}llms.txt">browse the agent index</a>.</p>${body}
<footer class="reference-footer">Last updated <time datetime="${escapeHtml(metadata.documentation.lastUpdated)}">${escapeHtml(metadata.documentation.lastUpdated)}</time>; <a href="${metadata.basePath}overview/Changelog/">Site updates</a>; CoreAI ${escapeHtml(metadata.versions['@coreai-ds/react-components'])}; Fluent ${escapeHtml(metadata.versions['@fluentui/react-components'])}.
<a href="${escapeHtml(markdownUrl)}">Open page as Markdown</a> · <a href="${metadata.basePath}llms.txt">Agent index</a> · <a href="${metadata.basePath}llms/index.json">Coverage and provenance</a> · <a href="${metadata.basePath}THIRD-PARTY-NOTICES.txt">License</a></footer>
</main></div></div></div></div><div class="copy-toast" role="status"></div></div></div><script type="module" src="${metadata.basePath}${assets.entry}"></script></body></html>\n`;
}

export function paginationHtml(previous, next, basePath) {
  if (!previous && !next) return '';
  const link = (entry, direction) =>
    entry
      ? `<a class="reference-pagination__link reference-pagination__link--${direction}" rel="${direction === 'previous' ? 'prev' : 'next'}" href="${basePath}${entry.path.slice(1)}"><span class="reference-pagination__direction">${direction === 'previous' ? 'Previous' : 'Next'}</span><span class="reference-pagination__title">${escapeHtml(entry.title)}</span></a>`
      : '<span class="reference-pagination__spacer"></span>';
  return `<nav class="reference-pagination" aria-label="Previous and next pages">${link(previous, 'previous')}${link(next, 'next')}</nav>`;
}

function redirectHtml(destination, title, basePath) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${destination}"><link rel="canonical" href="${destination}"><link rel="icon" href="${basePath}assets/favicon.svg" type="image/svg+xml"><title>${escapeHtml(title)}</title></head><body><a href="${destination}">Continue to ${escapeHtml(title)}</a></body></html>`;
}

function mergedSectionId(page) {
  return `guidance-${slug(page.label)}`;
}

// Combined template pages embed each merged page's default example and its copyable sources.
export function mergedTemplateSections(pages) {
  const generated = {};
  const examples = new Map();
  const targets = [...new Set(pages.map((page) => page.mergedInto).filter(Boolean))];
  for (const route of targets) {
    const target = pages.find((page) => page.route === route);
    if (!target?.standalone)
      throw new Error(`${route}: mergedInto must name a standalone page in the catalog.`);
    const merged = pages
      .filter((page) => page.mergedInto === route)
      .sort((first, second) => first.label.localeCompare(second.label));
    const counts = new Map();
    for (const source of merged.flatMap((page) => page.templateSources))
      counts.set(source.name, (counts.get(source.name) ?? 0) + 1);
    const shown = new Map();
    const sourceMarkdown = (source) =>
      [
        `### Template source: ${source.name}`,
        `[Download ${source.name}](/${source.path})`,
        codeFence(source.source),
      ].join('\n\n');
    const sections = merged.map((page) => {
      const example = page.examples.find((item) => item.id === page.defaultExampleId);
      const own = page.templateSources.filter((source) => counts.get(source.name) === 1);
      const reused = page.templateSources.filter(
        (source) => counts.get(source.name) > 1 && source.name !== 'RouterLinkSlots.tsx',
      );
      const parts = [`## ${page.label}`, page.summary];
      parts.push(
        `<!-- live-example:${example.id} -->`,
        `[Download example source](/${example.sourcePath})`,
        codeFence(example.source),
      );
      for (const source of own) parts.push(sourceMarkdown(source));
      for (const source of reused) {
        if (shown.has(source.name)) {
          parts.push(
            `Also copy \`${source.name}\` from [${shown.get(source.name).label}](#${mergedSectionId(shown.get(source.name))}).`,
          );
        } else {
          shown.set(source.name, page);
          parts.push(sourceMarkdown(source));
        }
      }
      return parts.join('\n\n');
    });
    const shared = merged
      .flatMap((page) => page.templateSources)
      .find((source) => source.name === 'RouterLinkSlots.tsx' && counts.get(source.name) > 1);
    if (shared)
      sections.push(
        [
          '## Shared helper',
          'Every adapter on this page imports `RouterLinkSlots.tsx`. Copy it once alongside the adapters you use.',
          sourceMarkdown(shared),
        ].join('\n\n'),
      );
    generated[`merged-${slug(route.split('/').pop())}`] = sections.join('\n\n');
    examples.set(
      route,
      merged.map((page) => page.examples.find((item) => item.id === page.defaultExampleId)),
    );
  }
  return { generated, examples };
}

function sourceHtml(source, id, downloadPath, base) {
  return `<div class="source-actions"><button type="button" data-copy-source="${id}">Copy source</button>
<a href="${base}${downloadPath}">Download source</a><span role="status" data-copy-status="${id}"></span></div>
<pre><code id="${id}">${escapeHtml(source)}</code></pre>`;
}

function exampleHtml(example, basePath, basic = false) {
  const source = sourceHtml(example.source, `source-${example.id}`, example.sourcePath, basePath);
  return `<section class="example${basic ? ' reference-basic-example' : ''}" id="${example.id}"${basic ? ' data-basic-example' : ''}>${exampleHeadingHtml(example)}
<div class="preview" data-example-id="${example.id}" aria-label="${escapeHtml(example.name)} preview">
<p>Loading interactive example. Full source is available below.</p></div>
<noscript>Enable JavaScript for the interactive preview. Guidance and source do not require JavaScript.</noscript>
${basic ? `<details class="reference-basic-source"><summary>View example source</summary>${source}</details>` : source}</section>`;
}

export async function buildReferenceProof({ basePath = '/', outDir = outputDirectory } = {}) {
  basePath = normalizeBase(basePath);
  const { documentation, skillSource } = await readDocumentationMetadata();
  const pageScope = await readReferencePages(path.join(appRoot, 'content'));
  const checkout = path.join(storyRoot, 'fluent-stories');
  const fluentRef = git(['rev-parse', 'HEAD'], checkout);
  // CI builds Storybook first; other builds omit /storybook/ links rather than ship broken ones.
  const storybookBuild = path.join(storyRoot, 'storybook-static');
  const storybookPublished = Boolean(
    await fs.stat(path.join(storybookBuild, 'index.html')).catch(() => null),
  );
  const sourceVersion = JSON.parse(
    git(['show', 'HEAD:packages/react-components/react-components/package.json'], checkout),
  ).version;
  assertFluentStoryVersion(sourceVersion, packageManifest('@fluentui/react-components').version);
  const inventory = await readSourceCatalog();
  const apiReader = createComponentApiReader();
  const cacheDirectory = path.join(appRoot, '.cache/reference-proof');
  const exampleDirectory = path.join(cacheDirectory, 'examples');
  await fs.mkdir(exampleDirectory, { recursive: true });
  const pages = [];
  const coverage = [];
  const sourceCache = new Map();
  const registry = ["import type { ComponentType } from 'react';"];
  const imports = [];
  const loaders = [];
  const dependencies = new Set([
    '@coreai-ds/react-components',
    '@fluentui/react-components',
    '@fluentui/react-icons',
    'react',
    'react-dom',
  ]);

  for (const scope of pageScope) {
    const component = scope.component
      ? inventory.components.find((component) => component.id === scope.component)
      : undefined;
    if (scope.component && !component)
      throw new Error(`Missing proof component: ${scope.component}`);
    if (component) coverage.push(...accountForStories(component, scope.examples, scope.exclude));
    const guidancePath = path.join(appRoot, 'content', scope.guidance);
    const { data, content } = matter(await fs.readFile(guidancePath, 'utf8'));
    if (data.status !== undefined && !Object.hasOwn(componentStatuses, data.status))
      throw new Error(
        `${scope.guidance}: status must be one of ${Object.keys(componentStatuses)}.`,
      );
    const page = {
      id: scope.id,
      title: data.title,
      summary: data.summary,
      kind: scope.kind ?? 'components',
      route: scope.route,
      label: scope.label ?? data.title,
      standalone: !scope.component,
      renderer: scope.renderer,
      layout: scope.layout,
      hideSummary: scope.hideSummary,
      mergedInto: scope.mergedInto,
      resources: data.resources ?? [],
      status: data.status,
      related: data.related ?? [],
      aliases: scope.aliases ?? [],
      legacyIds: [
        ...(scope.legacyIds ?? []),
        ...(scope.kind === 'templates' && scope.component
          ? [`${scope.component}--source-code`]
          : []),
      ],
      migratedFrom: scope.migratedFrom ?? [],
      guidanceSource: `content/${scope.guidance}`,
      guidance: guidanceMarkdown({ ...data, body: content.trim() }),
      examples: [],
      templateSources: [],
      notes: [
        scope.omitDecorators,
        scope.singlePreview,
        ...Object.entries(scope.exclude ?? {}).map(
          ([name, reason]) => `${name} is excluded: ${reason}`,
        ),
      ].filter(Boolean),
      singlePreview: Boolean(scope.singlePreview),
      api:
        component && scope.kind === 'components'
          ? apiReader.readComponent(component, scope.api)
          : [],
    };
    const pageImports = [];
    const pageBindings = [];
    for (const story of component?.stories ?? []) {
      if (scope.examples && !scope.examples.includes(story.exportName)) continue;
      if (scope.exclude?.[story.exportName]) continue;
      const implementationFile = path.join(storyRoot, story.implementationFile);
      const owner = component.sources.find((source) => source.sourceFile === story.sourceFile);
      const fixedArgs = assertSimpleStory(
        await fs.readFile(implementationFile, 'utf8'),
        story.implementationExport,
        scope.omitDecorators
          ? Object.fromEntries(
              Object.entries(owner.metadata).filter(([key]) => key !== 'decorators'),
            )
          : owner.metadata,
        story.id,
      );
      const extracted = await extractStorySource(story, { root: storyRoot, cache: sourceCache });
      for (const dependency of extracted.requirements) dependencies.add(packageName(dependency));
      const source = normalizeSource(
        `// Copyright (c) Microsoft Corporation.\n// Licensed under the MIT license.\n\n${scopeExampleIds(extracted.snippet, story.id).trim()}\n\n${fixedArgs ? `export default function Example() { return <${story.implementationExport} {...${fixedArgs}} />; }` : `export default ${story.implementationExport};`}\n`,
      );
      const filename = `${story.id}.tsx`;
      await fs.writeFile(path.join(exampleDirectory, filename), source);
      const binding = `Example${imports.length}`;
      pageImports.push(`import ${binding} from '../examples/${story.id}';`);
      pageBindings.push(`${JSON.stringify(story.id)}: ${binding}`);
      imports.push(`${JSON.stringify(story.id)}: ${binding}`);
      const description = await readStoryDescriptions(
        implementationFile,
        story.implementationExport,
      );
      page.examples.push({
        id: story.id,
        exportName: story.exportName,
        name: story.name,
        origin: story.origin,
        originalSource: story.implementationFile,
        description: description.description || extracted.description,
        sourcePath: `source/examples/${filename}`,
        source,
        sha256: createHash('sha256').update(source).digest('hex'),
        dependencies: extracted.requirements,
      });
    }
    if (component) {
      const defaults = page.examples.filter((example) => example.exportName === 'Default');
      if (defaults.length !== 1)
        throw new Error(
          `${scope.component}: expected one selected Default example, found ${defaults.length}.`,
        );
      page.defaultExampleId = defaults[0].id;
      page.examples = [defaults[0], ...page.examples.filter((example) => example !== defaults[0])];
      if (page.kind === 'components')
        page.details = await readComponentDetails({
          page,
          component,
          storyRoot,
          repositoryRoot,
          fluentRef,
          storybookBase: storybookPublished ? `${basePath}storybook/` : undefined,
          exampleHeadingId,
        });
    }
    const pageModuleDirectory = path.join(cacheDirectory, 'pages');
    await fs.mkdir(pageModuleDirectory, { recursive: true });
    if (component)
      await fs.writeFile(
        path.join(pageModuleDirectory, `${scope.component}.ts`),
        `import type { ComponentType } from 'react';\n${pageImports.join('\n')}\nexport const examples = {${pageBindings.join(',')}} satisfies Record<string, ComponentType>;\n`,
      );
    if (component)
      loaders.push(
        `${JSON.stringify(scope.component)}: () => import('./pages/${scope.component}')`,
      );
    for (const source of scope.sources ?? []) {
      const name = path.basename(source);
      page.templateSources.push({
        name,
        path: `source/templates/${scope.id}/${name}`,
        source: normalizeSource(await fs.readFile(path.join(storyRoot, source), 'utf8')),
      });
    }
    pages.push(page);
  }
  registry.push(
    `export const loadExamples = {${loaders.join(',')}} satisfies Record<string, () => Promise<{ examples: Record<string, ComponentType> }>>;`,
  );
  const registryFile = path.join(cacheDirectory, 'registry.ts');
  await fs.writeFile(registryFile, `${registry.join('\n')}\n`);
  if (dependencies.has('react-window')) dependencies.add('@types/react-window');
  const metadata = {
    schemaVersion: 1,
    documentation,
    agentPrompt: (
      await fs.readFile(path.join(appRoot, 'content/data/AgentPrompt.md'), 'utf8')
    ).trim(),
    basePath,
    versions: Object.fromEntries(
      [...dependencies].sort().map((name) => [name, packageManifest(name).version]),
    ),
    fluentSource: { repository: 'https://github.com/microsoft/fluentui', ref: fluentRef },
    coreaiSourceRef: git(['rev-parse', 'HEAD'], repositoryRoot),
    runtimePackages: {},
    scope: pageScope.map((page) => page.component).filter(Boolean),
    excludedFluentPackages: inventory.scope.excludedFluentPackages,
    coverage,
  };
  const allExamples = new Map(
    pages.flatMap((page) => page.examples).map((example) => [example.id, example]),
  );
  const foundationData = await readFoundationData(appRoot);
  const foundationDataFile = path.join(cacheDirectory, 'foundation-data.ts');
  await fs.writeFile(
    foundationDataFile,
    `import type { FoundationData } from '../../src/reference-proof/FoundationTypes';\nexport const foundationData = ${JSON.stringify(foundationData, null, 2)} satisfies FoundationData;\n`,
  );
  const runtimeConfigFile = path.join(cacheDirectory, 'runtime-config.ts');
  const exportTooling = [
    '@types/react',
    '@types/react-dom',
    '@vitejs/plugin-react',
    'typescript',
    'vite',
  ];
  await fs.writeFile(
    runtimeConfigFile,
    [
      `export const storybookBase = ${JSON.stringify(storybookPublished ? `${basePath}storybook/` : '')};`,
      `export const packageVersions: Record<string, string> = ${JSON.stringify({
        ...metadata.versions,
        ...Object.fromEntries(exportTooling.map((name) => [name, installedVersion(name)])),
      })};`,
      `export const providerSource = ${JSON.stringify(providerSource)};`,
      '',
    ].join('\n'),
  );
  const generated = await standaloneSections({
    appRoot,
    pages,
    versions: metadata.versions,
    providerSource,
    fence: codeFence,
    foundationData,
  });
  const illiconDirectory = path.join(repositoryRoot, 'packages/react-components/illicons');
  const illiconManifest = JSON.parse(
    await fs.readFile(path.join(illiconDirectory, 'manifest.json'), 'utf8'),
  );
  const illiconEntries = illiconManifest.icons;
  const markdownLabel = (value) => value.replace(/[\\[\]*_`<>]/g, '\\$&');
  generated['illicon-catalog'] = illiconEntries
    .map(
      (icon) =>
        `### ${markdownLabel(icon.title)}\n\n![${markdownLabel(icon.title)}](${basePath}assets/illicons/${icon.file})\n\n[Download original SVG](${basePath}assets/illicons/${icon.file})\n\nTags: ${icon.tags.map(markdownLabel).join(', ') || 'none'}.`,
    )
    .join('\n\n');
  generated['component-index'] = pages
    .filter((page) => page.kind === 'components' && page.renderer !== 'component-index')
    .sort((first, second) => first.label.localeCompare(second.label))
    .map((page) => {
      const origin = componentOrigins[page.details?.origin];
      return `- [${markdownLabel(page.label)}](/${page.route}.md)${origin ? ` (${origin.label})` : ''}: ${page.summary}`;
    })
    .join('\n');
  const mergedSections = mergedTemplateSections(pages);
  Object.assign(generated, mergedSections.generated);
  addRelatedSections(pages, generated);
  for (const page of pages) {
    if (page.standalone) {
      Object.assign(
        page,
        await resolveStandalonePage(page, { pages, basePath, generated, allExamples }),
      );
      const mergedExamples = mergedSections.examples.get(page.route);
      if (mergedExamples) {
        page.examples.push(...mergedExamples);
        page.showMergedPreviews = true;
      }
    } else {
      page.guidance = await expandStandaloneMarkdown(page.guidance, {
        route: page.route,
        pages,
        basePath,
        generated,
        fence: codeFence,
      });
    }
  }
  await build({
    configFile: false,
    root: appRoot,
    base: basePath,
    publicDir: false,
    plugins: [
      react(),
      {
        name: 'coreai:reference-proof-examples',
        resolveId(id) {
          if (id === 'virtual:reference-proof-examples') return registryFile;
          if (id === 'virtual:reference-foundation-data') return foundationDataFile;
          if (id === 'virtual:docsite-runtime-config') return runtimeConfigFile;
        },
      },
      {
        name: 'coreai:reference-proof-runtime-peers',
        async generateBundle() {
          const modules = [...this.getModuleIds()].filter((id) => !id.startsWith('\0'));
          if (
            modules.some((id) =>
              /\/node_modules\/(?:@storybook\/|storybook\/)/.test(id.replaceAll('\\', '/')),
            )
          ) {
            this.error('Storybook runtime code must not ship in the reference proof.');
          }
          for (const name of ['react', 'react-dom', '@fluentui/react-components']) {
            const marker = `/node_modules/${name}/`;
            const roots = new Set(
              modules
                .map((id) => id.replaceAll('\\', '/'))
                .filter((id) => id.includes(marker))
                .map((id) =>
                  path.normalize(id.slice(0, id.lastIndexOf(marker) + marker.length - 1)),
                ),
            );
            if (roots.size !== 1) {
              this.error(`Expected one bundled ${name} installation; found ${roots.size}.`);
            }
            const [root] = roots;
            const { version } = JSON.parse(
              await fs.readFile(path.join(root, 'package.json'), 'utf8'),
            );
            if (version !== metadata.versions[name]) {
              this.error(`Bundled ${name}@${version} differs from the documented package version.`);
            }
            metadata.runtimePackages[name] = { version, installations: roots.size };
          }
        },
      },
    ],
    resolve: {
      dedupe: ['react', 'react-dom', '@fluentui/react-components', '@fluentui/react-icons'],
    },
    build: {
      outDir,
      emptyOutDir: true,
      manifest: true,
      rollupOptions: { input: path.join(appRoot, 'src/reference-proof/Main.tsx') },
    },
  });
  const manifest = JSON.parse(await fs.readFile(path.join(outDir, '.vite/manifest.json'), 'utf8'));
  const entry = Object.values(manifest).find((entry) => entry.isEntry);
  if (!entry) throw new Error('Reference proof bundle has no entry point.');
  const assets = { entry: entry.file, css: entry.css ?? [] };
  const bundleScript = async (input, define = {}) => {
    const bundle = await build({
      configFile: false,
      root: appRoot,
      logLevel: 'error',
      define,
      build: {
        write: false,
        rollupOptions: {
          input: path.join(appRoot, input),
          output: { format: 'iife', inlineDynamicImports: true },
        },
      },
    });
    const chunk = bundle.output.find((output) => output.type === 'chunk');
    if (!chunk) throw new Error(`${input} bundle has no script.`);
    return chunk.code;
  };
  const customThemeScript = await bundleScript('src/theme/initial-custom-theme.mjs');
  const customThemeFile = `assets/custom-theme-${createHash('sha256').update(customThemeScript).digest('hex').slice(0, 12)}.js`;
  await fs.writeFile(path.join(outDir, customThemeFile), customThemeScript);
  assets.initialThemeScript = (
    await bundleScript('src/theme/initial-theme.mjs', {
      __CUSTOM_THEME_URL__: JSON.stringify(`${metadata.basePath}${customThemeFile}`),
    })
  ).replace(/<\/script/gi, '<\\/script');
  const { coreaiLightTheme, coreaiDarkTheme, azureLightTheme, azureDarkTheme } =
    await import('@coreai-ds/react-components');
  const stylesheets = await Promise.all(
    assets.css.map((filename) => fs.readFile(path.join(outDir, filename), 'utf8')),
  );
  assets.initialThemeStyles = initialThemeStyles(
    {
      coreai: { light: coreaiLightTheme, dark: coreaiDarkTheme },
      azure: { light: azureLightTheme, dark: azureDarkTheme },
    },
    stylesheets.join('\n'),
  );
  const write = async (filename, content) => {
    const target = path.join(outDir, filename);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, content);
  };
  await write(
    'playground/index.html',
    await buildPlayground({
      appRoot,
      basePath,
      outDir,
      runtimeConfigFile,
      initialThemeScript: assets.initialThemeScript,
      themeStyles: (css) =>
        initialThemeStyles(
          {
            coreai: { light: coreaiLightTheme, dark: coreaiDarkTheme },
            azure: { light: azureLightTheme, dark: azureDarkTheme },
          },
          css,
        ),
    }),
  );
  for (const icon of illiconEntries) {
    await write(
      `assets/illicons/${icon.file}`,
      await fs.readFile(path.join(illiconDirectory, icon.file)),
    );
  }
  const catalogGroups = groupNavigationEntries(
    pages.map((page) => ({
      path: `/${page.route}${page.route ? '/' : ''}`,
      title: page.label,
      page,
    })),
  );
  const navigationGroups = catalogGroups
    .map((group) => ({ ...group, items: group.items.filter(({ page }) => !page.mergedInto) }))
    .filter((group) => group.items.length);
  const orderedPages = catalogGroups.flatMap((group) => group.items.map((entry) => entry.page));
  const paginationSequence = navigationGroups
    .flatMap((group) => group.items)
    .filter(({ page }) => page.renderer !== 'home');
  const searchEntries = navigationGroups.flatMap((group) =>
    group.items.map(({ path, title, page }) => ({
      path,
      title,
      summary: searchableGuidance(page.summary),
      searchText: searchableGuidance(page.guidance),
    })),
  );
  // Pages inline only titles and summaries; full text is one cacheable file the search dialog fetches.
  const searchTextJson = JSON.stringify(
    Object.fromEntries(searchEntries.map((entry) => [entry.path, entry.searchText])),
  );
  assets.searchText = `assets/search-text-${createHash('sha256').update(searchTextJson).digest('hex').slice(0, 12)}.json`;
  await write(assets.searchText, searchTextJson);
  const searchIndex = JSON.stringify(
    searchEntries.map(({ path, title, summary }) => ({ path, title, summary })),
  ).replaceAll('<', '\\u003c');
  const navigation = (currentPath) =>
    navigationGroups
      .map((group) => {
        const items = group.items;
        const active = items.some(
          ({ page }) => `${page.route}${page.route ? '/' : ''}` === currentPath,
        );
        const open = group.value === 'getting-started' || active;
        return (
          `<details${open ? ' open' : ''} class="reference-nav-group" data-shell-fallback><summary>${group.label}<svg class="reference-nav-chevron" fill="currentColor" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path d="M7.65 4.15c.2-.2.5-.2.7 0l5.49 5.46c.21.22.21.57 0 .78l-5.49 5.47a.5.5 0 0 1-.7-.71L12.8 10 7.65 4.85a.5.5 0 0 1 0-.7" fill="currentColor"></path></svg></summary>` +
          items
            .map(({ page, title }) => {
              const pagePath = `${page.route}${page.route ? '/' : ''}`;
              return `<a class="reference-nav-link" data-navigation-entry data-navigation-summary="${escapeHtml(page.summary)}"${pagePath === currentPath ? ' aria-current="page"' : ''} href="${basePath}${pagePath}"><span>${escapeHtml(title)}</span></a>`;
            })
            .join('') +
          '</details>'
        );
      })
      .join('');
  const indexPages = [];
  for (const page of orderedPages) {
    const markdown = pageMarkdown(page, metadata);
    const markdownPath = page.route ? `${page.route}.md` : 'index.md';
    const htmlPath = page.route ? `${page.route}/` : '';
    let body = `${page.singlePreview ? '<div data-single-preview></div>' : ''}`;
    body += page.standalone
      ? standalonePageHtml(page, { ...metadata, pages })
      : `${componentPageGuidanceHtml(page, { ...metadata, pages })}\n${renderGuidance(implementationMarkdown(page, metadata, '/')).html}`;
    for (const example of page.standalone ? [] : page.examples) {
      if (example.id !== page.defaultExampleId) body += exampleHtml(example, basePath);
      await write(example.sourcePath, example.source);
    }
    for (const [index, source] of page.templateSources.entries()) {
      body += `<section class="reference-template-source"><h2>Template source: ${escapeHtml(source.name)}</h2><p>Copy this file into your app. Do not import this template from the package.</p>
${sourceHtml(source.source, `template-${page.id}-${index}`, source.path, basePath)}</section>`;
      await write(source.path, source.source);
    }
    const sequenceIndex = paginationSequence.findIndex((entry) => entry.page === page);
    if (sequenceIndex >= 0)
      body += paginationHtml(
        paginationSequence[sequenceIndex - 1],
        paginationSequence[sequenceIndex + 1],
        basePath,
      );
    await write(markdownPath, markdown);
    const mergedDestination = page.mergedInto
      ? `${basePath}${page.mergedInto}/#${mergedSectionId(page)}`
      : undefined;
    await write(
      `${htmlPath}index.html`,
      mergedDestination
        ? redirectHtml(mergedDestination, page.title, basePath)
        : shell(
            page.title,
            body,
            metadata,
            assets,
            navigation(htmlPath),
            searchIndex,
            htmlPath,
            markdownPath,
          ),
    );
    for (const alias of page.aliases) {
      const destination = mergedDestination ?? `${basePath}${htmlPath}`;
      await write(`${alias.slice(1)}index.html`, redirectHtml(destination, page.title, basePath));
      await write(`${alias.slice(1, -1)}.md`, markdown);
    }
    for (const id of page.legacyIds) await write(`llms/${id}.md`, markdown);
    indexPages.push({
      ...page,
      guidance: undefined,
      details: page.details
        ? { origin: page.details.origin, libraries: page.details.libraries }
        : undefined,
      htmlPath,
      markdownPath,
      examples: page.examples.map((example) => ({ ...example, source: undefined })),
      templateSources: page.templateSources.map((source) => ({ ...source, source: undefined })),
    });
  }
  await write('source/setup/App.tsx', providerSource);
  await write('agent-prompt.txt', metadata.agentPrompt);
  await write('source/package/SKILL.md', skillSource);
  await write(
    'version.json',
    `${JSON.stringify({ schemaVersion: 1, ...documentation, sourceRef: metadata.coreaiSourceRef }, null, 2)}\n`,
  );
  for (const mode of ['light', 'dark']) {
    await write(
      `assets/material-1-${mode}.png`,
      await fs.readFile(path.join(appRoot, `public/assets/material-1-${mode}.png`)),
    );
  }
  await write(
    'assets/favicon.svg',
    await fs.readFile(path.join(appRoot, 'public/assets/favicon.svg')),
  );
  for (const frame of [
    'single-logo-effect1-white.png',
    'single-logo-effect2-white.png',
    'single-logo-effect3-white.png',
    'single-logo-effect4-white.png',
  ]) {
    await write(
      `logo-effects/${frame}`,
      await fs.readFile(path.join(appRoot, 'public/logo-effects', frame)),
    );
  }
  const listing = navigationGroups
    .map(
      (group) =>
        `### ${group.label}\n\n${group.items
          .map(
            ({ page, title }) =>
              `- [${title}](${basePath}${page.route ? `${page.route}.md` : 'index.md'}): ${page.summary}`,
          )
          .join('\n')}`,
    )
    .join('\n');
  const introduction = `# CoreAI design system\n\nHelp designers code and help engineers design.\n\nExplore component guidance, working examples, and copy-and-adapt templates. This catalog contains ${pages.length} pages and ${imports.length} examples.\n\n[Get started](${basePath}guides/Package.md)\n\n${listing}\n`;
  await write(
    'llms.txt',
    `# CoreAI documentation for agents\n\nLast updated ${documentation.lastUpdated}; documented @coreai-ds/react-components v${documentation.packageVersion}.\n\nUse ordinary HTTPS GET to read these static Markdown files. Reading needs no login or client connection. Install or update the repository skill before implementing UI; preserve local instructions.\n\n## Start here\n\n- [Build metadata](${basePath}version.json): check lastUpdated once per task, then review the dated changelog if it changed.\n- [Site updates](${basePath}overview/Changelog.md): dated guidance and maintenance changes.\n- [Reusable skill and agent workflow](${basePath}source/package/SKILL.md): review and install or update before UI work; targeted retrieval, timestamp checks, imports, and fallbacks.\n- [Working with agents](${basePath}overview/Introduction.md#working-with-agents): starter prompt and skill setup.\n- [Starter prompt](${basePath}agent-prompt.txt): add the user's task and paste into an agent.\n- [Exact routes and source metadata](${basePath}llms/index.json): use only when needed; do not fetch every page.\n\nFetch this index once per task. Choose the relevant pages below; reuse fetched documents. Human directory URLs map to .md files, preserving ${basePath}; the homepage maps to ${basePath}index.md. CoreAI UX guidance overrides upstream demonstrations. Check installed package versions before implementing. Templates are copy-and-adapt source, not package exports. Report retrieval failures; never invent APIs.\n\n${introduction}\n## Build metadata\n\n- Last updated: ${documentation.lastUpdated}\n\n${Object.entries(
      metadata.versions,
    )
      .map(([name, version]) => `- ${name}: ${version}`)
      .join(
        '\n',
      )}\n\nFluent source: ${metadata.fluentSource.repository}/tree/${fluentRef}\n\n[Coverage and provenance](${basePath}llms/index.json)\n\nCoreAI guidance takes precedence over upstream API examples. Templates are copyable source, not package exports.\n`,
  );
  await write(
    'llms/index.json',
    `${JSON.stringify({ ...metadata, pages: indexPages }, null, 2)}\n`,
  );
  await write('.nojekyll', '');
  if (storybookPublished)
    await fs.cp(storybookBuild, path.join(outDir, 'storybook'), { recursive: true });
  for (const filename of ['paper-shaders-license.txt', 'paper-shaders-notice.txt']) {
    await write(
      `third-party/${filename}`,
      await fs.readFile(path.join(appRoot, 'public/third-party', filename)),
    );
  }
  await write(
    'THIRD-PARTY-NOTICES.txt',
    `Examples and component accessibility specs include Microsoft Fluent UI source from ${metadata.fluentSource.repository}/tree/${fluentRef}.\nCoreAI and Fluent UI examples are licensed under the MIT license.\n\nPaper Shaders is used by the documentation site's visual effects, not by the component package.\nLicense: ${basePath}third-party/paper-shaders-license.txt\nNotice: ${basePath}third-party/paper-shaders-notice.txt\n\n${await fs.readFile(path.join(path.dirname(require.resolve('@fluentui/react-components/package.json')), 'LICENSE'), 'utf8')}`,
  );
  console.log(
    `Reference proof: ${pages.length} pages, ${imports.length} executable examples, base ${basePath}\n${outDir}`,
  );
  return { ...metadata, pages: indexPages };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const { values } = parseArgs({ options: { base: { type: 'string', default: '/' } } });
  await buildReferenceProof({ basePath: values.base });
}
