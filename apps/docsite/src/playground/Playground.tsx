// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import * as React from 'react';
import {
  Button,
  CoreAIFluentProvider,
  Select,
  azureDarkTheme,
  azureLightTheme,
  coreaiDarkTheme,
  coreaiLightTheme,
} from '@coreai-ds/react-components';
import { Spinner } from '@fluentui/react-components';
import { ArrowResetRegular, Flash20Regular, LinkRegular, PlayRegular } from '@fluentui/react-icons';
import { CoreAILogo } from '../components/Icons';
import { useThemeMode } from '../theme/ThemeProvider';
import { openInStackBlitz } from '../reference-proof/StackBlitz';
import { CodeEditor } from './Editor';
import { compile, evaluate } from './Runtime';
import { decodeSource, encodeSource } from './Share';

const base = import.meta.env.BASE_URL;

const previewThemes = {
  'coreai-light': { label: 'CoreAI light', theme: coreaiLightTheme },
  'coreai-dark': { label: 'CoreAI dark', theme: coreaiDarkTheme },
  'azure-light': { label: 'Azure light', theme: azureLightTheme },
  'azure-dark': { label: 'Azure dark', theme: azureDarkTheme },
};
type PreviewTheme = keyof typeof previewThemes;

const starter = `import * as React from 'react';
import { Button } from '@coreai-ds/react-components';

export default function Example() {
  return <Button appearance="primary">Hello, CoreAI</Button>;
}
`;

interface Session {
  original: string;
  source: string;
  title: string;
  example?: string;
}

async function readSession(): Promise<Session> {
  const params = new URLSearchParams(window.location.search);
  const shared = new URLSearchParams(window.location.hash.slice(1)).get('code');
  const example = params.get('example') ?? undefined;
  let original = starter;
  if (example) {
    if (!/^[a-z0-9-]+$/.test(example)) throw new Error(`"${example}" is not an example id.`);
    const response = await fetch(`${base}source/examples/${example}.tsx`);
    if (!response.ok) throw new Error(`Example ${example} was not found.`);
    original = await response.text();
  }
  return {
    original,
    source: shared ? await decodeSource(shared) : original,
    title: params.get('title') ?? '',
    example,
  };
}

