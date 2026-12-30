// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

declare module 'virtual:reference-proof-examples' {
  import type { ComponentType } from 'react';
  export const loadExamples: Record<
    string,
    () => Promise<{ examples: Record<string, ComponentType> }>
  >;
}

declare module 'virtual:reference-foundation-data' {
  export const foundationData: import('./FoundationTypes').FoundationData;
}

declare module 'virtual:docsite-runtime-config' {
  /** Base URL of the published Storybook, or an empty string when the build omits it. */
  export const storybookBase: string;
  /** Exact versions of example dependencies and project tooling, keyed by package name. */
  export const packageVersions: Record<string, string>;
  /** App.tsx that renders `./Example` inside the CoreAI provider. */
  export const providerSource: string;
}

declare module 'virtual:playground-icons' {
  /** Icon atom file stems for each icon family (an icon export without its size and variant). */
  export const iconFamilies: Record<string, readonly string[]>;
  /** Loads one @fluentui/react-icons atom module, which exports every size and variant. */
  export function loadIconAtom(stem: string): Promise<Record<string, unknown>>;
}
