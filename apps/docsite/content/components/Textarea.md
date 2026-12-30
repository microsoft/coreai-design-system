---
id: textarea
title: Textarea
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '7214:127351'
summary: >-
  A textarea allows people to enter long, free-form text data, like a comment.
  If you only need someone to enter one line of information, try an input
  instead.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=62039-177849
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/textarea/usage'
storybookTitles:
  - Components/Textarea
related:
  - Input
  - Field
reference:
  component: components-textarea
---

## Best practices

### Do

- Size the textarea to the approximate volume of expected content.
- Pair placeholder text with a visible label.

### Don't

- Put essential or lengthy information in placeholder text.
- Rely on placeholder text instead of a persistent label or helper text.
- Place the default filled textarea on a surface with less than 3:1 contrast; use the outline appearance instead.

## Behavior and states

- Textareas aren’t resizable by default.
- Overflow content scrolls within the textarea.
- Set the `resize` prop to let people control how much content they see.
- CoreAI textareas use the filled-darker appearance by default.
