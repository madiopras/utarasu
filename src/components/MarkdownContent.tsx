import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { Check, Copy } from 'lucide-react';
import ReactMarkdown, { type Components, type ExtraProps } from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';

const languageNames: Record<string, string> = {
  bash: 'Bash',
  c: 'C',
  cpp: 'C++',
  csharp: 'C#',
  css: 'CSS',
  diff: 'Diff',
  go: 'Go',
  graphql: 'GraphQL',
  html: 'HTML',
  java: 'Java',
  javascript: 'JavaScript',
  js: 'JavaScript',
  json: 'JSON',
  jsx: 'JSX',
  kotlin: 'Kotlin',
  markdown: 'Markdown',
  md: 'Markdown',
  php: 'PHP',
  plaintext: 'Plain text',
  python: 'Python',
  py: 'Python',
  ruby: 'Ruby',
  rust: 'Rust',
  shell: 'Shell',
  sql: 'SQL',
  swift: 'Swift',
  text: 'Plain text',
  ts: 'TypeScript',
  tsx: 'TSX',
  typescript: 'TypeScript',
  xml: 'XML',
  yaml: 'YAML',
  yml: 'YAML',
};

type HastLikeNode = {
  type?: string;
  value?: unknown;
  tagName?: string;
  properties?: { className?: unknown };
  children?: HastLikeNode[];
};

type MermaidModule = typeof import('mermaid').default;
let mermaidLoader: Promise<MermaidModule> | null = null;
let mermaidRenderSequence = 0;

function cssToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function loadMermaid(): Promise<MermaidModule> {
  if (!mermaidLoader) {
    mermaidLoader = import('mermaid').then(({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        suppressErrorRendering: true,
        theme: 'base',
        fontFamily: cssToken('--font-body'),
        flowchart: { htmlLabels: false, useMaxWidth: true },
        themeVariables: {
          background: cssToken('--color-mermaid-background'),
          primaryColor: cssToken('--color-mermaid-primary'),
          primaryTextColor: cssToken('--color-mermaid-ink'),
          primaryBorderColor: cssToken('--color-mermaid-line'),
          lineColor: cssToken('--color-mermaid-line'),
          secondaryColor: cssToken('--color-mermaid-secondary'),
          tertiaryColor: cssToken('--color-mermaid-tertiary'),
          mainBkg: cssToken('--color-mermaid-primary'),
          nodeBorder: cssToken('--color-mermaid-line'),
          clusterBkg: cssToken('--color-mermaid-secondary'),
          clusterBorder: cssToken('--color-mermaid-line'),
          edgeLabelBackground: cssToken('--color-mermaid-background'),
        },
      });
      return mermaid;
    });
  }
  return mermaidLoader;
}

function nodeText(node: HastLikeNode | undefined): string {
  if (!node) return '';
  if (node.type === 'text' && typeof node.value === 'string') return node.value;
  return node.children?.map(nodeText).join('') ?? '';
}

function codeLanguage(node: HastLikeNode | undefined): string {
  const codeNode = node?.children?.find((child) => child.tagName === 'code');
  const className = codeNode?.properties?.className;
  const classes = Array.isArray(className) ? className.map(String) : typeof className === 'string' ? className.split(' ') : [];
  return classes.find((name) => name.startsWith('language-'))?.replace('language-', '') || 'plaintext';
}

