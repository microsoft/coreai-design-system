---
id: text
title: Text
summary: 'Typography primitive for consistent, standardized text styling.'
resources: []
related:
  - Label
  - Markdown
reference:
  component: components-text
---

## Best practices

### Do

- Use Text to display read-only, styled text.
- Use the `as` prop to give text semantic meaning, such as a heading or paragraph; Text renders a `span` by default.
- Use the `preset` prop for standard typography combinations, such as `heading3` or `body`.
- Use the `foreground` prop to set text emphasis instead of custom colors.

### Don't

- Use the deprecated Fluent typography components, such as `Title2` or `Body1`; use the `preset` prop.
- Use Text for editable or interactive content; use an input, button, or link.
- Use `foreground={4}` for essential content; it is the lowest-emphasis color.
