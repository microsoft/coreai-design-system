// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Badge,
  Button,
  Card,
  CodeBlock,
  CopyButton,
  Link,
  LinkButton,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  SearchBox,
  Text,
  ToggleButton,
} from '@coreai-ds/react-components';
import {
  ArrowDownload20Regular,
  ClipboardTaskListLtr20Regular,
  Code20Regular,
  Copy20Regular,
  DocumentSearch20Regular,
  PaintBrush20Regular,
} from '@fluentui/react-icons';
import { ChevronRight, ExternalIcon } from '../components/Icons';
import type { PageWidgetProps } from './FoundationViews';
import { IntroFeatureCards } from './IntroFeatureCards';
import { ContentHelpCards } from '../components/ContentHelpCards';
import { ContentPrincipleConnector } from '../components/ContentPrincipleConnector';
import { WorkInProgress } from '../components/WorkInProgress';
import { fragmentId } from '../BrowserState.mjs';
import { badgeColors } from './PagePresentation';

interface ResourceItem {
  title: string;
  description: string;
  href: string;
}

interface ResourceGroup {
  id: string;
  title: string;
  headingLevel: 'h2' | 'h3';
  items: ResourceItem[];
}

interface FaqItem {
  id: string;
  question: string;
  answerHtml: string;
}

interface FaqGroup {
  id: string;
  title: string;
  items: FaqItem[];
}

interface PackageSection {
  html: string;
  code?: string;
  language?: string;
}

interface ChangelogSection {
  title: string;
  items: string[];
}

interface ChangelogRelease {
  id: string;
  version?: string;
  date?: string;
  title: string;
  summary?: string;
  introduction?: string;
  sections: ChangelogSection[];
}

interface ContentStep {
  id: string;
  title: string;
  description: string;
  descriptionHtml: string;
  details: string[];
  link?: { href: string; label: string };
}

interface ContentPrinciple {
  id: string;
  title: string;
  description: string;
  examples: Array<{ bad: string; better: string }>;
  details: string[];
}

function documentFrom(sourceHtml: string) {
  return new DOMParser().parseFromString(sourceHtml, 'text/html');
}

function followingUntil(element: Element, stop: (candidate: Element) => boolean) {
  const elements: Element[] = [];
  let candidate = element.nextElementSibling;
  while (candidate && !stop(candidate)) {
    elements.push(candidate);
    candidate = candidate.nextElementSibling;
  }
  return elements;
}

function resourceItems(elements: Element[]) {
  return elements
    .flatMap((element) => [...element.querySelectorAll<HTMLLIElement>('li')])
    .map((item) => {
      const link = item.querySelector<HTMLAnchorElement>('a[href]');
      if (!link) throw new Error('Missing resource link.');
      const title = link.textContent?.trim() ?? '';
      const description = (item.textContent ?? '')
        .slice((item.textContent ?? '').indexOf(title) + title.length)
        .replace(/^:\s*/, '')
        .trim();
      return {
        title,
        description,
        href: link.href,
      };
    });
}

function resourceGroups(sourceHtml: string): ResourceGroup[] {
  const document = documentFrom(sourceHtml);
  const headings = [...document.querySelectorAll('h2, h3')];
  if (!headings.length) {
    return [
      {
        id: 'guidance-resource-links',
        title: '',
        headingLevel: 'h3',
        items: resourceItems([...document.body.children]),
      },
    ];
  }
  const headingLevel = headings.some((heading) => heading.tagName === 'H2') ? 'H2' : 'H3';
  return headings
    .filter((heading) => heading.tagName === headingLevel)
    .map((heading) => ({
      id: heading.id,
      title: heading.textContent?.trim() ?? '',
      headingLevel: headingLevel.toLowerCase() as ResourceGroup['headingLevel'],
      items: resourceItems(
        followingUntil(heading, (candidate) => candidate.tagName === headingLevel),
      ),
    }));
}

function faqGroups(sourceHtml: string): FaqGroup[] {
  const document = documentFrom(sourceHtml);
  return [...document.querySelectorAll('h2')].map((heading) => {
    const section = followingUntil(heading, (candidate) => candidate.tagName === 'H2');
    const items: FaqItem[] = [];
    for (let index = 0; index < section.length; index++) {
      const question = section[index];
      if (question.tagName !== 'H3') continue;
      const answer: Element[] = [];
      for (let answerIndex = index + 1; answerIndex < section.length; answerIndex++) {
        if (section[answerIndex].tagName === 'H3') break;
        answer.push(section[answerIndex]);
      }
      items.push({
        id: question.id,
        question: question.textContent?.trim() ?? '',
        answerHtml: answer.map((element) => element.outerHTML).join(''),
      });
    }
    return {
      id: heading.id,
      title: heading.textContent?.trim() ?? '',
      items,
    };
  });
}

function sectionElements(document: Document, id: string, stopTags: string[]) {
  const heading = document.getElementById(id);
  if (!heading) throw new Error(`Missing package section: ${id}`);
  return followingUntil(heading, (candidate) => stopTags.includes(candidate.tagName));
}

function packageSection(elements: Element[]): PackageSection {
  const code = elements.find((element) => element.tagName === 'PRE')?.querySelector('code');
  return {
    html: elements
      .filter((element) => element.tagName !== 'PRE')
      .map((element) => element.outerHTML)
      .join(''),
    code: code?.textContent ?? undefined,
    language: [...(code?.classList ?? [])]
      .find((className) => className.startsWith('language-'))
      ?.replace('language-', ''),
  };
}