function CopyButton({ source, className = '' }: { source: string; className?: string }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');

  useEffect(() => {
    if (copyState === 'idle') return;
    const timeout = window.setTimeout(() => setCopyState('idle'), 2200);
    return () => window.clearTimeout(timeout);
  }, [copyState]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(source);
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
  }

  const copyLabel = copyState === 'copied' ? 'Tersalin' : copyState === 'error' ? 'Gagal menyalin' : 'Salin';

  return (
    <button className={`code-copy-button${className ? ` ${className}` : ''}`} type="button" onClick={copyCode} aria-label={`${copyLabel} sumber`}>
      {copyState === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{copyLabel}</span>
    </button>
  );
}

function MermaidDiagram({ source }: { source: string }) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const canvasRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ status: 'loading' } | { status: 'ready'; svg: string } | { status: 'error'; message: string }>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    let renderHost: HTMLDivElement | null = null;
    setState({ status: 'loading' });

    async function renderDiagram() {
      try {
        await document.fonts?.ready;
        const mermaid = await loadMermaid();
        const parsed = await mermaid.parse(source, { suppressErrors: true });
        if (!parsed) throw new Error('Invalid Mermaid syntax');
        renderHost = document.createElement('div');
        renderHost.className = 'mermaid-render-host';
        renderHost.setAttribute('aria-hidden', 'true');
        document.body.append(renderHost);
        const renderId = `utarasu-mermaid-${reactId}-${++mermaidRenderSequence}`;
        const { svg } = await mermaid.render(renderId, source, renderHost);
        if (!cancelled) setState({ status: 'ready', svg });
      } catch (error) {
        if (!cancelled) setState({ status: 'error', message: error instanceof Error ? error.message : 'Syntax Mermaid tidak valid.' });
      } finally {
        renderHost?.remove();
      }
    }

    void renderDiagram();
    return () => {
      cancelled = true;
      renderHost?.remove();
    };
  }, [reactId, source]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || state.status !== 'ready') return;
    const parsed = new DOMParser().parseFromString(state.svg, 'image/svg+xml');
    const svg = parsed.documentElement;
    if (svg.tagName.toLowerCase() !== 'svg') {
      setState({ status: 'error', message: 'SVG diagram tidak dapat diproses.' });
      return;
    }
    if (!svg.hasAttribute('role')) svg.setAttribute('role', 'img');
    if (!svg.hasAttribute('aria-label') && !svg.hasAttribute('aria-labelledby')) svg.setAttribute('aria-label', 'Diagram Mermaid');
    svg.setAttribute('focusable', 'false');
    canvas.replaceChildren(document.importNode(svg, true));
  }, [state]);

  return (
    <figure className="mermaid-frame not-prose">
      <figcaption className="mermaid-toolbar">
        <span>Diagram Mermaid</span>
        <CopyButton source={source} className="mermaid-copy-button" />
      </figcaption>
      {state.status === 'loading' && <div className="mermaid-status" role="status">Menyusun diagram…</div>}
      {state.status === 'error' && <div className="mermaid-error" role="alert"><strong>Diagram tidak dapat ditampilkan.</strong><p>Periksa kembali syntax Mermaid pada code block ini. {state.message}</p><pre><code>{source}</code></pre></div>}
      <div ref={canvasRef} className={`mermaid-canvas${state.status === 'ready' ? ' is-ready' : ''}`} />
    </figure>
  );
}

function CodeBlock({ node, children, ...props }: ComponentPropsWithoutRef<'pre'> & ExtraProps) {
  const hastNode = node as HastLikeNode | undefined;
  const language = codeLanguage(hastNode);
  const source = nodeText(hastNode).replace(/\n$/, '');

  if (language === 'mermaid') return <MermaidDiagram source={source} />;

  return (
    <figure className="markdown-code-frame not-prose">
      <figcaption className="markdown-code-toolbar">
        <span>{languageNames[language] || language.toUpperCase()}</span>
        <CopyButton source={source} />
      </figcaption>
      <pre {...props}>{children}</pre>
    </figure>
  );
}

function MarkdownTable({ node: _node, ...props }: ComponentPropsWithoutRef<'table'> & ExtraProps) {
  return <div className="markdown-table-scroll not-prose" role="region" aria-label="Tabel artikel" tabIndex={0}><table {...props} /></div>;
}

const markdownComponents: Components = { pre: CodeBlock, table: MarkdownTable };

export function MarkdownContent({ children }: { children: string }) {
  return (
    <div className="markdown-prose prose max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true, plainText: ['text', 'txt', 'plaintext', 'mermaid'] }]]}
        components={markdownComponents}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
