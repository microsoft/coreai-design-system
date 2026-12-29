---
id: field
title: Field
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '32182:95313'
summary: >-
  A field is a combination of a label and any form component, like an input,
  text area, or dropdown.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=32182-95336
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/field/usage'
storybookTitles:
  - Components/Field
related:
  - Label
  - InfoLabel
  - Input
reference:
  component: components-field
  omitDecorators: >-
    Storybook-only layout decorators are omitted. Examples use the documentation
    preview spacing instead.
---

## Best practices

### Do

- Use Field to add a label and validation message to a form control.
- Use Field to label controls that don’t have their own label, such as ProgressBar.
- Use a short sentence-case label with optional one-line help.
- Use the required prop for mandatory fields.
- Put plain-language errors in validationMessage.
- Choose the validation state that matches the message: error, warning, or success.

### Don't

- Put multiple inputs in one Field, except checkbox or radio groups.
- Use the Field label for a single Checkbox; use the Checkbox label instead.
- Treat placeholder text as the label.
- Show errors before the user interacts.
- Use red for anything other than errors or required marks.
- Show hint text and a validation message at the same time.

## Behavior and states

- Validation states change the visual presentation of the field and can display a validation message.
- Use the required prop to display a red asterisk and announce the field as required to screen readers.
- When a field is disabled, only the form component appears disabled; its label remains enabled.
- Helper text and validation text that appeared before the field was disabled also remain enabled.
- Fields can optionally include info buttons, helper text, and validation states to give people clues about the information they need to enter.

## Forms

For selection controls, read the [Dropdown guidance](./dropdown.md) before choosing
an inline label, external label, or placeholder. Keep labels and validation
accessible, and preserve keyboard behavior.

For a form inside a dialog, see [Forms in dialogs](./dialog.md#forms-in-dialogs).
