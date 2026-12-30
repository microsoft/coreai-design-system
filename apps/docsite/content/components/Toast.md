---
id: toast
title: Toast
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '49507:161985'
summary: >-
  A toast displays temporary content that can be dismissed by user action or an
  application timeout.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=49507-161985
storybookTitles:
  - Components/Toast
related:
  - MessageBar
  - Dialog
reference:
  component: components-toast
---

## Best practices

### Do

- Use toasts for non-critical messages.
- Configure defaults, such as position, timeout, and limit, on the toaster.
- Use the politeness setting to distinguish urgent messages from non-urgent ones.
- Let people view toast content in the application after the toast is dismissed.
- Create a keyboard shortcut to move focus to actionable toasts.

### Don't

- Show too many toasts at once.
- Show toasts in different positions within the same application.
- Use more than one toaster in an application.
- Make every toast use assertive politeness.

## Behavior and states

- Toasts can communicate task status, progress, required actions, application updates, or errors.
- Toasts are dispatched through a toaster with the `useToastController` hook.
- People can dismiss toasts, or they can close automatically after a timeout.
