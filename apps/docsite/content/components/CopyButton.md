---
id: copy-button
title: CopyButton
summary: A Button preset that copies text to the clipboard with transient confirmation.
resources: []
related:
  - CodeBlock
  - Button
reference:
  component: components-button-copybutton
---

## Best practices

### Do

- Give each copy button an `aria-label` that says what it copies, such as “Copy code.”
- Place the copy button next to the content it copies.
- Keep the default `subtle` appearance so the button doesn’t compete with the content.
- Set `copiedMessage` when a more specific confirmation helps, such as “Link copied.”
- Use `onCopyError` to tell people when copying fails. The button doesn’t show an error on its own.

### Don't

- Add your own “Copied” tooltip or toast. The button already confirms a successful copy.
- Show a copy button when there’s nothing to copy. If `contentToCopy` is empty, selecting the button does nothing.
