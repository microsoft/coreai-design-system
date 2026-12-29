---
id: dropdown-button
title: DropdownButton
summary: 'A Dropdown with a labeled, button-like trigger instead of an input field.'
resources: []
related:
  - Dropdown
  - MenuButton
  - SplitButton
reference:
  component: components-button-dropdownbutton
---

## Best practices

### Do

- Use DropdownButton for compact selections in toolbars and above lists, such as sort order or view options.
- Keep the label short and specific, such as “Sort by,” so the trigger reads clearly as “Sort by: Newest” once a value is selected.
- Use sentence case for the label and options.
- Set clearable when people should be able to return to the unselected state.
- Use the default secondary appearance, and choose subtle only when the trigger needs less emphasis.

### Don't

- Use DropdownButton for form fields; use Dropdown in a Field instead.
- Use DropdownButton to run commands; use a MenuButton instead.
- Repeat the label text in every option.
