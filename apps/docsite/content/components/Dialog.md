---
id: dialog
title: Dialog
related:
  - Drawer
  - Popover
  - MessageBar
reference:
  component: components-dialog
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '79014:189219'
summary: A dialog is a window overlaid on the page to focus a task or message.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=168998-1175
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/dialog/usage'
storybookTitles:
  - Components/Dialog
---

## Best practices

### Do

- Structure the dialog with a DialogTitle, DialogContent, and DialogActions inside a DialogBody.
- Use an action button to act on the entire contents of a dialog.
- Keep the text short and interactions to a minimum.
- Have the dialog hug its content vertically, and avoid scrolling content when possible.
- Validate entries before closing the dialog, and show inline validation errors next to the fields people need to correct.
- Reserve alert dialogs for critical decisions, such as irreversible or destructive actions.
- Use a toast notification to confirm the result of the dialog’s action.

### Don't

- Overload the dialog with tabs or expanded sections.
- Open another dialog from within a dialog; use a multi-step flow in a single dialog instead.
- Use more than three buttons in DialogActions.

## Behavior and states

- A modal dialog can be dismissed by selecting outside the container, using the Esc key, or selecting a footer button.
- A non-modal dialog can be dismissed with its Close button, the Esc key, or a footer button, but not by selecting outside the dialog.
- Alert dialogs can only be dismissed by selecting one of the available buttons in the footer.
- Headers and footers remain persistent while overflow body content scrolls behind.
- A checkbox can be included in a modal dialog, but this is a cumbersome interaction, so use it sparingly.
- A required checkbox requests more explicit confirmation or consent, for example, when there is a legal or privacy obligation to do so.
- In such cases, the primary action button is disabled until the checkbox is selected.
- An optional checkbox can give people a way to prevent the dialog from reappearing every time they perform the same action.
- For this purpose, use “Don’t show this message again” as the checkbox label, and don’t disable the action buttons.

## Forms in dialogs

Select **With Form** in the example menu to see controls, submit handling, and
dialog actions together. Use the [Field guidance](./field.md) for labels, hints,
and validation.
