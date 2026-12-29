---
id: table
title: Table
summary: >-
  Low-level primitives for building customizable data tables. Subcomponents:
  TableHeader, TableHeaderCell, TableBody, TableRow, TableCell,
  TableSelectionCell, TableCellLayout.
resources: []
related:
  - DataGrid
  - List
reference:
  component: components-table
---

## Best practices

### Do

- Use Table when you need low-level control over layout or non-standard features; otherwise, use DataGrid.
- Always include a TableHeader row.
- Set a minimum width so the table displays properly at high zoom levels and on small screens.
- Use the `useTableFeatures` hook for common features such as sorting and selection.

### Don't

- Use a table to display single-column content; use a list.
- Override the `role` attribute of table components.
