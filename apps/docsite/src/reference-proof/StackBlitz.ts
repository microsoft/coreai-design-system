// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import { packageVersions, providerSource } from 'virtual:docsite-runtime-config';

const peerPackages = [
  '@coreai-ds/react-components',
  '@fluentui/react-components',
  '@fluentui/react-icons',
  'react',
  'react-dom',
];
const devPackages = [
  '@types/react',
  '@types/react-dom',
  '@vitejs/plugin-react',
  'typescript',
  'vite',
];

function packageName(specifier: string) {
  return specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');
}

/** Bare module specifiers imported by the example's leading import declarations. */
export function importSpecifiers(code: string) {
  // Stop at the first top-level statement so imports quoted inside strings are ignored.
  const end = code.search(/^(?!import\b|[\s}*]|\/[/*]|$)/m);
  const header = end === -1 ? code : code.slice(0, end);
  return [...header.matchAll(/(?:from|import)\s+['"]([^'"./][^'"]*)['"]/g)].map(
    ([, specifier]) => specifier,
  );
}

/** Package names imported by an example, in addition to the CoreAI peer set. */
export function exampleDependencies(code: string) {
  const names = new Set(peerPackages);
  for (const specifier of importSpecifiers(code)) names.add(packageName(specifier));
  if (names.has('react-window')) names.add('@types/react-window');
  return [...names].sort();
}

function pinned(names: readonly string[]) {
  return Object.fromEntries(
    names.map((name) => {
      const version = packageVersions[name];
      if (!version) throw new Error(`No documented version for ${name}.`);
      return [name, version];
    }),
  );
}

/** A Vite + React project that renders one example inside the CoreAI provider. */
export function stackBlitzFiles(code: string, title: string): Record<string, string> {
  const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
  return {
    'package.json': json({
      name: 'coreai-example',
      private: true,
      type: 'module',
      scripts: { dev: 'vite', build: 'vite build' },
      dependencies: pinned(exampleDependencies(code).filter((name) => !name.startsWith('@types/'))),
      devDependencies: pinned([
        ...devPackages,
        ...exampleDependencies(code).filter((name) => name.startsWith('@types/')),
      ]),
    }),
    'index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title.replace(/[<&]/g, (character) => (character === '<' ? '&lt;' : '&amp;'))}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
    'src/main.tsx': `import * as React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
`,
    'src/App.tsx': providerSource,
    'src/Example.tsx': code,
    'tsconfig.json': json({
      compilerOptions: {
        target: 'ES2020',
        lib: ['ES2020', 'DOM', 'DOM.Iterable'],
        module: 'ESNext',
        moduleResolution: 'Bundler',
        jsx: 'react-jsx',
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        isolatedModules: true,
      },
      include: ['src'],
    }),
    'vite.config.ts': `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({ plugins: [react()] });
`,
    '.stackblitzrc': json({ installDependencies: true, startCommand: 'npm run dev' }),
  };
}

/** Opens the example as a new StackBlitz project, as the StackBlitz POST API documents. */
export function openInStackBlitz({
  code,
  title,
  description,
}: {
  code: string;
  title: string;
  description: string;
}) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = 'https://stackblitz.com/run?file=src%2FExample.tsx';
  form.target = '_blank';
  form.hidden = true;
  const fields: Record<string, string> = {
    'project[template]': 'node',
    'project[title]': title,
    'project[description]': description,
  };
  for (const [file, contents] of Object.entries(stackBlitzFiles(code, title)))
    fields[`project[files][${file}]`] = contents;
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.append(input);
  }
  document.body.append(form);
  form.submit();
  form.remove();
}
