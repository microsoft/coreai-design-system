---
id: portal
title: Portal
summary: 'Renders content at the end of the document, outside the normal DOM tree.'
resources: []
related:
  - Popover
  - Dialog
  - CoreAIFluentProvider
reference:
  component: components-portal-portal
  omitDecorators: >-
    Storybook-only layout decorators are omitted. Examples use the documentation
    preview spacing instead.
---

## Best practices

### Do

- Use Portal for custom overlays that must escape `overflow: hidden` containers or stacking contexts.
- Use components that already render in a portal, such as Menu, Popover, Tooltip, and Dialog, before building your own overlay.
- Keep Portal inside your provider tree so portaled content inherits theme tokens and text direction.
- Pass a `mountNode` when content must render inside a specific element instead of at the end of the document.

### Don't

- Use Portal for content that belongs in the normal page flow.
- Keep portaled content mounted while it is hidden; render it only while it is open.
