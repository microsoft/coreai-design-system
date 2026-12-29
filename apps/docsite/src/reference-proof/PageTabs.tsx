// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import { createPortal } from 'react-dom';
import { CodeBlock, Tab, TabList } from '@coreai-ds/react-components';
import { readStoredValue, writeStoredValue, revealFragment } from '../BrowserState.mjs';
import { ExampleActions } from './ExampleActions';
import './PageTabs.css';

export type PageTab = 'usage' | 'specifications' | 'samples' | 'accessibility';

const detailedTabLabels: Record<PageTab, string> = {
  usage: 'Guidelines',
  specifications: 'Specifications',
  samples: 'Code',
  accessibility: 'Accessibility',
};
const tabLabels: Record<PageTab, string> = {
  ...detailedTabLabels,
  usage: 'Guidance',
  samples: 'Samples',
};

export interface PageTabTargets {
  host: HTMLElement;
  usage: HTMLElement;
  samples: HTMLElement;
  panels: Partial<Record<PageTab, HTMLElement>>;
  tabs: PageTab[];
  detailed: boolean;
  contents?: HTMLElement;
  prefix: string;
  showcase?: {
    host: HTMLElement;
    preview: HTMLElement;
    sample: HTMLElement;
    previewHome: {
      parent: HTMLElement;
      nextSibling: ChildNode | null;
    };
    defaultId: string;
    options: {
      id: string;
      label: string;
    }[];
  };
  inlinePreviews: {
    preview: HTMLElement;
    home: Comment;
    sample: HTMLElement;
  }[];
  codeBlocks: {
    host: HTMLElement;
    code: string;
    language: string;
    example?: SampleExample;
  }[];
}

export interface SampleExample {
  id: string;
  name: string;
  actions: HTMLElement;
  /** True when the sample shows a live preview, so its source can start collapsed. */
  previewed: boolean;
}

function sampleHeading(heading: HTMLElement, preserveIds = false) {
  const level = Math.max(3, Number(heading.tagName.slice(1)));
  const label = document.createElement(`h${level}`);
  for (const { name, value } of [...heading.attributes]) {
    if (preserveIds || name !== 'id') label.setAttribute(name, value);
  }
  label.innerHTML = heading.innerHTML;
  if (!preserveIds)
    label.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
  return label;
}

function codeLanguage(code: HTMLElement, download: HTMLAnchorElement | null) {
  const className = [...code.classList].find((name) => name.startsWith('language-'));
  if (className) return className.slice('language-'.length);
  const extension = download?.pathname.split('.').at(-1)?.toLowerCase();
  if (extension && ['css', 'html', 'js', 'json', 'jsx', 'ts', 'tsx'].includes(extension)) {
    return extension;
  }
  return code.id.startsWith('source-') ? 'tsx' : 'plaintext';
}

