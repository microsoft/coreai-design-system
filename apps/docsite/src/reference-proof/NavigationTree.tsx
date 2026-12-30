// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  LinkButton,
} from '@coreai-ds/react-components';
import { useLocation } from 'react-router-dom';
import { groupNavigationEntries, normalizeReferencePath } from './Navigation.mjs';

export interface NavigationEntry {
  path: string;
  title: string;
  summary: string;
  searchText?: string;
}

export interface NavigationTreeHandle {
  collapseAll: () => void;
  expandAll: () => void;
}

export const NavigationTree = React.forwardRef<
  NavigationTreeHandle,
  { entries: NavigationEntry[] }
>(function NavigationTree({ entries }, ref) {
  const location = useLocation();
  const activePath = normalizeReferencePath(location.pathname);
  const groups = groupNavigationEntries(entries);
  const activeGroup =
    groups.find((group) => group.items.some((entry) => entry.path === activePath))?.value ??
    'getting-started';
  const [openItems, setOpenItems] = React.useState<string[]>(() => [
    ...new Set(['getting-started', activeGroup]),
  ]);
  React.useImperativeHandle(ref, () => ({
    collapseAll: () => setOpenItems([]),
    expandAll: () => setOpenItems(groups.map((group) => group.value)),
  }));

  React.useEffect(() => {
    setOpenItems((current) => [...new Set([...current, activeGroup])]);
  }, [activeGroup, activePath]);

  return (
    <>
      {groups.map((group) => {
        const items = group.items;
        return items.length ? (
          <div className="app-sidenav__section-shell" key={group.value}>
            <Accordion
              collapsible
              openItems={openItems.includes(group.value) ? [group.value] : []}
              onToggle={(_event, data) => {
                const isOpen = (data.openItems as string[]).includes(group.value);
                setOpenItems((current) =>
                  isOpen
                    ? [...new Set([...current, group.value])]
                    : current.filter((value) => value !== group.value),
                );
              }}
            >
              <AccordionItem value={group.value} key={group.value}>
                <AccordionHeader expandIconPosition="end" size="small">
                  {group.label}
                </AccordionHeader>
                <AccordionPanel>
                  <div className="reference-navigation-links">
                    {items.map((entry) => (
                      <LinkButton
                        key={entry.path}
                        href={`${import.meta.env.BASE_URL}${entry.path.slice(1)}`}
                        appearance="subtle"
                        className="reference-navigation-link"
                        aria-current={entry.path === activePath ? 'page' : undefined}
                      >
                        {entry.title}
                      </LinkButton>
                    ))}
                  </div>
                </AccordionPanel>
              </AccordionItem>
            </Accordion>
          </div>
        ) : null;
      })}
    </>
  );
});
