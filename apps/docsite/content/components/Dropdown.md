---
id: dropdown
title: Dropdown
related:
  - Combobox
  - Select
  - DropdownButton
  - Menu
reference:
  component: components-dropdown
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '2070:49483'
summary: >-
  A dropdown lets people choose one or more options from a list. Use it in
  forms where the options require custom styling, or to filter or sort
  information.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=324567-6252
  - label: Fluent guidance
    url: 'https://fluent2.microsoft.design/components/web/react/core/dropdown/usage'
storybookTitles:
  - Components/Dropdown
---

## Best practices

### Do

- Give every dropdown a label: use Field for an external label in forms, or the inline label prop for compact filter and sort controls.
- Use placeholder text as an extra hint about the available options.
- Set the Option text prop to a string value for complex options, especially options containing JSX.
- Set inlinePopup when possible for better VoiceOver support.
- Use the default filled-darker appearance only on surfaces with enough contrast; switch to outline or underline when the surrounding color has less than 3:1 contrast.

### Don't

- Use placeholder text as the dropdown label.
- Repeat the same word or phrase at the beginning of every option.

## Behavior and states

- If placeholder text isn’t set, dropdowns show as empty until a selection is made.
- Selecting a closed single-select dropdown opens the list of options. Choosing an option closes the list.
- For multi-select interactions, each list item is accompanied by a checkbox.
- A multi-select list stays open until someone dismisses it by clicking off the list or pressing Esc.
- Put Dropdown in a Field if you need a label, info button, and validation.