function headingBefore(source: HTMLElement, code: HTMLElement) {
  return [...source.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6')]
    .filter((heading) => heading.compareDocumentPosition(code) & Node.DOCUMENT_POSITION_FOLLOWING)
    .at(-1);
}

function sourceLink(pre: HTMLElement, section: HTMLElement) {
  const preceding =
    pre.previousElementSibling?.querySelector<HTMLAnchorElement>('a[href*="source/"]');
  return preceding ?? section.querySelector<HTMLAnchorElement>('a[href*="source/"]');
}

function sourceDownload(source: HTMLAnchorElement | null) {
  if (!source) return null;
  const link = document.createElement('a');
  link.className = 'reference-sample-download';
  link.href = source.getAttribute('href') ?? source.href;
  link.textContent = 'Download source';
  const filename = new URL(link.href, window.location.href).pathname.split('/').at(-1);
  link.setAttribute('download', source.getAttribute('download') || filename || '');
  return link;
}

function removeSourceChrome(pre: HTMLElement, source: HTMLAnchorElement | null) {
  const details = pre.closest('.reference-basic-source');
  if (details) {
    details.remove();
    return;
  }
  const sourceChrome = source?.closest('.source-actions, p');
  if (sourceChrome && sourceChrome !== pre.parentElement) sourceChrome.remove();
  pre.parentElement?.querySelector(':scope > .source-actions')?.remove();
  pre.remove();
}

function removeEmptySourceHeading(heading: HTMLElement) {
  const section = heading.closest<HTMLElement>('.guidance-section');
  if (
    section?.firstElementChild === heading &&
    [...section.childNodes].every((node) => node === heading || !node.textContent?.trim())
  ) {
    section.remove();
    return;
  }
  for (let sibling = heading.nextSibling; sibling; sibling = sibling.nextSibling) {
    if (sibling instanceof HTMLHeadingElement) break;
    if (sibling.textContent?.trim()) return;
  }
  heading.remove();
}

function removeEmptyGuidanceSections(root: HTMLElement) {
  const sections = [...root.querySelectorAll<HTMLElement>('.guidance-section')].reverse();
  for (const section of sections) {
    const heading = section.firstElementChild;
    if (
      heading &&
      /^H[1-6]$/.test(heading.tagName) &&
      [...section.childNodes].every((node) => node === heading || !node.textContent?.trim())
    ) {
      section.remove();
    }
  }
}

function inlineCodeBlocks(panel: HTMLElement, codeBlocks: PageTabTargets['codeBlocks']) {
  for (const pre of panel.querySelectorAll<HTMLElement>('pre')) {
    const code = pre.querySelector<HTMLElement>('code') ?? pre;
    const host = document.createElement('div');
    host.className = 'reference-page-code-block-host';
    pre.replaceWith(host);
    codeBlocks.push({ host, code: code.textContent ?? '', language: codeLanguage(code, null) });
  }
}

function extractSamples(
  source: HTMLElement,
  samples: HTMLElement,
  codeBlocks: PageTabTargets['codeBlocks'],
  {
    movePreviews = false,
    inlinePreviews,
    preserveHeadingIds = false,
    removeSources = false,
    exampleIds,
  }: {
    movePreviews?: boolean;
    inlinePreviews?: PageTabTargets['inlinePreviews'];
    preserveHeadingIds?: boolean;
    removeSources?: boolean;
    exampleIds?: ReadonlySet<string>;
  } = {},
) {
  const groups = new Map<Element, HTMLElement>();
  const sourceHeadings = new Set<HTMLElement>();
  const sourceBlocks = [...source.querySelectorAll<HTMLElement>('pre')].filter(
    (pre) => !pre.closest('[data-example-id]'),
  );
  for (const pre of sourceBlocks) {
    const section =
      pre.closest<HTMLElement>('.example, .reference-template-source, .guidance-section') ?? source;
    const heading =
      section.querySelector<HTMLElement>(
        ':scope > h1,:scope > h2,:scope > h3,:scope > h4,:scope > h5,:scope > h6',
      ) ?? headingBefore(source, pre);
    const context = heading ?? section;
    if (heading) sourceHeadings.add(heading);
    let group = groups.get(context);
    if (!group) {
      group = document.createElement('section');
      group.className = 'reference-sample-section';
      const header = document.createElement('div');
      header.className = 'reference-sample-header';
      if (heading) {
        header.append(sampleHeading(heading, preserveHeadingIds));
        group.setAttribute('aria-label', heading.textContent?.trim() ?? '');
      }
      const downloadSource = sourceLink(pre, section);
      const download = sourceDownload(downloadSource);
      if (download) header.append(download);
      group.append(header);
      const preview = movePreviews
        ? section.querySelector<HTMLElement>(':scope > .preview[data-example-id]')
        : null;
      if (preview && inlinePreviews) {
        const home = document.createComment('');
        preview.after(home);
        inlinePreviews.push({ preview, home, sample: group });
      } else if (preview) {
        group.append(preview);
      }
      samples.append(group);
      groups.set(context, group);
    }
    const code = pre.querySelector<HTMLElement>('code') ?? pre;
    const downloadSource = sourceLink(pre, section);
    const host = document.createElement('div');
    host.className = 'reference-page-code-block-host';
    const sourceId = code.id || pre.id;
    if (sourceId) host.id = sourceId;
    const exampleId = sourceId?.replace(/^source-/, '');
    let example: SampleExample | undefined;
    if (exampleId && exampleId !== sourceId && exampleIds?.has(exampleId)) {
      const actions = document.createElement('div');
      actions.className = 'reference-sample-actions-host';
      group.append(actions);
      example = {
        id: exampleId,
        name: group.getAttribute('aria-label') || exampleId,
        actions,
        previewed: false,
      };
    }
    group.append(host);
    codeBlocks.push({
      host,
      code: code.textContent ?? '',
      language: codeLanguage(code, downloadSource),
      example,
    });
    if (removeSources) removeSourceChrome(pre, downloadSource);
  }
  if (removeSources) {
    for (const heading of sourceHeadings) {
      if (heading.parentElement) removeEmptySourceHeading(heading);
    }
  }
  return [...groups.values()];
}

export function preparePageTabs(root: HTMLElement): PageTabTargets | null {
  const introduction = root.querySelector<HTMLElement>('.reference-page-introduction');
  const header = introduction?.querySelector<HTMLElement>('[data-page-header]');
  if (!introduction || !header || header.hidden) return null;
  const article = introduction.querySelector<HTMLElement>('.standalone-guidance');
  const basic = introduction.querySelector<HTMLElement>('[data-basic-example]');
  const compactSamples = !root.querySelector(
    '[data-page-widget="colors"], [data-page-widget="typography"]',
  );
  const showcaseOptions = [...root.querySelectorAll<HTMLElement>('.example')].flatMap((example) => {
    const preview = example.querySelector<HTMLElement>(':scope > .preview[data-example-id]');
    const heading = example.querySelector<HTMLElement>(
      ':scope > h1,:scope > h2,:scope > h3,:scope > h4,:scope > h5,:scope > h6',
    );
    const id = preview?.dataset.exampleId;
    const label = heading?.textContent?.trim();
    return id && label ? [{ id, label }] : [];
  });
  if (!basic && !article?.querySelector('pre')) return null;
  const exampleIds = new Set(
    [...root.querySelectorAll<HTMLElement>('.preview[data-example-id]')].map(
      (preview) => preview.dataset.exampleId as string,
    ),
  );
  if (
    article &&
    [...article.querySelectorAll<HTMLElement>('[data-page-widget]')].some(
      (widget) =>
        ![
          'colors',
          'color-accessibility',
          'data-visualization',
          'font-families',
          'typography',
        ].includes(widget.dataset.pageWidget ?? ''),
    )
  )
    return null;

  const host = document.createElement('div');
  host.className = 'reference-page-tabs';
  const usage = document.createElement('div');
  const samples = document.createElement('div');
  const references = document.createElement('div');
  const codeBlocks: PageTabTargets['codeBlocks'] = [];
  const inlinePreviews: PageTabTargets['inlinePreviews'] = [];
  const prefix = `${header.dataset.headingId}-content`;
  const panels: PageTabTargets['panels'] = { usage, samples };
  for (const section of introduction.querySelectorAll<HTMLElement>(
    ':scope > [data-component-tab]',
  )) {
    const name = section.dataset.componentTab as PageTab;
    const panel = document.createElement('div');
    panel.append(...section.childNodes);
    inlineCodeBlocks(panel, codeBlocks);
    panels[name] = panel;
    section.remove();
  }
  const detailed = introduction.classList.contains('reference-page--detailed');
  const tabs = (['usage', 'specifications', 'samples', 'accessibility'] as const).filter(
    (name) => panels[name],
  );
  for (const name of tabs) {
    const panel = panels[name] as HTMLElement;
    panel.classList.add('reference-page-panel');
    panel.dataset.pagePanel = name;
    panel.id = `${prefix}-${name}-panel`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `${prefix}-${name}-tab`);
    panel.tabIndex = 0;
    panel.hidden = name !== 'usage';
  }

  for (const child of [...introduction.children]) {
    if (child !== header) usage.append(child);
  }
  const source = basic?.querySelector<HTMLDetailsElement>('.reference-basic-source');
  let defaultSample: HTMLElement | undefined;
  if (source && basic) {
    [defaultSample] = extractSamples(basic, samples, codeBlocks, {
      removeSources: true,
      exampleIds,
    });
    for (const paragraph of basic.querySelectorAll(':scope > p')) {
      if (paragraph.textContent?.startsWith('Source: ')) paragraph.remove();
    }
  }
  const api = usage.querySelector<HTMLElement>('.reference-api');
  if (api) {
    extractSamples(api, references, codeBlocks, { exampleIds });
    api.remove();
  }
  const markdown = usage.querySelector<HTMLElement>('.component-markdown, .standalone-guidance');
  if (markdown) {
    extractSamples(markdown, references, codeBlocks, {
      movePreviews: true,
      inlinePreviews: markdown.hasAttribute('data-inline-example-list')
        ? inlinePreviews
        : undefined,
      removeSources: true,
      exampleIds,
    });
  }
  for (const child of [...root.children]) {
    if (
      child === introduction ||
      child.matches(
        '.reference-footer, .reference-pagination, [data-single-preview], [data-agent-discovery]',
      )
    )
      continue;
    extractSamples(
      child as HTMLElement,
      child.matches('.example') ? samples : references,
      codeBlocks,
      {
        movePreviews: true,
        preserveHeadingIds: true,
        exampleIds,
      },
    );
    child.remove();
  }
  samples.append(...references.children);
  removeEmptyGuidanceSections(usage);
  if (!compactSamples) {
    samples
      .querySelectorAll<HTMLAnchorElement>('.reference-sample-download')
      .forEach((link) => link.remove());
  }
  if (!samples.childElementCount) {
    introduction.append(...usage.children);
    return null;
  }
  let showcase: PageTabTargets['showcase'];
  if (basic && showcaseOptions.length) {
    const heading = basic.querySelector<HTMLElement>(
      ':scope > h1,:scope > h2,:scope > h3,:scope > h4,:scope > h5,:scope > h6',
    );
    const preview = basic.querySelector<HTMLElement>(':scope > .preview[data-example-id]');
    const defaultId = preview?.dataset.exampleId;
    if (heading && preview && defaultId && defaultSample) {
      const showcaseHost = document.createElement('span');
      showcaseHost.className = 'reference-showcase-toolbar-host';
      basic.classList.add('reference-showcase-frame');
      heading.replaceChildren(showcaseHost);
      showcase = {
        host: showcaseHost,
        preview,
        sample: defaultSample,
        previewHome: {
          parent: preview.parentElement ?? basic,
          nextSibling: preview.nextSibling,
        },
        defaultId,
        options: showcaseOptions,
      };
    }
  }
  const panelElements = tabs.map((name) => panels[name] as HTMLElement);
  const previewedSamples = new Set<Element | undefined>([
    ...inlinePreviews.map(({ sample }) => sample),
    showcase?.sample,
  ]);
  for (const { host, example } of codeBlocks) {
    const sample = host.parentElement;
    if (example && sample)
      example.previewed =
        previewedSamples.has(sample) || Boolean(sample.querySelector(':scope > .preview'));
  }
  if (!detailed) {
    introduction.append(host, ...panelElements);
    return {
      host,
      usage,
      samples,
      panels,
      tabs,
      detailed,
      prefix,
      showcase,
      inlinePreviews,
      codeBlocks,
    };
  }
  const body = document.createElement('div');
  body.className = 'reference-page-body';
  const column = document.createElement('div');
  column.className = 'reference-page-body__panels';
  column.append(...panelElements);
  const contents = document.createElement('aside');
  contents.className = 'reference-page-contents';
  contents.setAttribute('aria-label', 'On this page');
  body.append(column, contents);
  introduction.classList.add('reference-page-introduction--detailed');
  introduction.append(host, body);
  return {
    host,
    usage,
    samples,
    panels,
    tabs,
    detailed,
    contents,
    prefix,
    showcase,
    inlinePreviews,
    codeBlocks,
  };
}

