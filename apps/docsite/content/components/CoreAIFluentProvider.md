---
id: core-aifluent-provider
title: CoreAIFluentProvider
summary: >-
  Root provider applying the CoreAI theme, global styles, and component defaults
  over Fluent's FluentProvider.
resources: []
related:
  - Portal
reference:
  component: components-coreaifluentprovider
---

## Best practices

### Do

- Wrap your app's root in `CoreAIFluentProvider` anywhere you'd otherwise use `FluentProvider`.
- Pass a CoreAI theme, such as `coreaiDarkTheme`, or build one with `createCoreAILightTheme` and `createCoreAIDarkTheme` to change the brand colors.
- Nest a provider to re-theme only part of the page. Each provider themes only its own subtree.
- Set `withComponentDefaults={false}` when you need stock Fluent component defaults, such as when previewing the Web or Teams themes.

### Don't

- Wrap CoreAI components in a plain `FluentProvider`. They lose CoreAI's global styles, style overrides, and default props.
- Pass a `customStyleHooks_unstable` entry for a component unless you mean to replace CoreAI's style hook for it.
