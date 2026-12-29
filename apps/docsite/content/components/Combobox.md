---
id: combobox
title: Combobox
summary: >-
  Text field combined with a dropdown for selecting an option or typing a custom
  value.
resources: []
related:
  - Dropdown
  - Select
  - TagPicker
  - SearchBox
reference:
  component: components-combobox
---

## Best practices

### Do

- Use a combobox when people need to filter a long list by typing or, with `freeform`, enter a value that isn’t in the list.
- Use the inline `label` for compact filter controls, such as “Status: In progress.”
- Use the `outline` or `underline` appearance when the default `filled-darker` background has less than 3:1 contrast with the surrounding surface.

### Don't

- Place a combobox on a surface where the control doesn’t stand out clearly from its surroundings.
- Use a combobox when people only pick from a short list and never need to type. Use a dropdown instead.