function hashTarget(hash = window.location.hash): HTMLElement | null {
  return revealFragment(hash);
}

/** The first element after a sample's preview: its actions toolbar, or its source. */
function sampleBody(sample: HTMLElement) {
  return sample.querySelector(
    ':scope > .reference-sample-actions-host, :scope > .reference-page-code-block-host',
  );
}

function tabForElement(targets: PageTabTargets, element: HTMLElement | null) {
  if (!element) return undefined;
  return targets.tabs.find((name) => targets.panels[name]?.contains(element));
}

function tabForHash(targets: PageTabTargets): PageTab | undefined {
  return tabForElement(targets, hashTarget());
}

function storedPageTab(targets: PageTabTargets): PageTab | undefined {
  const value = readStoredValue('sessionStorage', `coreai-docsite-page-tab:${targets.prefix}`);
  return targets.tabs.find((name) => name === value);
}

interface ContentsEntry {
  id: string;
  label: string;
  level: number;
}

function contentsEntries(panel: HTMLElement, prefix: string): ContentsEntry[] {
  const headings = [
    ...panel.querySelectorAll<HTMLElement>(
      'h2, h3[id$="best-practices"], .reference-sample-header > h3',
    ),
  ].filter(
    (heading) =>
      heading.textContent?.trim() &&
      !heading.closest('.reference-showcase-frame') &&
      heading.closest('[hidden]') === panel.closest('[hidden]'),
  );
  // Code lists every sample; prose tabs list their sections, not the sample labels inside them.
  const topLevel =
    panel.dataset.pagePanel === 'samples'
      ? headings
      : headings.filter((heading) => !heading.closest('.reference-sample-header'));
  return topLevel.map((heading, index) => {
    if (!heading.id) heading.id = `${prefix}-section-${index + 1}`;
    return { id: heading.id, label: heading.textContent?.trim() ?? '', level: 2 };
  });
}

