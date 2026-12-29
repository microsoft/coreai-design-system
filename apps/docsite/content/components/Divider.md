---
id: divider
title: Divider
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '2070:49490'
summary: >-
  A divider groups sections of content to create visual rhythm and hierarchy.
  Use dividers along with spacing and text hierarchy to organize content in your
  layout.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=320758-1170
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/divider/usage'
storybookTitles:
  - Components/Divider
related:
  - Toolbar
  - List
reference:
  component: components-divider
---

## Best practices

### Do

- Use dividers along with spacing and text hierarchy, not as the only way to organize content.
- Place dividers above section headings to group content in long text.
- Use DividerLabeled when a divider needs text, and keep the text to a short, sentence-case description of the next section.

### Don't

- Underline headings with dividers.
- Pass text or other content to Divider; it renders a plain line.
- Add dividers where spacing alone already separates content.

## Behavior and states

- Block dividers span the width of their container and create strict distinctions between items.
- Inset dividers don’t extend to the edges of a container and imply closer relationships.
- If a divider only creates visual separation but not content separation, hide it from screen readers with aria-hidden.
