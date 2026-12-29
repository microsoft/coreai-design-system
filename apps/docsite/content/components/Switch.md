---
id: switch
title: Switch
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '2070:49484'
summary: >-
  A switch lets someone choose between two mutually exclusive options, like on
  or off. Activating a switch triggers an immediate change.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=6022-126541
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/switch/usage'
storybookTitles:
  - Components/Switch
related:
  - Checkbox
  - ToggleButton
reference:
  component: components-switch
---

## Best practices

### Do

- Use a switch for two mutually exclusive states when the change takes effect immediately.
- Use a visible label in most contexts.
- Keep the label short, preferably a two- to four-word noun phrase such as “Focused inbox.”

### Don't

- Use a switch when people must take an extra step, like selecting Submit, to apply the change; use a checkbox.
- Use a switch for an indeterminate state; use a checkbox.
- Label switches with “Turn on” or “Turn off.”

## Behavior and states

- Activating a switch triggers an immediate change.
- A switch without a visible label must appear in an obvious context.
- Use hidden label text to identify an icon-only switch to screen readers.