const compactContentsQuery = '(max-width: 1280px)';

function useCompactContents() {
  const [compact, setCompact] = React.useState(() => matchMedia(compactContentsQuery).matches);
  React.useEffect(() => {
    const query = matchMedia(compactContentsQuery);
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return compact;
}

function PageContents({ targets, selected }: { targets: PageTabTargets; selected: PageTab }) {
  const [entries, setEntries] = React.useState<ContentsEntry[]>([]);
  const [current, setCurrent] = React.useState<string>();
  const [open, setOpen] = React.useState(false);
  const compact = useCompactContents();
  const chosen = React.useRef<string>(undefined);
  // Without a side column the contents lead the tab content, so reading and focus order match.
  React.useLayoutEffect(() => {
    const aside = targets.contents;
    const body = aside?.parentElement;
    if (!aside || !body) return;
    if (compact) body.prepend(aside);
    else body.append(aside);
  }, [compact, targets]);
  React.useEffect(() => setOpen(false), [selected]);
  React.useLayoutEffect(() => {
    const panel = targets.panels[selected];
    setEntries(panel ? contentsEntries(panel, `${targets.prefix}-${selected}`) : []);
  }, [selected, targets]);
  React.useEffect(() => {
    if (!entries.length) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const headings = entries.flatMap((entry) => {
          const heading = document.getElementById(entry.id);
          return heading ? [{ id: entry.id, top: heading.getBoundingClientRect().top }] : [];
        });
        const visible = (id?: string) =>
          headings.some(
            (heading) => heading.id === id && heading.top >= 0 && heading.top < innerHeight,
          );
        // A clicked entry stays current while its heading is visible, even if it cannot reach the top.
        if (visible(chosen.current)) {
          setCurrent(chosen.current);
          return;
        }
        chosen.current = undefined;
        const scroller =
          targets.panels[selected]?.closest('.app-page') ?? document.scrollingElement;
        const atEnd =
          scroller &&
          scroller.scrollTop > 0 &&
          scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;
        let active = headings[0]?.id;
        for (const heading of headings) if (heading.top <= 120) active = heading.id;
        if (atEnd)
          active = headings.filter((heading) => heading.top < innerHeight).at(-1)?.id ?? active;
        setCurrent(active);
      });
    };
    update();
    document.addEventListener('scroll', update, { capture: true, passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('scroll', update, { capture: true });
      window.removeEventListener('resize', update);
    };
  }, [entries, selected, targets]);
  if (!entries.length) return null;
  const list = (
    <ul>
      {entries.map((entry) => (
        <li key={entry.id}>
          <a
            href={`#${entry.id}`}
            aria-current={entry.id === current ? 'location' : undefined}
            onClick={() => {
              chosen.current = entry.id;
              setCurrent(entry.id);
              setOpen(false);
            }}
          >
            {entry.label}
          </a>
        </li>
      ))}
    </ul>
  );
  if (compact)
    return (
      <nav className="reference-page-contents__nav" aria-labelledby={`${targets.prefix}-contents`}>
        <details
          className="reference-page-contents__disclosure"
          open={open}
          onToggle={(event) => setOpen(event.currentTarget.open)}
        >
          <summary className="reference-page-contents__title" id={`${targets.prefix}-contents`}>
            On this page
          </summary>
          {list}
        </details>
      </nav>
    );
  return (
    <nav className="reference-page-contents__nav" aria-labelledby={`${targets.prefix}-contents`}>
      <p className="reference-page-contents__title" id={`${targets.prefix}-contents`}>
        On this page
      </p>
      {list}
    </nav>
  );
}

