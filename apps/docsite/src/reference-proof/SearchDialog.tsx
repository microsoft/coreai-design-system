// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import { Dialog, DialogSurface, SearchBox } from '@coreai-ds/react-components';
import { groupNavigationEntries, searchNavigationEntries } from './Navigation.mjs';
import type { NavigationEntry } from './NavigationTree';
import './SearchDialog.css';

interface SearchOption {
  entry: NavigationEntry;
  excerpt: string;
}

interface SearchSection {
  label: string;
  options: SearchOption[];
}

function Highlighted({ text, needle }: { text: string; needle: string }) {
  const start = needle ? text.toLowerCase().indexOf(needle) : -1;
  if (start < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, start)}
      <mark>{text.slice(start, start + needle.length)}</mark>
      {text.slice(start + needle.length)}
    </>
  );
}

function buildSections(
  entries: NavigationEntry[],
  needle: string,
  recentPaths: string[],
  activePath: string,
): SearchSection[] {
  const groups = groupNavigationEntries(entries);
  if (!needle) {
    const byPath = new Map(entries.map((entry) => [entry.path, entry]));
    const recent = recentPaths
      .filter((path) => path !== activePath)
      .map((path) => byPath.get(path))
      .filter((entry): entry is NavigationEntry => !!entry)
      .slice(0, 5)
      .map((entry) => ({ entry, excerpt: entry.summary }));
    const sections: SearchSection[] = [];
    if (recent.length) sections.push({ label: 'Recently viewed', options: recent });
    const start = groups[0];
    if (start)
      sections.push({
        label: start.label,
        options: start.items.map((entry) => ({ entry, excerpt: entry.summary })),
      });
    return sections;
  }
  const labelFor = new Map<string, string>();
  for (const group of groups)
    for (const entry of group.items) labelFor.set(entry.path, group.label);
  // Sections appear in the order of their best-ranked result.
  const sections = new Map<string, SearchOption[]>();
  for (const { entry, excerpt } of searchNavigationEntries(entries, needle)) {
    const label = labelFor.get(entry.path) ?? 'Other';
    const options = sections.get(label) ?? [];
    options.push({ entry, excerpt });
    sections.set(label, options);
  }
  return [...sections].map(([label, options]) => ({ label, options }));
}

export function SearchDialog({
  open,
  onOpenChange,
  entries,
  activePath,
  recentPaths,
  onNavigate,
  isApplePlatform,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: NavigationEntry[];
  activePath: string;
  recentPaths: string[];
  onNavigate: (path: string) => void;
  isApplePlatform: boolean;
}) {
  const [query, setQuery] = React.useState('');
  const [activeIndex, setActiveIndex] = React.useState(0);
  const listRef = React.useRef<HTMLDivElement>(null);
  const listId = React.useId();
  const optionId = (index: number) => `${listId}-option-${index}`;
  const needle = query.trim().toLowerCase();
  const sections = React.useMemo(
    () => buildSections(entries, needle, recentPaths, activePath),
    [entries, needle, recentPaths, activePath],
  );
  const options = sections.flatMap((section) => section.options);

  React.useEffect(() => {
    if (!open) setQuery('');
  }, [open]);
  React.useEffect(() => setActiveIndex(0), [needle, open]);
  React.useEffect(() => {
    listRef.current
      ?.querySelector(`[id="${optionId(activeIndex)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  });

  const select = (option: SearchOption | undefined) => {
    if (option) onNavigate(option.entry.path);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!options.length) return;
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = (activeIndex + 1) % options.length;
        break;
      case 'ArrowUp':
        next = (activeIndex - 1 + options.length) % options.length;
        break;
      case 'Home':
        if (!event.ctrlKey && !event.metaKey) return;
        next = 0;
        break;
      case 'End':
        if (!event.ctrlKey && !event.metaKey) return;
        next = options.length - 1;
        break;
      case 'PageDown':
        next = Math.min(options.length - 1, activeIndex + 5);
        break;
      case 'PageUp':
        next = Math.max(0, activeIndex - 5);
        break;
      case 'Enter':
        event.preventDefault();
        select(options[activeIndex]);
        return;
      default:
        return;
    }
    event.preventDefault();
    setActiveIndex(next);
  };

  let index = -1;
  const resultCount = needle
    ? `${options.length} ${options.length === 1 ? 'result' : 'results'}`
    : '';

  return (
    <Dialog open={open} onOpenChange={(_event, data) => onOpenChange(data.open)}>
      <DialogSurface className="docs-search" aria-label="Search documentation">
        <div className="docs-search__field">
          <SearchBox
            className="docs-search__input"
            size="large"
            appearance="underline"
            placeholder="Search components, foundations, guides…"
            aria-label="Search documentation"
            role="combobox"
            aria-expanded={options.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={options.length ? optionId(activeIndex) : undefined}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(_event, data) => setQuery(data.value)}
            onKeyDown={onKeyDown}
          />
        </div>
        <div className="docs-search__body" ref={listRef}>
          {options.length ? (
            <div id={listId} role="listbox" aria-label="Search results">
              {sections.map((section) => (
                <div
                  role="group"
                  aria-label={section.label}
                  className="docs-search__section"
                  key={section.label}
                >
                  <div className="docs-search__section-label" aria-hidden="true">
                    {section.label}
                  </div>
                  {section.options.map((option) => {
                    index++;
                    const current = index;
                    return (
                      <a
                        key={`${section.label}:${option.entry.path}`}
                        id={optionId(current)}
                        role="option"
                        tabIndex={-1}
                        aria-selected={current === activeIndex}
                        className="docs-search__option"
                        href={`${import.meta.env.BASE_URL}${option.entry.path.slice(1)}`}
                        onMouseMove={() => current !== activeIndex && setActiveIndex(current)}
                        onClick={(event) => {
                          if (
                            event.button !== 0 ||
                            event.metaKey ||
                            event.ctrlKey ||
                            event.shiftKey ||
                            event.altKey
                          )
                            return;
                          event.preventDefault();
                          select(option);
                        }}
                      >
                        <span className="docs-search__option-title">
                          <span className="docs-search__option-label">
                            <Highlighted text={option.entry.title} needle={needle} />
                          </span>
                          {option.entry.path === activePath ? (
                            <span className="docs-search__option-current">Current page</span>
                          ) : null}
                        </span>
                        {option.excerpt ? (
                          <span className="docs-search__option-excerpt">
                            <Highlighted text={option.excerpt} needle={needle} />
                          </span>
                        ) : null}
                      </a>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="docs-search__empty">
              <p className="docs-search__empty-title">No results for “{query.trim()}”</p>
              <p>Try a component name, a token, or a topic such as “forms” or “color”.</p>
            </div>
          )}
        </div>
        <div className="docs-search__footer">
          <span className="docs-search__hints" aria-hidden="true">
            <span>
              <kbd>↑</kbd>
              <kbd>↓</kbd> to navigate
            </span>
            <span>
              <kbd>↵</kbd> to open
            </span>
            <span>
              <kbd>esc</kbd> to close
            </span>
          </span>
          <span className="docs-search__count" role="status">
            {resultCount}
          </span>
          <span className="docs-search__shortcut" aria-hidden="true">
            <kbd>{isApplePlatform ? '⌘' : 'Ctrl'}</kbd>
            <kbd>K</kbd>
          </span>
        </div>
      </DialogSurface>
    </Dialog>
  );
}
