// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import {
  Badge,
  Link,
  LinkButton,
  Menu,
  MenuButton,
  MenuItemRadio,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Text,
  Tooltip,
} from '@coreai-ds/react-components';
import { DocumentText20Regular } from '@fluentui/react-icons';
import { MarkdownActions } from '../components/MarkdownActions';
import { readStoredValue, writeStoredValue } from '../BrowserState.mjs';
import {
  CoreAILogo,
  ExternalIcon,
  FigmaLogo,
  FluentLogo,
  GitHubLogo,
  NpmLogo,
  StorybookLogo,
} from '../components/Icons';

export interface PageResource {
  href: string;
  label: string;
}
export interface PageLibrary {
  id: string;
  label: string;
  links: { kind: string; label: string; href: string }[];
}
export interface PageBadge {
  kind: 'origin' | 'status';
  value: string;
  label: string;
  description: string;
}
export interface PagePresentation {
  title: string;
  summaryHtml: string;
  headingId: string;
  markdownUrl: string;
  home: boolean;
  resources: PageResource[];
  libraries: PageLibrary[];
  badges: PageBadge[];
}

export function isShowcaseResource(resource: PageResource) {
  const hostname = new URL(resource.href, window.location.href).hostname;
  return hostname.endsWith('figma.com') || hostname.includes('fluent');
}

export function readPagePresentation(root: HTMLElement): PagePresentation {
  const header = root.querySelector<HTMLElement>('[data-page-header]');
  if (!header?.dataset.pageTitle || !header.dataset.markdownUrl || !header.dataset.headingId)
    throw new Error('Missing page presentation metadata.');
  const summary = header.querySelector('[data-page-summary] p');
  if (!summary) throw new Error('Missing page summary.');
  return {
    title: header.dataset.pageTitle,
    summaryHtml: summary.innerHTML,
    headingId: header.dataset.headingId,
    markdownUrl: header.dataset.markdownUrl,
    home: header.dataset.home === 'true',
    badges: (['Origin', 'Status'] as const).flatMap((key) => {
      const value = header.dataset[`page${key}`];
      const label = header.dataset[`page${key}Label`];
      const description = header.dataset[`page${key}Description`];
      return value && label && description
        ? [
            {
              kind: key === 'Origin' ? ('origin' as const) : ('status' as const),
              value,
              label,
              description,
            },
          ]
        : [];
    }),
    resources: [...root.querySelectorAll<HTMLAnchorElement>('[data-page-resources] a')].map(
      (link) => ({
        href: link.href,
        label: link.dataset.resourceLabel ?? link.textContent?.trim() ?? '',
      }),
    ),
    libraries: [
      ...header.querySelectorAll<HTMLElement>('[data-page-libraries] [data-library]'),
    ].map((library) => ({
      id: library.dataset.library ?? '',
      label: library.dataset.libraryLabel ?? '',
      links: [...library.querySelectorAll<HTMLAnchorElement>('a[data-library-link]')].map(
        (link) => ({
          kind: link.dataset.libraryLink ?? '',
          label: link.textContent?.trim() ?? '',
          href: link.href,
        }),
      ),
    })),
  };
}

const libraryStorageKey = 'coreai-docsite-library';

