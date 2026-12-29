// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import { Button, LinkButton } from '@coreai-ds/react-components';
import {
  Code16Regular,
  Flash16Regular,
  Play16Regular,
  WindowNew16Regular,
} from '@fluentui/react-icons';
import { storybookBase } from 'virtual:docsite-runtime-config';
import { fragmentId } from '../BrowserState.mjs';
import type { SampleExample } from './PageTabs';
import { openInStackBlitz } from './StackBlitz';

function exampleTitle(example: SampleExample) {
  const page = document.querySelector('h1')?.textContent?.trim();
  return page ? `${page}: ${example.name}` : example.name;
}

function playgroundHref(example: SampleExample) {
  const params = new URLSearchParams({ example: example.id, title: exampleTitle(example) });
  return `${import.meta.env.BASE_URL}playground/?${params}`;
}

/** Actions under a live example; the source starts collapsed when a preview is shown. */
export function ExampleActions({
  example,
  code,
  codeHost,
}: {
  example: SampleExample;
  code: string;
  codeHost: HTMLElement;
}) {
  const [expanded, setExpanded] = React.useState(
    () => !example.previewed || fragmentId(window.location.hash) === codeHost.id,
  );
  React.useLayoutEffect(() => {
    if (expanded) codeHost.removeAttribute('hidden');
    else codeHost.setAttribute('hidden', 'until-found');
  }, [codeHost, expanded]);
  React.useEffect(() => {
    // Find-in-page and section links reveal collapsed source through beforematch.
    const reveal = () => setExpanded(true);
    codeHost.addEventListener('beforematch', reveal);
    return () => codeHost.removeEventListener('beforematch', reveal);
  }, [codeHost]);

  return (
    <div className="reference-sample-actions" role="group" aria-label={`${example.name} actions`}>
      <LinkButton
        className="reference-sample-action"
        href={playgroundHref(example)}
        external
        appearance="subtle"
        size="small"
        icon={<Play16Regular />}
        iconPosition="before"
      >
        Open in Playground
      </LinkButton>
      <Button
        appearance="subtle"
        size="small"
        icon={<Flash16Regular />}
        onClick={() =>
          openInStackBlitz({
            code,
            title: `CoreAI ${exampleTitle(example)}`,
            description: `CoreAI Design System example ${example.id}`,
          })
        }
      >
        Open in StackBlitz
      </Button>
      {storybookBase ? (
        <LinkButton
          className="reference-sample-action"
          href={`${storybookBase}iframe.html?id=${encodeURIComponent(example.id)}&viewMode=story`}
          external
          appearance="subtle"
          size="small"
          icon={<WindowNew16Regular />}
          iconPosition="before"
        >
          Open in new tab
        </LinkButton>
      ) : null}
      <Button
        appearance="subtle"
        size="small"
        icon={<Code16Regular />}
        aria-expanded={expanded}
        aria-controls={codeHost.id}
        onClick={() => setExpanded((value) => !value)}
      >
        {expanded ? 'Hide code' : 'Show code'}
      </Button>
    </div>
  );
}
