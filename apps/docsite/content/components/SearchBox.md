---
id: search-box
title: SearchBox
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '212891:4'
summary: >-
  A search box lets people enter a query to find information quickly, with the
  option to clear it.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=321831-998
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/searchbox/usage'
storybookTitles:
  - Components/SearchBox
related:
  - Input
  - Combobox
  - FilterableList
reference:
  component: components-searchbox
---

## Best practices

### Do

- Show the most relevant results first when you pair a search box with suggestions.
- Show recent topics when the search box receives focus, then replace them with suggested results as people type.
- Switch to the outline or underline appearance when the default `filled-darker` appearance lacks 3:1 contrast with the surface behind it.
- At small viewport sizes, consider collapsing the search box to a magnifying glass button that opens a full-width search box.

### Don't

- Use a search box for general text entry; use an input.
- Remove the Close button; people expect to clear their query quickly.

## Behavior and states

- The focus animation appears once the search box receives focus.
- The Close button is only present when there’s content in the search box.
- SearchBox doesn’t include a results list; compose it with a list or popup for typeahead suggestions.
