// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import type { ComponentType } from 'react';
import * as React from 'react';
import * as ReactJsxRuntime from 'react/jsx-runtime';
import * as ReactDom from 'react-dom';
import * as ReactDomClient from 'react-dom/client';
import * as CoreAI from '@coreai-ds/react-components';
import * as Fluent from '@fluentui/react-components';
import * as FluentJsxRuntime from '@fluentui/react-jsx-runtime/jsx-runtime';
import { transform } from 'sucrase';
import * as iconUtilities from '@fluentui/react-icons/utils';
import * as iconProviders from '@fluentui/react-icons/providers';
import { iconFamilies, loadIconAtom } from 'virtual:playground-icons';

type ModuleExports = Record<string, unknown>;

const ready = (namespace: object) => () => Promise.resolve(namespace as ModuleExports);

/**
 * Packages examples may import. The playground UI already bundles the ones that load
 * immediately; the rest load only when an example needs them.
 */
const packages: Record<string, () => Promise<ModuleExports>> = {
  react: ready(React),
  'react/jsx-runtime': ready(ReactJsxRuntime),
  'react-dom': ready(ReactDom),
  'react-dom/client': ready(ReactDomClient),
  '@coreai-ds/react-components': ready(CoreAI),
  '@fluentui/react-components': ready(Fluent),
  '@fluentui/react-components/unstable': () => import('@fluentui/react-components/unstable'),
  '@fluentui/react-jsx-runtime': () => import('@fluentui/react-jsx-runtime'),
  '@fluentui/react-jsx-runtime/jsx-runtime': ready(FluentJsxRuntime),
  '@fluentui/react-motion-components-preview': () =>
    import('@fluentui/react-motion-components-preview'),
  '@fluentui/react-utilities': () => import('@fluentui/react-utilities'),
  '@ctrl/tinycolor': () => import('@ctrl/tinycolor'),
  '@dnd-kit/core': () => import('@dnd-kit/core'),
  '@dnd-kit/sortable': () => import('@dnd-kit/sortable'),
  '@dnd-kit/utilities': () => import('@dnd-kit/utilities'),
  'react-window': () => import('react-window'),
  'react-router-dom': () => import('react-router-dom'),
};

export const supportedModules = [...Object.keys(packages), '@fluentui/react-icons'].sort();

const iconSuffix = /\d*(?:Filled|Regular|Color|Light)$/;
const loaded = new Map<string, Promise<ModuleExports>>();

function once(key: string, load: () => Promise<ModuleExports>) {
  let module = loaded.get(key);
  if (!module) {
    module = load();
    module.catch(() => loaded.delete(key));
    loaded.set(key, module);
  }
  return module;
}

/** Presents ESM and CommonJS namespaces the way compiled `require` calls expect. */
function interop(namespace: ModuleExports): ModuleExports {
  const fallback = namespace.default;
  return {
    ...(fallback && typeof fallback === 'object' ? (fallback as ModuleExports) : {}),
    ...namespace,
    __esModule: true,
    default: fallback ?? namespace,
  };
}

/** @fluentui/react-icons with only the icon families the source names. */
async function loadIcons(source: string) {
  const stems = new Set<string>();
  for (const [name] of source.matchAll(/\b[A-Z][A-Za-z0-9]*(?:Filled|Regular|Color|Light)\b/g))
    for (const stem of iconFamilies[name.replace(iconSuffix, '')] ?? []) stems.add(stem);
  const atoms = await Promise.all(
    [...stems].map((stem) => once(`icon:${stem}`, () => loadIconAtom(stem))),
  );
  const exports: ModuleExports = Object.assign(
    { __esModule: true },
    iconUtilities,
    iconProviders,
    ...atoms,
  );
  return new Proxy(exports, {
    get(target, key) {
      if (typeof key === 'string' && !(key in target) && iconSuffix.test(key))
        throw new Error(`@fluentui/react-icons has no icon named ${key}.`);
      return Reflect.get(target, key);
    },
  });
}

/** Compiles TypeScript + JSX example source into a CommonJS function body. */
export function compile(source: string) {
  const jsxImportSource = /@jsxImportSource\s+(\S+)/.exec(source)?.[1];
  return transform(source, {
    transforms: ['typescript', 'jsx', 'imports'],
    jsxRuntime: 'automatic',
    jsxImportSource,
    production: true,
    filePath: 'Example.tsx',
  }).code;
}

/** Loads the modules compiled code requires, runs it, and returns its default export. */
export async function evaluate(source: string, compiled: string): Promise<ComponentType> {
  const specifiers = new Set(
    [...compiled.matchAll(/\brequire\(['"]([^'"]+)['"]\)/g)].map(([, specifier]) => specifier),
  );
  const modules = new Map<string, ModuleExports>();
  await Promise.all(
    [...specifiers].map(async (specifier) => {
      if (specifier === '@fluentui/react-icons') {
        modules.set(specifier, await loadIcons(source));
        return;
      }
      const load = packages[specifier];
      if (!load)
        throw new Error(
          `The playground can't import "${specifier}". Supported modules: ${supportedModules.join(', ')}.`,
        );
      modules.set(specifier, interop(await once(specifier, load)));
    }),
  );
  const module = { exports: {} as ModuleExports };
  // Running user-authored example code is the purpose of the playground.
  new Function('require', 'module', 'exports', compiled)(
    (specifier: string) => modules.get(specifier),
    module,
    module.exports,
  );
  const component = module.exports.default;
  if (typeof component !== 'function' && (typeof component !== 'object' || component === null))
    throw new Error('The example must export a React component as its default export.');
  return component as ComponentType;
}