export function PageTabs({
  targets,
  title,
  onTabChange,
}: {
  targets: PageTabTargets;
  title: string;
  onTabChange?: (tab: PageTab) => void;
}) {
  const [selected, setSelected] = React.useState<PageTab>(
    () => tabForHash(targets) ?? storedPageTab(targets) ?? 'usage',
  );
  React.useLayoutEffect(() => {
    for (const name of targets.tabs) {
      const panel = targets.panels[name];
      if (panel) panel.hidden = selected !== name;
    }
  }, [selected, targets]);
  React.useLayoutEffect(() => {
    for (const { preview, home, sample } of targets.inlinePreviews) {
      if (selected === 'samples') sample.insertBefore(preview, sampleBody(sample));
      else home.before(preview);
    }
  }, [selected, targets]);
  React.useLayoutEffect(() => {
    const showcase = targets.showcase;
    if (!showcase) return;
    if (selected === 'samples') {
      showcase.sample.insertBefore(showcase.preview, sampleBody(showcase.sample));
      return;
    }
    const { parent, nextSibling } = showcase.previewHome;
    if (nextSibling?.parentNode === parent) parent.insertBefore(showcase.preview, nextSibling);
    else parent.append(showcase.preview);
  }, [selected, targets]);
  React.useLayoutEffect(() => {
    onTabChange?.(selected);
  }, [onTabChange, selected]);
  React.useEffect(() => {
    writeStoredValue('sessionStorage', `coreai-docsite-page-tab:${targets.prefix}`, selected);
  }, [selected, targets.prefix]);
  React.useEffect(() => {
    const revealHash = () => {
      const tab = tabForHash(targets);
      setSelected(tab ?? storedPageTab(targets) ?? 'usage');
      if (tab) requestAnimationFrame(() => hashTarget()?.scrollIntoView({ block: 'start' }));
    };
    const revealLink = (event: MouseEvent) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.download ||
        (link.target && link.target !== '_self')
      )
        return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
      const element = hashTarget(url.hash);
      const tab = tabForElement(targets, element);
      if (tab) setSelected(tab);
      if (element) requestAnimationFrame(() => element.scrollIntoView({ block: 'start' }));
    };
    window.addEventListener('hashchange', revealHash);
    window.addEventListener('popstate', revealHash);
    document.addEventListener('click', revealLink);
    return () => {
      window.removeEventListener('hashchange', revealHash);
      window.removeEventListener('popstate', revealHash);
      document.removeEventListener('click', revealLink);
    };
  }, [targets]);
  return (
    <>
      <TabList
        className="reference-page-tablist"
        appearance="transparent"
        aria-label={`${title} content`}
        selectedValue={selected}
        onTabSelect={(_, data) => setSelected(data.value as PageTab)}
      >
        {targets.tabs.map((value) => (
          <Tab
            key={value}
            value={value}
            id={`${targets.prefix}-${value}-tab`}
            aria-controls={`${targets.prefix}-${value}-panel`}
          >
            {(targets.detailed ? detailedTabLabels : tabLabels)[value]}
          </Tab>
        ))}
      </TabList>
      {targets.contents
        ? createPortal(<PageContents targets={targets} selected={selected} />, targets.contents)
        : null}
      {targets.codeBlocks.map((block, index) =>
        createPortal(
          <CodeBlock
            className="reference-page-code-block"
            code={block.code}
            language={block.language}
          />,
          block.host,
          `${targets.prefix}-code-${index}`,
        ),
      )}
      {targets.codeBlocks.map(({ example, host, code }) =>
        example
          ? createPortal(
              <ExampleActions example={example} code={code} codeHost={host} />,
              example.actions,
              `${targets.prefix}-actions-${example.id}`,
            )
          : null,
      )}
    </>
  );
}
