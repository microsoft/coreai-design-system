---
id: markdown
title: Markdown
summary: >-
  Renders a Markdown string as themed Fluent content, including code blocks and
  tables. Math rendering is opt-in.
resources: []
related:
  - CodeBlock
  - Text
reference:
  component: components-markdown
---

## Best practices

### Do

- Use Markdown to display Markdown-formatted text, such as generated responses or help content, with CoreAI styling.
- Add a language to fenced code blocks, such as `tsx` or `python`, so they render with syntax highlighting.
- Pass the `remark-math` and `rehype-katex` plugins, plus the KaTeX stylesheet, when content includes math.
- Match heading levels in the content to the outline of the surrounding page.
- Use the `components` prop to override or extend individual element renderers.

### Don't

- Use Markdown for short, static interface text; use Text.
- Repeat the same heading text in one document; heading IDs come from the text, so duplicates create conflicting anchors.
- Rely on raw HTML in the content; it isn't rendered by default.
