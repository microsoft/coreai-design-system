---
id: codeblock
title: CodeBlock
related:
  - CopyButton
  - Markdown
reference:
  component: components-codeblock
summary: Display source code as plain text or with syntax highlighting.
resources: []
---

## Best practices

### Do

- Set `language` whenever you know the code’s language so it’s syntax highlighted.
- Use `fallbackContent`, such as a skeleton, to show a placeholder while the code loads.
- Constrain the height of long samples and give people a way to show the full code.

### Don't

- Expect the language to be detected automatically. Without `language`, the code displays as plain text.
- Hide the copy button with `hideCopybutton` unless the code isn’t meant to be copied or another control already copies it.

## Usage

`CodeBlock` is a CoreAI component. Import it from
`@coreai-ds/react-components`.

Pass the source string through `code`. Set `language`, such as `tsx` or `css`,
to enable syntax highlighting. Omit `language` to display plain text.

Use `header` for a title or related controls, and `footer` for content below
the code. A copy button appears by default when there is code to copy.
The examples also demonstrate appearance, loading, and fixed-height content.

Displaying source code does not execute it.
