---
id: list-item
title: List
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '285738:557'
summary: >-
  A list is a collection of items or information repeated in a vertical stack.
  Use lists to make information easy to scan and access.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=287954-86982
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/list/usage'
storybookTitles:
  - Components/List
related:
  - Table
  - DataGrid
  - Tree
reference:
  component: components-list
  aliases: [/list-content/]
  singlePreview: List examples reuse selection values as DOM IDs. Run one example at a time to keep IDs unique.
---

## Best practices

### Do

- Use a list for independent, vertically stacked, scannable items.
- Keep item structures and line lengths parallel.
- Visually group a list with related content.
- Introduce a list with a heading or a complete sentence so its purpose is clear.
- Use `onAction` instead of `onClick` for an item's primary action so it works alongside selection.

### Don't

- Use a list for nested hierarchy; use a tree.
- Use a list for related columns; use a data grid or table.
- Include empty or disabled list items.
- End list items with semicolons, commas, or conjunctions such as "and" or "or".

## Behavior and states

- For a single action, clicking a list item or pressing Enter or Space while it has focus initiates the action.
- For secondary actions, people press the Right Arrow key to move into the list item.
- Pressing the Left Arrow key or Esc returns to the parent container.
- If selection is the only action, clicking the item or pressing Space or Enter triggers selection.
- For multi-select interactions, each list item is accompanied by a checkbox.
- Items in a list are independent of one another.