function message(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

class PreviewBoundary extends React.Component<
  { onError: (error: Error) => void; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

type Status = 'loading' | 'running' | 'ready' | 'error';
const statusLabels: Record<Status, string> = {
  loading: 'Loading',
  running: 'Running',
  ready: 'Ready',
  error: 'Error',
};

export function Playground() {
  const { mode, brand } = useThemeMode();
  const [session, setSession] = React.useState<Session>();
  const [source, setSource] = React.useState('');
  const [Example, setExample] = React.useState<React.ComponentType>();
  const [runKey, setRunKey] = React.useState(0);
  const [error, setError] = React.useState<string>();
  const [status, setStatus] = React.useState<Status>('loading');
  const [notice, setNotice] = React.useState('');
  const [previewTheme, setPreviewTheme] = React.useState<PreviewTheme>(
    `${brand === 'azure' ? 'azure' : 'coreai'}-${mode}`,
  );
  const runId = React.useRef(0);
  const lastRun = React.useRef<string>();

  const run = React.useCallback(async (code: string) => {
    const id = ++runId.current;
    lastRun.current = code;
    setStatus('running');
    try {
      const component = await evaluate(code, compile(code));
      if (id !== runId.current) return;
      setExample(() => component);
      setRunKey((key) => key + 1);
      setError(undefined);
      setStatus('ready');
    } catch (failure) {
      if (id !== runId.current) return;
      setError(message(failure));
      setStatus('error');
    }
  }, []);

  React.useEffect(() => {
    readSession().then(
      (loaded) => {
        setSession(loaded);
        setSource(loaded.source);
        void run(loaded.source);
      },
      (failure) => {
        setError(message(failure));
        setStatus('error');
      },
    );
  }, [run]);

  // Re-run shortly after typing stops.
  React.useEffect(() => {
    if (!session || source === lastRun.current) return;
    const timer = window.setTimeout(() => void run(source), 600);
    return () => window.clearTimeout(timer);
  }, [run, session, source]);

  React.useEffect(() => {
    document.title = `${session?.title ? `${session.title} | ` : ''}Playground | CoreAI design system`;
  }, [session?.title]);

  const copyLink = async () => {
    const url = new URL(`${base}playground/`, window.location.origin);
    if (session?.example) url.searchParams.set('example', session.example);
    if (session?.title) url.searchParams.set('title', session.title);
    url.hash = `code=${await encodeSource(source)}`;
    try {
      await navigator.clipboard.writeText(url.href);
      setNotice('Link copied');
    } catch {
      setNotice('Could not copy the link');
    }
    window.history.replaceState(null, '', url);
  };

  React.useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const reportRenderError = React.useCallback((failure: Error) => {
    setError(failure.message);
    setStatus('error');
  }, []);

  return (
    <div className="playground">
      <header className="playground-header">
        <a className="playground-home" href={base} aria-label="CoreAI documentation home">
          <CoreAILogo />
        </a>
        <h1 className="playground-title">
          <span>CoreAI Playground</span>
          {session?.title ? (
            <span className="playground-title__example">{session.title}</span>
          ) : null}
        </h1>
        <div className="playground-actions">
          <Button appearance="primary" icon={<PlayRegular />} onClick={() => void run(source)}>
            Run
          </Button>
          <Button
            icon={<ArrowResetRegular />}
            // Stays focusable so focus isn't lost when Reset disables itself.
            disabledFocusable={!session || source === session.original}
            onClick={() => {
              if (!session) return;
              setSource(session.original);
              void run(session.original);
            }}
          >
            Reset
          </Button>
          <Button icon={<LinkRegular />} disabled={!session} onClick={() => void copyLink()}>
            Copy link
          </Button>
          <Button
            icon={<Flash20Regular />}
            disabled={!session}
            onClick={() =>
              openInStackBlitz({
                code: source,
                title: session?.title ? `CoreAI ${session.title}` : 'CoreAI example',
                description: 'Created in the CoreAI Playground',
              })
            }
          >
            StackBlitz
          </Button>
          <label className="playground-theme">
            <span>Preview theme</span>
            <Select
              value={previewTheme}
              onChange={(_, data) => setPreviewTheme(data.value as PreviewTheme)}
            >
              {Object.entries(previewThemes).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </header>
      <main className="playground-main">
        <section className="playground-pane" aria-labelledby="playground-source">
          <div className="playground-pane__header">
            <h2 id="playground-source">Example.tsx</h2>
            <span id="playground-editor-hint">TypeScript · Esc then Tab leaves the editor</span>
          </div>
          {session ? (
            <CodeEditor
              value={source}
              onChange={setSource}
              mode={mode}
              label="Example source"
              describedBy="playground-editor-hint"
            />
          ) : (
            <div className="playground-editor" />
          )}
        </section>
        <section className="playground-pane" aria-labelledby="playground-preview">
          <div className="playground-pane__header">
            <h2 id="playground-preview">Preview</h2>
            <span className="playground-status" role="status">
              {status === 'loading' || status === 'running' ? <Spinner size="extra-tiny" /> : null}
              {notice || statusLabels[status]}
            </span>
          </div>
          <div className="playground-preview">
            {/* Fluent copies the provider's class to portals, so layout styles stay on the wrapper. */}
            <CoreAIFluentProvider
              className="playground-preview__theme"
              theme={previewThemes[previewTheme].theme}
            >
              {Example ? (
                <PreviewBoundary key={runKey} onError={reportRenderError}>
                  <Example />
                </PreviewBoundary>
              ) : null}
            </CoreAIFluentProvider>
          </div>
          {error ? (
            <div className="playground-error" role="alert">
              <h3>Problem</h3>
              <pre>{error}</pre>
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
