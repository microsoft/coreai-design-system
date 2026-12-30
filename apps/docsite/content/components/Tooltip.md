---
id: tooltip
title: Tooltip
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '1011:48417'
summary: >-
  A tooltip provides supplemental, contextual information elevated near its
  target component. Tooltips should be used to provide helpful but
  non-essential, plain-text information.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=168532-852
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/tooltip/usage'
storybookTitles:
  - Components/Tooltip
related:
  - Popover
  - InfoButton
reference:
  component: components-tooltip
  omitDecorators: >-
    Storybook-only layout decorators are omitted. Examples use the documentation
    preview spacing instead.
---

## Best practices

### Do

- Use tooltips for helpful, non-essential, plain-text information.
- Provide information that isn't already visible instead of restating a visible label.
- Describe an unlabeled control with a short noun phrase, such as "Highlighting pen."
- Briefly describe what a control does using the imperative form, such as "Find text in this file."
- Show the full text of a truncated label, unless it's available elsewhere on the page.
- Position the tooltip so it doesn't obscure important information.

### Don't

- Use tooltips to communicate system feedback.
- Use a tooltip for robust, formatted information; use a popover.
- Add end punctuation unless the tooltip contains a complete sentence.

## Behavior and states

- Tooltips open when the target receives hover or focus.
- They close on blur or when the pointer leaves the target or tooltip container.
- Tooltips appear 4 pixels from their target by default.
- The optional arrow always points to the target element.
