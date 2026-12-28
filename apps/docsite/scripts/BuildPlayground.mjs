// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const require = createRequire(import.meta.url);
const iconSuffix = /\d*(?:Filled|Regular|Color|Light)$/;

/**
 * Writes a module that maps each Fluent icon family to the per-icon atom modules defining it,
 * so the playground loads only the icons an example names.
 */
async function writeIconIndex(file) {
  const atoms = path.join(
    path.dirname(require.resolve('@fluentui/react-icons/package.json')),
    'lib/atoms/svg',
  );
  const families = {};
  const stems = [];
  for (const filename of (await fs.readdir(atoms)).filter((name) => name.endsWith('.js')).sort()) {
    const stem = filename.slice(0, -3);
    stems.push(stem);
    const source = await fs.readFile(path.join(atoms, filename), 'utf8');
    for (const [, name] of source.matchAll(/^export const (\w+)/gm)) {
      const family = name.replace(iconSuffix, '');
      families[family] ??= [];
      if (!families[family].includes(stem)) families[family].push(stem);
    }
  }
  if (!stems.length) throw new Error('@fluentui/react-icons has no SVG icon atoms.');
  await fs.writeFile(
    file,
    [
      `export const iconFamilies: Record<string, readonly string[]> = ${JSON.stringify(families)};`,
      'const atoms: Record<string, () => Promise<Record<string, unknown>>> = {',
      ...stems.map(
        (stem) =>
          `  ${JSON.stringify(stem)}: () => import(${JSON.stringify(`@fluentui/react-icons/svg/${stem}`)}),`,
      ),
      '};',
      'export function loadIconAtom(stem: string) {',
      '  const load = atoms[stem];',
      '  if (!load) throw new Error(`Unknown icon module ${stem}.`);',
      '  return load();',
      '}',
      '',
    ].join('\n'),
  );
}

/**
 * Builds the example playground into `<outDir>/assets/playground` and returns its page HTML.
 * It is a separate build so its chunks can't change the reference pages' CSS entry.
 */
export async function buildPlayground({
  appRoot,
  basePath,
  outDir,
  runtimeConfigFile,
  initialThemeScript,
  themeStyles,
}) {
  const iconIndexFile = path.join(path.dirname(runtimeConfigFile), 'playground-icons.ts');
  await writeIconIndex(iconIndexFile);
  const manifestFile = '.vite/playground-manifest.json';
  await build({
    configFile: false,
    root: appRoot,
    base: basePath,
    publicDir: false,
    logLevel: 'warn',
    plugins: [
      react(),
      {
        name: 'coreai:playground-virtual-modules',
        resolveId(id) {
          if (id === 'virtual:docsite-runtime-config') return runtimeConfigFile;
          if (id === 'virtual:playground-icons') return iconIndexFile;
        },
      },
    ],
    resolve: {
      dedupe: ['react', 'react-dom', '@fluentui/react-components', '@fluentui/react-icons'],
    },
    build: {
      outDir,
      emptyOutDir: false,
      assetsDir: 'assets/playground',
      manifest: manifestFile,
      // Examples may use any CoreAI or Fluent export, so the entry keeps both libraries whole.
      chunkSizeWarningLimit: 5000,
      rollupOptions: { input: path.join(appRoot, 'src/playground/Main.tsx') },
    },
  });
  const manifest = JSON.parse(await fs.readFile(path.join(outDir, manifestFile), 'utf8'));
  const entry = Object.values(manifest).find((chunk) => chunk.isEntry);
  if (!entry) throw new Error('Playground bundle has no entry point.');
  const css = entry.css ?? [];
  const stylesheets = await Promise.all(
    css.map((filename) => fs.readFile(path.join(outDir, filename), 'utf8')),
  );
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Playground | CoreAI design system</title>
<meta name="robots" content="noindex">
<link rel="icon" href="${basePath}assets/favicon.svg" type="image/svg+xml">
<style>${themeStyles(stylesheets.join('\n'))}</style>
<script>${initialThemeScript}</script>
${css.map((file) => `<link rel="stylesheet" href="${basePath}${file}">`).join('\n')}
</head><body><div id="playground-root"></div><script type="module" src="${basePath}${entry.file}"></script></body></html>
`;
}
