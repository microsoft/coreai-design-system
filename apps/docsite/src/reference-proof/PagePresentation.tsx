// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import {
  Link,
  LinkButton,
  Menu,
  MenuButton,
  MenuItemRadio,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Tag,
  Text,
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
  implementation: string;
  links: { kind: string; label: string; href: string }[];
}
export interface PagePresentation {
  title: string;
  summaryHtml: string;
  headingId: string;
  markdownUrl: string;
  home: boolean;
  resources: PageResource[];
  libraries: PageLibrary[];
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
      implementation: library.dataset.libraryImplementation ?? '',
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
  return (
    <div className="page-libraries" role="group" aria-label={`${title} library`}>
      <div className="page-libraries__heading">
        <Text as="p" className="page-libraries__title" weight="semibold" foreground={1}>
          <CoreAILogo className="page-libraries__logo" />
          CoreAI
        </Text>
        {selected.implementation ? (
          <Tag size="small" appearance="outline" className="page-libraries__implementation">
            {selected.implementation}
          </Tag>
        ) : null}
      </div>
      <Menu checkedValues={{ library: [selected.id] }}>
        <MenuTrigger disableButtonEnhancement>
          <MenuButton
            appearance="outline"
            shape="rounded"
            aria-label={`Library: ${selected.label}`}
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
      <div className="page-libraries__links">
        {selected.links.map((link) => (
          <LinkButton
            key={link.kind}
            href={link.href}
            external={new URL(link.href).origin !== window.location.origin}
            appearance="subtle"
            shape="rounded"
            icon={link.kind === 'github' ? <GitHubLogo /> : <StorybookLogo />}
            className="page-libraries__link"
          >
            {link.label}
          </LinkButton>
        ))}
      </div>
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
