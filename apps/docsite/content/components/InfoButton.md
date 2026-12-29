---
id: info-button
title: InfoButton
summary: A button that reveals supplemental information in a popover.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=77695-190112
  - label: Fluent info label guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/infolabel/usage'
related:
  - InfoLabel
  - Tooltip
  - Popover
reference:
  component: components-infobutton
---

## Best practices

### Do

- Use InfoButton for supplemental context outside form labels, and use InfoLabel when the information belongs to a form label.
- Keep popover content brief and understandable at a glance.
- Use the medium (default) or large size when possible so the button meets minimum target size requirements.
- Use the small size only when the button has at least 2px of space from other interactive controls, or when people have chosen a compact layout.

### Don't

- Put information people need to complete a task in the popover, because it isn’t always visible.
- Repeat information that’s already visible on the page.
- Add more than one link to the popover.

## Behavior and states

- When someone selects the info button, a popover appears and remains visible until they select something else or press Esc.
- Popovers can include formatting and links.
- Make sure the info button is included in the page’s tab order.