function ResourcesView({ sourceHtml }: PageWidgetProps) {
  const groups = React.useMemo(() => resourceGroups(sourceHtml), [sourceHtml]);
  return (
    <div className="reference-resources-view">
      {groups.map((group) => (
        <section className="page-section" id={group.id} key={group.id}>
          {group.title ? (
            <Text as={group.headingLevel} preset="heading3" foreground={1}>
              {group.title}
            </Text>
          ) : null}
          <div className="resources-grid">
            {group.items.map((resource) => {
              const titleId = `${group.id}-${resource.title.toLowerCase().replace(/\W+/g, '-')}`;
              return (
                <Link
                  className="resource-card-link"
                  key={resource.href}
                  href={resource.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-labelledby={`${titleId}-title`}
                  aria-describedby={`${titleId}-description`}
                >
                  <Card className="resource-card" focusMode="off">
                    <Text
                      as="h3"
                      className="resource-card__title"
                      id={`${titleId}-title`}
                      size={300}
                      weight="semibold"
                      foreground={1}
                    >
                      {resource.title}{' '}
                      <span aria-hidden="true">
                        <ExternalIcon />
                      </span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </Text>
                    <Text as="p" id={`${titleId}-description`} size={200} foreground={3}>
                      {resource.description}
                    </Text>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function IntroAgentCards({ sourceHtml }: PageWidgetProps) {
  const cards = React.useMemo(() => {
    const document = documentFrom(sourceHtml);
    return [...document.querySelectorAll('h3')].map((heading) => {
      const elements = followingUntil(heading, (element) => element.tagName === 'H3');
      const action = elements.flatMap((element) => [...element.querySelectorAll('a')])[0];
      if (!action) throw new Error('Missing agent card action.');
      return {
        id: heading.id,
        title: heading.textContent,
        description: elements
          .filter((element) => element.tagName === 'P' && !element.contains(action))
          .map((element) => element.textContent)
          .join(' '),
        label: action.textContent,
        href: action.href,
        prompt: elements.find((element) => element.tagName === 'PRE')?.textContent?.trim(),
      };
    });
  }, [sourceHtml]);
  const icons = [Copy20Regular, DocumentSearch20Regular, ArrowDownload20Regular];
  return (
    <div className="intro-agent-cards">
      {cards.map((card, index) => {
        const Icon = icons[index] ?? DocumentSearch20Regular;
        return (
          <Card className="intro-agent-card" key={card.id} aria-labelledby={card.id}>
            <span className="intro-agent-card__icon" aria-hidden="true">
              <Icon />
            </span>
            <Text as="h3" id={card.id} size={400} weight="semibold" foreground={1}>
              {card.title}
            </Text>
            <Text as="p" className="intro-agent-card__description" size={300} foreground={3}>
              {card.description}
            </Text>
            <div className="intro-agent-card__action">
              {card.prompt ? (
                <Button
                  appearance="primary"
                  icon={<Copy20Regular />}
                  data-copy={card.prompt}
                  data-copy-label="starter prompt"
                >
                  {card.label}
                </Button>
              ) : (
                <LinkButton appearance="outline" href={card.href}>
                  {card.label}
                </LinkButton>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function FaqsView({ sourceHtml }: PageWidgetProps) {
  const groups = React.useMemo(() => faqGroups(sourceHtml), [sourceHtml]);
  return (
    <div className="reference-faqs-view">
      {groups.map((group) => (
        <section className="page-section" id={group.id} key={group.id}>
          <Text as="h2" preset="heading3" foreground={1}>
            {group.title}
          </Text>
          <Accordion className="faq-list" multiple collapsible>
            {group.items.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionHeader expandIconPosition="end" size="large">
                  <Text size={400} weight="regular" foreground={1}>
                    {item.question}
                  </Text>
                </AccordionHeader>
                <AccordionPanel>
                  <div
                    className="faq-answer"
                    dangerouslySetInnerHTML={{ __html: item.answerHtml }}
                  />
                </AccordionPanel>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      ))}
    </div>
  );
}

type RichSegment =
  | { kind: 'html'; html: string }
  | { kind: 'code'; code: string; language: string }
  | { kind: 'callout'; title?: string; html: string }
  | { kind: 'example'; id: string };

function richSegments(elements: Element[]): RichSegment[] {
  const segments: RichSegment[] = [];
  for (const element of elements) {
    if (element.tagName === 'HR') continue;
    if (element.tagName === 'PRE') {
      const code = element.querySelector('code') ?? element;
      const language = [...code.classList]
        .find((name) => name.startsWith('language-'))
        ?.slice('language-'.length);
      segments.push({
        kind: 'code',
        code: (code.textContent ?? '').replace(/\n$/, ''),
        language: language ?? 'plaintext',
      });
    } else if (element.tagName === 'BLOCKQUOTE') {
      const body = element.cloneNode(true) as Element;
      const lead = body.querySelector(':scope > p:first-child > strong:first-child');
      const title = lead?.textContent?.replace(/:\s*$/, '').trim();
      lead?.remove();
      segments.push({ kind: 'callout', title, html: body.innerHTML.trim() });
    } else if (element.matches('.preview[data-example-id]')) {
      segments.push({ kind: 'example', id: (element as HTMLElement).dataset.exampleId ?? '' });
    } else {
      const last = segments.at(-1);
      if (last?.kind === 'html') last.html += element.outerHTML;
      else segments.push({ kind: 'html', html: element.outerHTML });
    }
  }
  return segments;
}

function RichContent({
  segments,
  className,
  renderExample,
}: {
  segments: RichSegment[];
  className?: string;
  renderExample?: (id: string) => React.ReactNode;
}) {
  return (
    <div className={className}>
      {segments.map((segment, index) => {
        if (segment.kind === 'code')
          return <CodeBlock key={index} code={segment.code} language={segment.language} />;
        if (segment.kind === 'callout')
          return (
            <MessageBar key={index} intent="info" layout="multiline">
              <MessageBarBody>
                {segment.title ? <MessageBarTitle>{segment.title}</MessageBarTitle> : null}
                <span
                  className="guide-callout__body"
                  dangerouslySetInnerHTML={{ __html: segment.html }}
                />
              </MessageBarBody>
            </MessageBar>
          );
        if (segment.kind === 'example')
          return (
            <div key={index} className="preview guide-example" aria-label="Example preview">
              {renderExample?.(segment.id)}
            </div>
          );
        return (
          <div
            key={index}
            className="guide-rich-html"
            dangerouslySetInnerHTML={{ __html: segment.html }}
          />
        );
      })}
    </div>
  );
}

function GuideAccordionsView({ sourceHtml, renderExample }: PageWidgetProps) {
  const model = React.useMemo(() => {
    const document = documentFrom(sourceHtml);
    const headings = [...document.querySelectorAll('h2')];
    const first = headings[0];
    const introduction = [...document.body.children].slice(
      0,
      first ? [...document.body.children].indexOf(first) : undefined,
    );
    const sections: {
      id: string;
      title: string;
      elements: Element[];
      anchors: string[];
    }[] = [];
    for (const heading of headings) {
      const elements = followingUntil(heading, (candidate) => candidate.tagName === 'H2');
      const anchors = elements.flatMap((element) => [
        element.id,
        ...[...element.querySelectorAll('[id]')].map((child) => child.id),
      ]);
      const previous = sections.at(-1);
      if (previous && elements.some((element) => element.matches('.preview[data-example-id]'))) {
        // Live examples belong to the guidance section that embeds them.
        const subheading = document.createElement('h3');
        subheading.id = heading.id;
        subheading.innerHTML = heading.innerHTML;
        previous.elements.push(subheading, ...elements);
        previous.anchors.push(heading.id, ...anchors);
      } else {
        sections.push({ id: heading.id, title: heading.innerHTML, elements, anchors });
      }
    }
    return {
      introduction: richSegments(introduction),
      sections: sections.map((section) => ({
        ...section,
        segments: richSegments(section.elements),
      })),
    };
  }, [sourceHtml]);
  const [openItems, setOpenItems] = React.useState<string[]>([]);
  React.useEffect(() => {
    let frame = 0;
    const reveal = (hash: string) => {
      const id = fragmentId(hash);
      const section = model.sections.find(
        (item) => item.id === id || item.anchors.includes(id ?? ''),
      );
      if (!id || !section) return;
      setOpenItems((current) => [...new Set([...current, section.id])]);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        document.getElementById(id)?.scrollIntoView({ block: 'start' }),
      );
    };
    const locationChanged = () => reveal(window.location.hash);
    const followAnchor = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!link) return;
      const url = new URL(link.getAttribute('href') ?? '', window.location.href);
      if (url.origin === window.location.origin && url.pathname === window.location.pathname)
        reveal(url.hash);
    };
    locationChanged();
    window.addEventListener('hashchange', locationChanged);
    window.addEventListener('popstate', locationChanged);
    document.addEventListener('click', followAnchor);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', locationChanged);
      window.removeEventListener('popstate', locationChanged);
      document.removeEventListener('click', followAnchor);
    };
  }, [model]);
  return (
    <div className="reference-faqs-view">
      {model.introduction.length ? (
        <RichContent
          className="guide-introduction"
          segments={model.introduction}
          renderExample={renderExample}
        />
      ) : null}
      <Accordion
        className="faq-list"
        multiple
        collapsible
        openItems={openItems}
        onToggle={(_event, data) => setOpenItems(data.openItems.map(String))}
      >
        {model.sections.map((section) => (
          <AccordionItem id={section.id} key={section.id} value={section.id}>
            <AccordionHeader as="h2" expandIconPosition="end" size="large">
              <Text size={400} weight="regular" foreground={1}>
                <span dangerouslySetInnerHTML={{ __html: section.title }} />
              </Text>
            </AccordionHeader>
            <AccordionPanel>
              <RichContent
                className="faq-answer"
                segments={section.segments}
                renderExample={renderExample}
              />
            </AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

function PackageStep({
  number,
  title,
  section,
}: {
  number: number;
  title: string;
  section: PackageSection;
}) {
  return (
    <div className="package-step">
      <span className="package-step__number">{number}</span>
      <div className="package-step__content">
        <Text as="h3" weight="semibold" foreground={1}>
          {title}
        </Text>
        <div
          className="package-step__guidance standalone-guidance"
          dangerouslySetInnerHTML={{ __html: section.html }}
        />
        {section.code ? <CodeBlock code={section.code} language={section.language} /> : null}
      </div>
    </div>
  );
}

function PackageView({ sourceHtml }: PageWidgetProps) {
  const model = React.useMemo(() => {
    const document = documentFrom(sourceHtml);
    const readme = document.querySelector<HTMLAnchorElement>(
      'a[href*="packages/react-components/README.md"]',
    );
    if (!readme) throw new Error('Missing package README link.');
    const fullReferenceHeading = document.getElementById('guidance-full-package-reference');
    if (!fullReferenceHeading) throw new Error('Missing full package reference.');
    return {
      readmeHref: readme.href,
      install: packageSection(
        sectionElements(document, 'guidance-install', ['H2']).filter(
          (_element, index) => index < 3,
        ),
      ),
      fonts: packageSection(sectionElements(document, 'guidance-fonts', ['H2'])),
      usage: packageSection(
        sectionElements(document, 'guidance-usage', ['H2', 'H3']).filter(
          (_element, index) => index < 2,
        ),
      ),
      fullReferenceHtml: followingUntil(fullReferenceHeading, () => false)
        .map((element) => element.outerHTML)
        .join(''),
    };
  }, [sourceHtml]);
  const setupPrompt = `Read the @coreai-ds/react-components package README, then set up this project to use the package:

${model.readmeHref}

Follow the README's instructions for npm installation, optional Aptos setup and licensing, and CoreAIFluentProvider configuration. Make the required project changes directly and verify the result.`;
  return (
    <div className="package-guide">
      <section className="page-section package-section package-section--setup">
        <MessageBar intent="brand" layout="multiline" icon={null}>
          <MessageBarBody>
            <MessageBarTitle>Let your agent handle setup.</MessageBarTitle>
            Pass the{' '}
            <Link href={model.readmeHref} target="_blank" rel="noopener" external>
              package README
            </Link>{' '}
            to your agent for current installation and configuration guidance.
          </MessageBarBody>
          <MessageBarActions
            containerAction={
              <CopyButton aria-label="Copy package setup prompt" contentToCopy={setupPrompt} />
            }
          />
        </MessageBar>
        <div className="package-install">
          <PackageStep number={1} title="Install from npm" section={model.install} />
          <PackageStep number={2} title="Set up Aptos (recommended)" section={model.fonts} />
          <PackageStep number={3} title="Add it to your app" section={model.usage} />
        </div>
      </section>
      <details className="package-reference">
        <summary>
          <Text weight="semibold" foreground={1}>
            Full package reference
          </Text>
        </summary>
        <div
          className="standalone-guidance package-reference__content"
          dangerouslySetInnerHTML={{ __html: model.fullReferenceHtml }}
        />
      </details>
    </div>
  );
}

function releaseSections(elements: Element[], headingTag: 'H3' | 'H4') {
  const sections: ChangelogSection[] = [];
  for (let index = 0; index < elements.length; index++) {
    const heading = elements[index];
    if (heading.tagName !== headingTag) continue;
    const items: string[] = [];
    for (let itemIndex = index + 1; itemIndex < elements.length; itemIndex++) {
      if (elements[itemIndex].tagName === headingTag) break;
      items.push(...[...elements[itemIndex].querySelectorAll('li')].map((item) => item.innerHTML));
    }
    sections.push({
      title: heading.textContent?.trim() ?? '',
      items,
    });
  }
  return sections;
}

function changelogReleases(elements: Element[]) {
  const releases: ChangelogRelease[] = [];
  for (const heading of elements) {
    if (heading.tagName !== 'H2') continue;
    const match = heading.textContent
      ?.trim()
      .match(/^(Unreleased|\d+\.\d+\.\d+)(?:\s+-\s+(\d{4}-\d{2}-\d{2}))?$/);
    if (!match) continue;
    const elements = followingUntil(heading, (candidate) => candidate.tagName === 'H2');
    const sections = releaseSections(elements, 'H3');
    const firstSection = elements.findIndex((element) => element.tagName === 'H3');
    releases.push({
      id: heading.id,
      version: match[1],
      date: match[2] || undefined,
      title: match[1] === 'Unreleased' ? 'Changes planned for the next release' : 'Package release',
      summary: `${sections.map((section) => section.title).join(', ')} updates in this release.`,
      introduction: elements
        .slice(0, firstSection < 0 ? undefined : firstSection)
        .map((element) => element.outerHTML)
        .join(''),
      sections,
    });
  }
  return releases;
}

function changelogSiteUpdates(elements: Element[]): ChangelogRelease[] {
  return elements
    .filter((element) => element.tagName === 'H2')
    .map((heading) => {
      const match = heading.textContent?.trim().match(/^(.+?)\s+-\s+(\d{4}-\d{2}-\d{2})$/);
      if (!match) throw new Error('A site changelog entry is missing its date.');
      const content = followingUntil(heading, (candidate) => candidate.tagName === 'H2');
      const items = content.flatMap((element) => {
        if (element.tagName !== 'UL' && element.tagName !== 'OL') return [element.outerHTML];
        return [...element.children]
          .filter((child) => child.tagName === 'LI')
          .map((item) => item.innerHTML);
      });
      return {
        id: heading.id,
        date: match[2],
        title: match[1],
        sections: [{ title: 'Updated', items }],
      };
    });
}

const monthFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

interface ChangelogPoint {
  x: number;
  y: number;
}

interface ChangelogRail {
  kind: 'month' | 'release' | 'change';
  change?: string;
  join?: { x: number; color: string; path: string };
  path: string;
  points: ChangelogPoint[];
}

function measureChangelogRails(list: HTMLDivElement): ChangelogRail[] {
  const bounds = list.getBoundingClientRect();
  const point = (element: Element, offset: number): ChangelogPoint => {
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left - bounds.left - offset,
      y: rect.top - bounds.top + parseFloat(getComputedStyle(element).lineHeight) / 2,
    };
  };
  const branch = (parent: ChangelogPoint, child: ChangelogPoint) =>
    `M ${parent.x} ${child.y - 12} Q ${parent.x} ${child.y} ${parent.x + 12} ${child.y} H ${child.x}`;
  const rails: ChangelogRail[] = [];
  const months: ChangelogPoint[] = [];
  let end = 0;
  for (const month of list.querySelectorAll<HTMLDetailsElement>('.changelog-month')) {
    const heading = month.querySelector('.changelog-month__header h2');
    if (!heading) continue;
    const monthPoint = point(heading, 28.5);
    months.push(monthPoint);
    end = monthPoint.y;
    if (!month.open) continue;
    for (const release of month.querySelectorAll('.changelog-entry')) {
      const version = release.querySelector('.changelog-entry__version a');
      if (!version) continue;
      const releasePoint = point(version, 20);
      end = releasePoint.y - 12;
      const sections: ChangelogPoint[] = [];
      for (const section of release.querySelectorAll<HTMLElement>('.changelog-entry__section')) {
        const title = section.querySelector('h4');
        if (!title) continue;
        const sectionPoint = point(title, 20);
        sections.push(sectionPoint);
        const items = [...section.querySelectorAll(':scope > ul > li')].map((item) =>
          point(item, 20),
        );
        rails.push({
          kind: 'change',
          change: section.dataset.change,
          join: {
            x: releasePoint.x,
            color: 'var(--colorBrandStroke1)',
            path: branch(releasePoint, sectionPoint),
          },
          path: items.length
            ? `M ${sectionPoint.x} ${sectionPoint.y} V ${items[items.length - 1].y}`
            : '',
          points: [sectionPoint, ...items],
        });
      }
      rails.push({
        kind: 'release',
        join: {
          x: monthPoint.x,
          color: 'var(--colorNeutralForeground3)',
          path: branch(monthPoint, releasePoint),
        },
        path: sections.length
          ? `M ${releasePoint.x} ${releasePoint.y} V ${sections[sections.length - 1].y - 12}`
          : '',
        points: [releasePoint],
      });
    }
  }
  if (months.length) {
    rails.push({
      kind: 'month',
      path: `M ${months[0].x} ${months[0].y} V ${end}`,
      points: months,
    });
  }
  return rails;
}

function ChangelogView({ sourceHtml }: PageWidgetProps) {
  const model = React.useMemo(() => {
    const document = documentFrom(sourceHtml);
    const siteHeading = document.getElementById('guidance-site-updates');
    const packageHeading = document.getElementById('guidance-package-releases');
    if (!siteHeading || !packageHeading) throw new Error('Missing changelog history sections.');
    const siteElements = followingUntil(siteHeading, (element) => element === packageHeading);
    const packageElements = followingUntil(packageHeading, () => false);
    const releases = [
      ...changelogSiteUpdates(siteElements),
      ...changelogReleases(packageElements).filter((release) => release.version !== 'Unreleased'),
    ].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
    if (!releases.some((release) => release.version))
      throw new Error('Missing package release history.');
    const groups = new Map<string, ChangelogRelease[]>();
    for (const release of releases) {
      const month = release.date?.slice(0, 7) ?? 'unreleased';
      groups.set(month, [...(groups.get(month) ?? []), release]);
    }
    return { groups: [...groups] };
  }, [sourceHtml]);
  const listRef = React.useRef<HTMLDivElement>(null);
  const graphId = React.useId();
  const [rails, setRails] = React.useState<ChangelogRail[]>([]);
  React.useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const update = () => setRails(measureChangelogRails(list));
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener('toggle', update, true);
    update();
    return () => {
      observer.disconnect();
      list.removeEventListener('toggle', update, true);
    };
  }, [model]);
  return (
    <div className="reference-changelog-view">
      <div className="changelog-list" ref={listRef}>
        <svg className="changelog-graph" aria-hidden="true">
          {rails.map((rail, index) => (
            <g className={`changelog-graph__${rail.kind}`} data-change={rail.change} key={index}>
              {rail.join ? (
                <>
                  <defs>
                    <linearGradient
                      id={`${graphId}-join-${index}`}
                      gradientUnits="userSpaceOnUse"
                      x1={rail.join.x}
                      y1={rail.points[0].y - 12}
                      x2={rail.points[0].x}
                      y2={rail.points[0].y}
                    >
                      <stop offset="0" style={{ color: rail.join.color }} />
                      <stop offset="1" />
                    </linearGradient>
                  </defs>
                  <path
                    className="changelog-graph__join"
                    d={rail.join.path}
                    stroke={`url(#${graphId}-join-${index})`}
                  />
                </>
              ) : null}
              <path className="changelog-graph__rail" d={rail.path} stroke="currentColor" />
              {rail.points.map((point, pointIndex) => (
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={rail.kind === 'change' && pointIndex > 0 ? 2.5 : 3.5}
                  key={pointIndex}
                />
              ))}
            </g>
          ))}
        </svg>
        {model.groups.map(([month, releases]) => (
          <details className="changelog-month" key={month} open>
            <summary className="changelog-month__header">
              <Text as="h2" size={500} weight="semibold" foreground={1}>
                {month === 'unreleased'
                  ? 'Unreleased'
                  : monthFormatter.format(new Date(`${month}-01T00:00:00Z`))}
              </Text>
              <ChevronRight className="changelog-month__chevron" aria-hidden="true" />
            </summary>
            <div className="changelog-month__entries">
              {releases.map((release) => (
                <article className="changelog-entry" id={release.id} key={release.id}>
                  <div className="changelog-entry__version">
                    <a href={`#${release.id}`}>
                      {release.version ? `Version ${release.version}` : 'Site update'}
                    </a>
                    {release.date ? (
                      <Badge appearance="tint" color="subtle" shape="rounded">
                        <time dateTime={release.date}>
                          {dateFormatter.format(new Date(`${release.date}T00:00:00Z`))}
                        </time>
                      </Badge>
                    ) : null}
                  </div>
                  <div className="changelog-entry__content">
                    <div className="changelog-entry__summary">
                      <Text as="h3" weight="semibold" foreground={1}>
                        {release.title}
                      </Text>
                      {release.summary ? (
                        <Text as="p" foreground={3}>
                          {release.summary}
                        </Text>
                      ) : null}
                      {release.introduction ? (
                        <div
                          className="standalone-guidance"
                          dangerouslySetInnerHTML={{ __html: release.introduction }}
                        />
                      ) : null}
                    </div>
                    <div className="changelog-entry__sections">
                      {release.sections.map((section, index) => (
                        <section
                          className="changelog-entry__section"
                          data-change={section.title}
                          key={`${section.title}-${index}`}
                        >
                          <Text as="h4" weight="semibold" foreground={1}>
                            <Badge
                              className="changelog-change-badge"
                              appearance="tint"
                              color="brand"
                              shape="rounded"
                            >
                              {section.title}
                            </Badge>
                          </Text>
                          <ul>
                            {section.items.map((item, index) => (
                              <li
                                key={`${section.title}-${index}`}
                                dangerouslySetInnerHTML={{ __html: item }}
                              />
                            ))}
                          </ul>
                        </section>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

function headingGroups(elements: Element[], tagName: 'H3' | 'H4') {
  return elements
    .map((element, index) => {
      if (element.tagName !== tagName) return null;
      const body: Element[] = [];
      for (let bodyIndex = index + 1; bodyIndex < elements.length; bodyIndex++) {
        if (elements[bodyIndex].tagName === tagName) break;
        body.push(elements[bodyIndex]);
      }
      return { heading: element, body };
    })
    .filter((group): group is { heading: Element; body: Element[] } => group !== null);
}

function contentSteps(document: Document, sectionId: string): ContentStep[] {
  return headingGroups(sectionElements(document, sectionId, ['H2']), 'H3').map(
    ({ heading, body }) => {
      const link = body
        .flatMap((element) => [...element.querySelectorAll<HTMLAnchorElement>('a[href]')])
        .at(-1);
      const description = body.find((element) => element.tagName === 'P');
      return {
        id: heading.id,
        title: heading.textContent?.trim() ?? '',
        description: description?.textContent?.trim() ?? '',
        descriptionHtml: description?.innerHTML ?? '',
        details: body
          .flatMap((element) => [...element.querySelectorAll('li')])
          .map((item) => item.innerHTML),
        link: link ? { href: link.href, label: link.textContent?.trim() ?? '' } : undefined,
      };
    },
  );
}

function ContentStepList({ steps }: { steps: ContentStep[] }) {
  return (
    <div className="content-process-layout">
      <ol className="content-flow content-flow--review">
        {steps.map((step) => (
          <li
            className={`content-step${step.details.length ? ' content-step--review' : ''}`}
            id={step.id}
            key={step.title}
          >
            <div className="content-step__content">
              <Text as="h3" id={`${step.id}-title`} weight="semibold" foreground={1}>
                {step.title}
              </Text>
              <div dangerouslySetInnerHTML={{ __html: step.descriptionHtml }} />
              {step.link ? (
                <Link href={step.link.href} external>
                  {step.link.label}
                </Link>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      {steps
        .filter((step) => step.details.length)
        .map((step) => (
          <ul
            className="content-publish-checklist"
            aria-labelledby={`${step.id}-title`}
            key={step.id}
          >
            {step.details.map((detail, detailIndex) => {
              const separator = detail.indexOf(':');
              return (
                <li key={`${step.title}-${detailIndex}`}>
                  {separator >= 0 ? (
                    <strong dangerouslySetInnerHTML={{ __html: detail.slice(0, separator + 1) }} />
                  ) : null}
                  <span dangerouslySetInnerHTML={{ __html: detail.slice(separator + 1).trim() }} />
                </li>
              );
            })}
          </ul>
        ))}
    </div>
  );
}

function ContentSectionHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="content-section__header">
      <Text as="h2" size={500} weight="semibold" foreground={1}>
        {title}
      </Text>
      {description ? (
        <Text as="p" className="section-intro" size={300} foreground={3}>
          {description}
        </Text>
      ) : null}
    </div>
  );
}

function ContentView({ sourceHtml }: PageWidgetProps) {
  const model = React.useMemo(() => {
    const document = documentFrom(sourceHtml);
    const principleElements = sectionElements(document, 'guidance-write-clear-useful-content', [
      'H2',
    ]);
    const principles = headingGroups(principleElements, 'H3').map(
      ({ heading, body }): ContentPrinciple => {
        const comparisons = body.filter(
          (element) => element.tagName === 'P' && element.querySelector('strong'),
        );
        const comparisonText = (element: Element | undefined) => {
          const clone = element?.cloneNode(true) as Element | undefined;
          clone?.querySelector('strong')?.remove();
          return clone?.textContent?.replace(/^:\s*/, '').trim() ?? '';
        };
        return {
          id: heading.id,
          title: heading.textContent?.trim() ?? '',
          description:
            body
              .find((element) => element.tagName === 'P' && !element.querySelector('strong'))
              ?.textContent?.trim() ?? '',
          examples: comparisons
            .filter((_, index) => index % 2 === 0)
            .map((element, index) => ({
              bad: comparisonText(element),
              better: comparisonText(comparisons[index * 2 + 1]),
            })),
          details: body
            .flatMap((element) => [...element.querySelectorAll('li')])
            .map((item) => item.textContent?.trim() ?? ''),
        };
      },
    );
    const processElements = sectionElements(document, 'guidance-process-tips', ['H2']);
    const helpElements = sectionElements(document, 'guidance-get-help', ['H2']);
    const introduction = principleElements.slice(
      0,
      principleElements.findIndex((element) => element.tagName === 'H3'),
    );
    const help = contentSteps(document, 'guidance-get-help');
    return {
      lead: introduction[0]?.outerHTML ?? '',
      specialistNote: introduction[1]?.innerHTML ?? '',
      principlesTitle:
        document.getElementById('guidance-write-clear-useful-content')?.textContent ?? '',
      introduction: introduction
        .slice(2)
        .map((element) => element.outerHTML)
        .join(''),
      principles,
      processDescription:
        processElements.find((element) => element.tagName === 'P')?.textContent?.trim() ?? '',
      process: contentSteps(document, 'guidance-process-tips'),
      helpDescription:
        helpElements.find((element) => element.tagName === 'P')?.textContent?.trim() ?? '',
      contact: help
        .flatMap((step) => step.details)
        .filter((detail) => detail.startsWith('Contact Content Design'))
        .join(''),
      help: help.map((step) => {
        if (!step.link) throw new Error('Missing content help link.');
        return {
          title: step.title,
          description: step.description,
          details: step.details
            .filter((detail) => !detail.startsWith('Contact Content Design'))
            .map((detail) => documentFrom(detail).body.textContent ?? ''),
          href: step.link.href,
          linkLabel: step.link.label,
        };
      }),
    };
  }, [sourceHtml]);
  return (
    <div className="content-page content-page--layout-mockup">
      <div className="content-opening">
        <div className="content-lead" dangerouslySetInnerHTML={{ __html: model.lead }} />
        <MessageBar intent="brand" layout="multiline">
          <MessageBarBody>
            <span dangerouslySetInnerHTML={{ __html: model.specialistNote }} />
          </MessageBarBody>
        </MessageBar>
      </div>
      <section className="page-section content-section" id="guidance-write-clear-useful-content">
        <div className="content-section__header">
          <Text as="h2" size={500} weight="semibold" foreground={1}>
            {model.principlesTitle}
          </Text>
          <div
            className="content-principles-intro"
            dangerouslySetInnerHTML={{ __html: model.introduction }}
          />
        </div>
        <Accordion className="content-principle-list" multiple collapsible>
          {model.principles.map((principle, index) => (
            <AccordionItem className="content-principle" key={principle.id} value={principle.id}>
              <ContentPrincipleConnector />
              <AccordionHeader expandIconPosition="end" size="large">
                <span className="content-principle__trigger">
                  <span className="content-principle__number">{index + 1}</span>
                  <span className="content-principle__heading">
                    <Text size={400} weight="semibold" foreground={1}>
                      {principle.title}
                    </Text>
                    <Text size={300} foreground={3}>
                      {principle.description}
                    </Text>
                  </span>
                </span>
              </AccordionHeader>
              <AccordionPanel>
                <div className="content-principle__content">
                  {principle.examples.map((example, exampleIndex) => (
                    <div className="content-example-grid" key={exampleIndex}>
                      <div className="content-example content-example--avoid">
                        <Badge appearance="filled" color="danger" shape="rounded" size="medium">
                          Bad example
                        </Badge>
                        <div className="content-example__body">
                          <Text as="p" size={300} foreground={3}>
                            {example.bad}
                          </Text>
                        </div>
                      </div>
                      <div className="content-example content-example--prefer">
                        <Badge appearance="filled" color="success" shape="rounded" size="medium">
                          Better example
                        </Badge>
                        <div className="content-example__body">
                          <Text as="p" size={300} foreground={3}>
                            {example.better}
                          </Text>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="content-principle__guidance">
                    <Badge
                      id={`content-principle-${index}-tips`}
                      appearance="outline"
                      color="informative"
                      shape="rounded"
                      size="medium"
                    >
                      Writing tips
                    </Badge>
                    <ul
                      className="content-guidance-list"
                      aria-labelledby={`content-principle-${index}-tips`}
                    >
                      {principle.details.map((detail) => (
                        <li key={detail}>{detail}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
      <section
        className="page-section content-section content-section--primary"
        id="guidance-process-tips"
      >
        <ContentSectionHeader title="Process tips" description={model.processDescription} />
        <ContentStepList steps={model.process} />
      </section>
      <section className="page-section content-section" id="guidance-get-help">
        <ContentSectionHeader title="Get help" description={model.helpDescription} />
        <ContentHelpCards items={model.help} />
        <div className="content-help-contact" dangerouslySetInnerHTML={{ __html: model.contact }} />
      </section>
    </div>
  );
}

interface ComponentIndexItem {
  title: string;
  href: string;
  origin: string;
  summary: string;
}

const componentIndexOrigins = ['CoreAI', 'Customized Fluent', 'Fluent'];
const componentIndexOriginValues: Record<string, string> = {
  CoreAI: 'coreai',
  'Customized Fluent': 'customized',
  Fluent: 'fluent',
};

function ComponentIndexView({ sourceHtml }: PageWidgetProps) {
  const model = React.useMemo(() => {
    const document = documentFrom(sourceHtml);
    const list = document.querySelector('ul');
    const introductionHtml = [...document.body.children]
      .filter((element) => element !== list)
      .map((element) => element.outerHTML)
      .join('');
    const items = [...(list?.querySelectorAll<HTMLLIElement>(':scope > li') ?? [])].map(
      (item): ComponentIndexItem => {
        const link = item.querySelector<HTMLAnchorElement>('a[href]');
        if (!link) throw new Error('Missing component index link.');
        const rest = item.textContent?.slice(link.textContent?.length ?? 0) ?? '';
        const match = /^\s*(?:\(([^)]+)\))?:\s*([\s\S]*)$/.exec(rest);
        return {
          title: link.textContent?.trim() ?? '',
          href: link.getAttribute('href') ?? '',
          origin: match?.[1] ?? '',
          summary: match?.[2]?.trim() ?? '',
        };
      },
    );
    return { introductionHtml, items };
  }, [sourceHtml]);
  const [query, setQuery] = React.useState('');
  const [origin, setOrigin] = React.useState<string>();
  const normalizedQuery = query.trim().toLowerCase();
  const items = model.items.filter(
    (item) =>
      (!origin || item.origin === origin) &&
      (!normalizedQuery || `${item.title} ${item.summary}`.toLowerCase().includes(normalizedQuery)),
  );
  const grid = React.useRef<HTMLUListElement>(null);
  const hasItems = items.length > 0;
  // A wrapped badge keeps the row's leftover width; hug its longest word so padding matches one-line badges.
  React.useLayoutEffect(() => {
    const list = grid.current;
    if (!list) return;
    const update = () => {
      const badges = [...list.querySelectorAll<HTMLElement>('.component-index__badge')];
      for (const badge of badges) delete badge.dataset.wrapped;
      const wrapped = badges.filter(
        (badge) => badge.getClientRects().length > 0 && badge.offsetHeight > 24,
      );
      for (const badge of wrapped) badge.dataset.wrapped = '';
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => observer.disconnect();
  }, [hasItems, origin, normalizedQuery]);
  return (
    <div className="component-index">
      <div dangerouslySetInnerHTML={{ __html: model.introductionHtml }} />
      <div className="component-index__filters">
        <SearchBox
          className="component-index__search"
          aria-label="Filter components"
          placeholder="Filter components"
          value={query}
          onChange={(_, data) => setQuery(data.value)}
        />
        <div className="component-index__origins" role="group" aria-label="Origin">
          {[undefined, ...componentIndexOrigins].map((value) => (
            <ToggleButton
              key={value ?? 'all'}
              size="small"
              shape="circular"
              checked={origin === value}
              onClick={() => setOrigin(value)}
            >
              {value ?? 'All'}
            </ToggleButton>
          ))}
        </div>
      </div>
      <Text as="p" className="component-index__count" size={200} foreground={3} aria-live="polite">
        {items.length === 1 ? '1 component' : `${items.length} components`}
      </Text>
      {items.length ? (
        <ul className="component-index__grid" ref={grid}>
          {items.map((item) => (
            <li key={item.href}>
              <a className="component-index__card" href={item.href}>
                <span className="component-index__card-header">
                  <Text size={400} weight="semibold" foreground={1}>
                    {item.title}
                  </Text>
                  {item.origin ? (
                    <Badge
                      className="component-index__badge"
                      appearance="tint"
                      color={badgeColors[componentIndexOriginValues[item.origin]] ?? 'subtle'}
                      shape="rounded"
                    >
                      {item.origin}
                    </Badge>
                  ) : null}
                </span>
                <Text size={300} foreground={3}>
                  {item.summary}
                </Text>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <Text as="p" foreground={2}>
          No components match. Clear the filter or choose another origin.
        </Text>
      )}
    </div>
  );
}

interface RolePathStep {
  title: string;
  href: string;
  external: boolean;
  descriptionHtml: string;
}

interface RolePath {
  id: string;
  title: string;
  description: string;
  steps: RolePathStep[];
}

const rolePathIcons = [PaintBrush20Regular, ClipboardTaskListLtr20Regular, Code20Regular];

function RolePathsView({ sourceHtml }: PageWidgetProps) {
  const roles = React.useMemo(() => {
    const document = documentFrom(sourceHtml);
    return [...document.querySelectorAll('h2')].map((heading): RolePath => {
      const section = followingUntil(heading, (candidate) => candidate.tagName === 'H2');
      const list = section.find((element) => element.tagName === 'OL');
      if (!list) throw new Error(`Missing steps for role: ${heading.textContent}`);
      return {
        id: heading.id,
        title: heading.textContent?.trim() ?? '',
        description: section
          .filter((element) => element.tagName === 'P')
          .map((element) => element.textContent?.trim())
          .join(' '),
        steps: [...list.querySelectorAll<HTMLLIElement>(':scope > li')].map((item) => {
          const link = item.querySelector<HTMLAnchorElement>('a[href]');
          if (!link) throw new Error(`Missing step link for role: ${heading.textContent}`);
          const description = item.cloneNode(true) as HTMLLIElement;
          description.querySelector('a[href]')?.remove();
          return {
            title: link.textContent?.trim() ?? '',
            href: link.getAttribute('href') ?? '',
            external: /^https?:/.test(link.getAttribute('href') ?? ''),
            descriptionHtml: description.innerHTML.replace(/^\s*:\s*/, ''),
          };
        }),
      };
    });
  }, [sourceHtml]);
  return (
    <div className="role-paths">
      {roles.map((role, index) => {
        const Icon = rolePathIcons[index] ?? Code20Regular;
        return (
          <section
            className="role-paths__role"
            id={role.id}
            key={role.id}
            aria-labelledby={`${role.id}-title`}
          >
            <span className="role-paths__icon" aria-hidden="true">
              <Icon />
            </span>
            <Text as="h2" id={`${role.id}-title`} preset="heading3" foreground={1}>
              {role.title}
            </Text>
            <Text as="p" size={300} foreground={3}>
              {role.description}
            </Text>
            <ol className="role-paths__steps">
              {role.steps.map((step) => (
                <li key={step.href + step.title}>
                  <a
                    className="role-paths__step"
                    href={step.href}
                    {...(step.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    <span className="role-paths__step-title">
                      {step.title}
                      {step.external ? (
                        <>
                          {' '}
                          <span aria-hidden="true">
                            <ExternalIcon />
                          </span>
                          <span className="sr-only"> (opens in a new tab)</span>
                        </>
                      ) : null}
                    </span>
                    <span
                      className="role-paths__step-description"
                      dangerouslySetInnerHTML={{ __html: step.descriptionHtml }}
                    />
                  </a>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

export const standaloneViews: Record<string, React.ComponentType<PageWidgetProps>> = {
  'work-in-progress': () => <WorkInProgress standalone />,
  'guide-accordions': GuideAccordionsView,
  resources: ResourcesView,
  includes: IntroFeatureCards,
  'agent-cards': IntroAgentCards,
  faqs: FaqsView,
  package: PackageView,
  changelog: ChangelogView,
  content: ContentView,
  'component-index': ComponentIndexView,
  'role-paths': RolePathsView,
};
