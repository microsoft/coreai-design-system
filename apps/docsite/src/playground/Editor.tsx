// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import { basicSetup } from 'codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { tags } from '@lezer/highlight';
import type { ThemeMode } from '../theme/ThemeProvider';

// Matches CodeBlock: Visual Studio light and Visual Studio 2015 dark.
const highlight: Record<ThemeMode, HighlightStyle> = {
  light: HighlightStyle.define([
    { tag: [tags.comment, tags.docComment], color: '#008000' },
    { tag: [tags.keyword, tags.tagName, tags.standard(tags.name)], color: '#0000ff' },
    { tag: [tags.string, tags.literal, tags.bool, tags.null], color: '#a31515' },
    { tag: [tags.typeName, tags.className, tags.meta], color: '#2b91af' },
    { tag: tags.attributeName, color: '#ff0000' },
  ]),
  dark: HighlightStyle.define([
    { tag: [tags.keyword, tags.bool, tags.null, tags.tagName], color: '#569cd6' },
    { tag: [tags.typeName, tags.className], color: '#4ec9b0' },
    { tag: tags.number, color: '#b8d7a3' },
    { tag: tags.string, color: '#d69d85' },
    { tag: tags.regexp, color: '#9a5334' },
    { tag: [tags.comment, tags.docComment], color: '#57a64a' },
    { tag: tags.meta, color: '#9b9b9b' },
    { tag: tags.attributeName, color: '#9cdcfe' },
  ]),
};

const chrome = EditorView.theme({
  '&': {
    height: '100%',
    color: 'var(--colorNeutralForeground1)',
    backgroundColor: 'var(--colorNeutralBackground1)',
    fontSize: 'var(--fontSizeBase300)',
  },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': {
    fontFamily: 'var(--fontFamilyMonospace)',
    lineHeight: 'var(--lineHeightBase300)',
  },
  '.cm-content': { caretColor: 'var(--colorNeutralForeground1)' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--colorNeutralForeground1)' },
  '.cm-gutters': {
    color: 'var(--colorNeutralForeground3)',
    backgroundColor: 'var(--colorNeutralBackground2)',
    borderRight: 'var(--strokeWidthThin) solid var(--colorNeutralStroke2)',
  },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'var(--colorSubtleBackgroundHover)' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground':
    { backgroundColor: 'var(--colorBrandBackground2Pressed)' },
  '.cm-tooltip': {
    color: 'var(--colorNeutralForeground1)',
    backgroundColor: 'var(--colorNeutralBackground1)',
    border: 'var(--strokeWidthThin) solid var(--colorNeutralStroke1)',
    borderRadius: 'var(--borderRadiusMedium)',
  },
  '.cm-panels': {
    color: 'var(--colorNeutralForeground1)',
    backgroundColor: 'var(--colorNeutralBackground2)',
  },
});

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  mode: ThemeMode;
  label: string;
  describedBy?: string;
}

/** CodeMirror editor for TypeScript + JSX; the parent owns the value. */
export function CodeEditor({ value, onChange, mode, label, describedBy }: CodeEditorProps) {
  const host = React.useRef<HTMLDivElement>(null);
  const view = React.useRef<EditorView>();
  const theme = React.useRef(new Compartment());
  const change = React.useRef(onChange);
  change.current = onChange;

  React.useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          // Tab indents; Escape then Tab moves focus on, as CodeMirror documents.
          keymap.of([indentWithTab]),
          javascript({ jsx: true, typescript: true }),
          chrome,
          theme.current.of(syntaxHighlighting(highlight[mode])),
          EditorView.contentAttributes.of({
            'aria-label': label,
            ...(describedBy ? { 'aria-describedby': describedBy } : {}),
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) change.current(update.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    return () => editor.destroy();
    // The editor is created once; the effects below sync later prop changes.
  }, []);

  React.useEffect(() => {
    const editor = view.current;
    if (!editor || editor.state.doc.toString() === value) return;
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
  }, [value]);

  React.useEffect(() => {
    view.current?.dispatch({
      effects: theme.current.reconfigure(syntaxHighlighting(highlight[mode])),
    });
  }, [mode]);

  return <div ref={host} className="playground-editor" />;
}
