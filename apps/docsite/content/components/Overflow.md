---
id: overflow
title: Overflow
summary: >-
  Low-level utility that moves items that don't fit into an overflow menu.
  Subcomponents: OverflowItem.
resources: []
related:
  - Toolbar
  - Menu
  - TabList
reference:
  component: components-overflow
---

## Best practices

### Do

- Wrap each item that can overflow in `OverflowItem` with a unique `id`.
- Provide an overflow menu, such as a menu button, so people can still reach hidden items.
- Build the overflow menu with `useOverflowMenu` and `useIsOverflowItemVisible` so it lists only the hidden items.
- Show how many items are hidden, such as "+3 items".

### Don't

- Let the container wrap items onto new lines; Overflow expects a single, non-wrapping row or column.
- Let critical items overflow first; give them a higher `priority`.
