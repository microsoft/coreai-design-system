---
id: message-bar
title: MessageBar
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '100180:181055'
summary: >-
  A message bar communicates important information about the state of the entire
  product or the surface where it appears, such as a page, drawer, dialog, or
  card.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=314567-157305
  - label: Fluent guidance
    url: >-
      https://fluent2.microsoft.design/components/web/react/core/messagebar/usage
storybookTitles:
  - Components/MessageBar
related:
  - Toast
  - Dialog
reference:
  component: components-messagebar
---

## Best practices

### Do

- Match the intent to the situation: info, success, warning, or error.
- Use the CoreAI `brand` intent only for branded informational callouts, not to communicate status.
- Include an action or link in warning and error messages.
- Keep the number of actions to a minimum.
- Include a dismiss button as the container action.
- Group multiple message bars in a `MessageBarGroup`, ordered from most to least critical.

### Don't

- Use a message bar to prevent a destructive action; use a dialog.
- Use it for time-sensitive status that relates to activity elsewhere; use a toast.
- Write long messages; keep content under 100 characters.
- Animate message bars in on page load.

## Behavior and states

- Message bar content never truncates.
- After the second line, reflow pushes actions below the body.
- Message bars can be dismissed with a Close button.
- A dismissed warning or error reappears in the next session until the problem is resolved.
