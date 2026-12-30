---
id: button
title: Button
related:
  - CompoundButton
  - ToggleButton
  - SplitButton
  - MenuButton
  - LinkButton
reference:
  component: components-button-button
navigation:
  group: Components
  showInSidebar: true
storybookTitles:
  - Components/Button/Button
  - Components/Button/CompoundButton
  - Components/Button/SplitButton
figmaPageId: '1:420'
summary: >-
  A button triggers an action or event. Use buttons for important actions like
  submitting a response, committing a change, or moving to the next step.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=160313-4460
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/button/usage'
---

## Best practices

### Do

- Use buttons for actions.
- Use one primary button per page for the most recommended action. When several actions have equal priority, give them all neutral appearances.
- Give the primary button prominent placement, either above or to the left of other actions, with the secondary button just to its right. In right-to-left languages, place the primary button on the right.
- Right-align buttons in dialogs and panels where people move through a sequence of screens. Left-align them in single-page forms and focused tasks.
- Use active language that reflects the action that will happen next.
- Be brief. Usually a single verb is best, but include a noun if it increases clarity, such as “Delete folder.”
- Use sentence case.

### Don't

- Use a button to navigate to another place. Use a link instead, except for “Back” and “Next” buttons in a wizard.
- Hide buttons.
- Use articles such as “a,” “an,” or “the.”
- Use end punctuation.
- Use an icon in a call-to-action button.

## Behavior and states

- A standard button initiates a single action or event.
- A toggle button switches a state between on and off. Its rest state indicates off, while its selected state indicates on.
- Use `ToggleButton` for toggle behavior. The compound button doesn’t have a toggle variant.
- Toggle buttons are typically used in toolbars. In other scenarios like a settings panel, use a switch to let someone choose between two mutually exclusive options and trigger an immediate change.
