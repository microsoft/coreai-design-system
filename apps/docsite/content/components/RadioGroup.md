---
id: radio-group
title: RadioGroup
navigation:
  group: Components
  showInSidebar: true
figmaPageId: '2070:49485'
summary: >-
  Radio groups let people select a single item from a short list. Use them in
  layouts that offer enough space to list up to five options or if it's
  important to view all options at once.
resources:
  - label: Figma component
    url: >-
      https://www.figma.com/design/eXfSQrRg3poHRgmr0ivN5V/CoreAI-Figma-Library?node-id=219564-4609
  - label: Fluent guidance
    url: >-
      https://fluent2.microsoft.design/components/web/react/core/radiogroup/usage
storybookTitles:
  - Components/RadioGroup
related:
  - Checkbox
  - Select
  - Dropdown
reference:
  component: components-radiogroup
  aliases: [/radio/]
---

## Best practices

### Do

- Use a radio group for one selection from a short list of two to five options.
- Select a default: the safest, most private option, or the most likely one if safety isn't a factor.
- List options in a logical order, such as most likely to least likely, rather than alphabetically.
- Include a "None" option when an answer isn't required.
- Keep option labels short and use sentence case.
- Prefer vertical alignment for scannability and localization.

### Don't

- Use a radio group for more than five options or when space is limited; use a dropdown.
- Use a radio group for multiple selections; use checkboxes.
- Use a radio group as an immediate on/off control; use a switch.

## Behavior and states

- When tabbing, focus falls on the selected option first, or the first option when none is selected.
- Radio groups can be aligned vertically or horizontally.
