---
id: split-button
title: SplitButton
summary: >-
  A split button lets someone take one of several related actions. The dominant
  action is the button label and additional actions are tucked away in a menu.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=160724-5710
  - label: Fluent button guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/button/usage'
related:
  - MenuButton
  - Button
  - Menu
reference:
  component: components-button-splitbutton
---

## Best practices

### Do

- Use a split button when one action is most common and related alternatives can be tucked away in a menu.
- Label the primary button with the dominant action, using active language that reflects what will happen next.
- Be brief. Usually a single verb is best, but include a noun if it increases clarity.
- Use sentence case and no end punctuation.

### Don't

- Put actions in the menu that aren’t related to the primary action.
- Use articles such as “a,” “an,” or “the.”
- Use a split button to navigate to another place; use a link.
- Use a small split button unless people have chosen a compact layout or have an equally efficient way to perform the same action.

## Behavior and states

- Selecting the primary button performs the dominant action.
- Selecting the menu button opens a menu of additional, related actions.
- CoreAI split buttons use the circular shape by default.
