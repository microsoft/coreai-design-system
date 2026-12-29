---
id: filter-bar
title: FilterableList
navigation:
  group: Components
  showInSidebar: true
storybookDefaultStory: Filterable List
figmaPreviewUrl: >-
  https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=432751-1312
preview: figma
figmaPageId: '432751:1312'
summary: >-
  A filter bar combines search and filter controls to help people narrow a data
  set while keeping active criteria visible and easy to revise.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=432751-1312
storybookTitles:
  - Templates/Filterable List
reference:
  component: templates-filterable-list
  sources:
    - src/stories/templates/FilterableList.tsx
  route: templates/FilterableList
---

## Best practices

### Do

- Place the search input first in the toolbar, followed by the filter dropdowns, above the list.
- Use multi-select, clearable dropdowns with inline labels for filters so active criteria stay visible and easy to clear.
- Return to the first page whenever the search or filters change.
- Show the range and total count of results, and say clearly when there are no results.
- Give the search input and the DataGrid accessible names that describe the data set.

### Don't

- Hide active filters behind a separate panel when they fit in the toolbar.
- Reset the search or filters when people sort, select, or page through results.
- Use single-select filters when people may need to match several values in the same category.
