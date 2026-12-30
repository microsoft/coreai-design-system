// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from 'node:assert/strict';

/** Docsite under test: the first CLI argument, else the local preview server. */
export const verifyRoot = new URL(process.argv[2] ?? 'http://127.0.0.1:8081/');

export async function readSiteMetadata(root = verifyRoot) {
  const response = await fetch(new URL('llms/index.json', root));
  assert.ok(response.ok, 'Built reference metadata must be available');
  return response.json();
}