function LibrarySelector({ title, libraries }: { title: string; libraries: PageLibrary[] }) {
  const [selectedId, setSelectedId] = React.useState(() => {
    const stored = readStoredValue('localStorage', libraryStorageKey);
    return libraries.some((library) => library.id === stored) ? stored : libraries[0].id;
  });
  const selected = libraries.find((library) => library.id === selectedId) ?? libraries[0];
  // Without a Fluent counterpart there is nothing to switch to, so the select explains why instead.
  const coreAIOnly = !libraries.some((library) => library.id === 'fluent');
  const noteId = React.useId();
  return (
    <div className="page-libraries" role="group" aria-label={`${title} library`}>
      <Text as="p" className="page-libraries__title" weight="semibold" foreground={1}>
        <CoreAILogo className="page-libraries__logo" />
        CoreAI Design System
      </Text>
      <Menu checkedValues={{ library: [selected.id] }}>
        <MenuTrigger disableButtonEnhancement>
          <MenuButton
            appearance="outline"
            shape="rounded"
            aria-label={`Library: ${selected.label}`}
            aria-describedby={coreAIOnly ? noteId : undefined}
            disabledFocusable={coreAIOnly}
            className="page-libraries__trigger"
          >
            {selected.label}
          </MenuButton>
        </MenuTrigger>
        <MenuPopover>
          <MenuList>
            {libraries.map((library) => (
              <MenuItemRadio
                key={library.id}
                name="library"
                value={library.id}
                onClick={() => {
                  setSelectedId(library.id);
                  writeStoredValue('localStorage', libraryStorageKey, library.id);
                }}
              >
                {library.label}
              </MenuItemRadio>
            ))}
          </MenuList>
        </MenuPopover>
      </Menu>
      {coreAIOnly ? (
        <Text as="p" id={noteId} preset="bodyS" foreground={3} className="page-libraries__note">
          There&apos;s no Fluent UI React&nbsp;v9 equivalent, so this component is only available in
          CoreAI&nbsp;DS&nbsp;React.
        </Text>
      ) : null}
      <ul className="page-libraries__links">
        {selected.links.map((link) => (
          <li key={link.kind}>
            <LinkButton
              href={link.href}
              external={new URL(link.href).origin !== window.location.origin}
              appearance="subtle"
              shape="rounded"
              icon={link.kind === 'github' ? <GitHubLogo /> : <StorybookLogo />}
              iconPosition="before"
              className="page-libraries__link"
            >
              {link.label}
            </LinkButton>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const badgeColors: Record<
  string,
  'brand' | 'informative' | 'subtle' | 'warning' | 'danger'
> = {
  coreai: 'brand',
  customized: 'informative',
  fluent: 'subtle',
  preview: 'warning',
  deprecated: 'danger',
};

function PageBadges({ badges }: { badges: PageBadge[] }) {
  if (!badges.length) return null;
  return (
    <div className="page-header__badges">
      {badges.map((badge) => {
        const content = (
          <Badge appearance="tint" color={badgeColors[badge.value] ?? 'subtle'} shape="rounded">
            {badge.label}
          </Badge>
        );
        return (
          <Tooltip key={badge.kind} content={badge.description} relationship="description">
            {badge.kind === 'origin' ? (
              <a
                className="page-header__badge-link"
                href={`${import.meta.env.BASE_URL}guides/VariationsFromFluent/`}
                aria-label={`${badge.label}. Learn how CoreAI varies from Fluent`}
              >
                {content}
              </a>
            ) : (
              <span className="page-header__badge-link" tabIndex={0}>
                {content}
              </span>
            )}
          </Tooltip>
        );
      })}
    </div>
  );
}

export function PageHeader({ model }: { model: PagePresentation }) {
  if (model.home) return null;
  return (
    <>
      <div className="page-header__title-row">
        <Text as="h1" id={model.headingId} size={900} weight="regular" foreground={1}>
          {model.title}
        </Text>
        <PageBadges badges={model.badges} />
        <MarkdownActions markdownUrl={model.markdownUrl} iconOnly />
      </div>
      <Text as="p" className="page-summary" size={400} foreground={3}>
        <span dangerouslySetInnerHTML={{ __html: model.summaryHtml }} />
      </Text>
      {model.libraries.length ? (
        <LibrarySelector title={model.title} libraries={model.libraries} />
      ) : null}
    </>
  );
}

export function ResourceIcon({ href }: { href: string }) {
  const hostname = new URL(href, window.location.href).hostname;
  if (hostname.endsWith('figma.com'))
    return <FigmaLogo className="component-resource-card__brand" />;
  if (hostname.includes('fluent')) return <FluentLogo className="component-resource-card__brand" />;
  if (hostname.endsWith('npmjs.com')) return <NpmLogo className="component-resource-card__brand" />;
  return <DocumentText20Regular className="component-resource-card__brand" />;
}

export function ResourceCards({
  model,
  omitShowcaseResources = false,
}: {
  model: PagePresentation;
  omitShowcaseResources?: boolean;
}) {
  const resources = omitShowcaseResources
    ? model.resources.filter((resource) => !isShowcaseResource(resource))
    : model.resources;
  if (!resources.length) return null;
  return (
    <>
      <Text as="h2" preset="heading3" foreground={1}>
        Resources
      </Text>
      <nav className="component-resources" aria-label={`${model.title} resources`}>
        {resources.map((resource) => {
          const external = new URL(resource.href).origin !== window.location.origin;
          return (
            <Link
              key={resource.href}
              href={resource.href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              className="component-resource-card"
            >
              <span className="component-resource-card__icon">
                <ResourceIcon href={resource.href} />
                <ExternalIcon className="component-resource-card__open" />
              </span>
              <strong>{resource.label}</strong>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
