---
id: select
title: Select
summary: Wrapper around the native select element for choosing one option.
resources: []
related:
  - Dropdown
  - Combobox
  - RadioGroup
reference:
  component: components-select
---

## Best practices

### Do

- Use a select to choose one option from a list of at least four options, especially in forms and on mobile.
- Write a short, descriptive label that tells people what the list contains.
- Write options with parallel construction and sentence case, and include "None" when it's a valid choice.
- Set a sensible default with `defaultValue`; otherwise, the first option is selected.
- Wrap a select in Field when you need helper text or validation messages.
- Use the outline or underline appearance when the default `filled-darker` appearance lacks 3:1 contrast with the surface behind it.

### Don't

- Use a select when you need to style or format the options; use a dropdown.
- Use a select when people need to type or filter; use a combobox.
- Use a select for two or three options; use a radio group.
