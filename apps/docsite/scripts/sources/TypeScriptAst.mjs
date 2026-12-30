// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import ts from 'typescript';

// Strips `as`, `satisfies` and parentheses to reach the underlying expression.
export function unwrap(node) {
  while (
    node &&
    (ts.isAsExpression(node) ||
      ts.isSatisfiesExpression(node) ||
      ts.isParenthesizedExpression(node))
  )
    node = node.expression;
  return node;
}
