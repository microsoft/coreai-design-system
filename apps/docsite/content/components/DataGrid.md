---
id: data-grid-cell-medium
title: DataGrid
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '298485:4122'
summary: >-
  Presents data in a two-dimensional DataGrid format, arranged in columns and
  rows in a rectangular form.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=298485-9476
storybookTitles:
  - Components/DataGrid
related:
  - Table
  - List
  - DetailsList
reference:
  component: components-datagrid
  aliases:
    - /data-grid-cell-action-header/
    - /data-grid-cell-large/
    - /data-grid-cell-small/
    - /data-grid-cell-smaller/
    - /data-grid-content-header/
---

## Best practices

### Do

- Include a header row so every column has a visible name.
- Use a hyphen (-) for any empty values.
- Left-align textual data and categorical numeric data within cells.
- Use the cell link variant instead of the cell text variant so people can distinguish links from text in adjoining cells.
- Use a subtle badge with a status icon instead of an outline badge.
- Consider a sticky header when a DataGrid has more than 20 items per page, more than five columns, or sortable columns.
- Consider a sticky header when values may be ambiguous without column headers or when people need to act on selected resources.
- Set a minimum width so the DataGrid displays properly at high zoom levels and on small screens.

### Don't

- Use a DataGrid to display single-column content.
- Allow text to wrap to more than three lines.
- Leave too much white space after cell content.
- Use a sticky header in DataGrids without actions in the header.
- Use a sticky header for continuous scrolling.
- Place interactive elements other than sort controls inside header cells.

## Behavior and states

- DataGrids don’t require reflow by default, but designers can set column priorities for smaller screens.
- Less critical columns may be hidden first; essential ones should always remain visible.
- If all columns are important, keep them all and allow horizontal scrolling instead.
