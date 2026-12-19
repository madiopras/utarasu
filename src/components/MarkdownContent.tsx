import { useEffect, useId, useMemo, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { AlertTriangle, Check, Copy, Info, Lightbulb, Sparkles } from 'lucide-react';
import ReactMarkdown, { type Components, type ExtraProps } from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import { parseVideoEmbed } from '../lib/media.js';
import { createHeadingIdFactory } from '../lib/reading.js';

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

type CalloutKind = 'note' | 'tip' | 'warning' | 'prompt';

const CALLOUT_META: Record<CalloutKind, { label: string; Icon: typeof Info }> = {
  note: { label: 'Catatan', Icon: Info },
  tip: { label: 'Tips', Icon: Lightbulb },
  warning: { label: 'Perhatian', Icon: AlertTriangle },
  prompt: { label: 'Prompt AI', Icon: Sparkles },
};

interface MdastNode {
  type: string;
  depth?: number;
  value?: string;
  children?: MdastNode[];
  data?: { hProperties?: Record<string, string> };
}

type HastLikeNode = {
  type?: string;
  value?: unknown;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastLikeNode[];
};

type MermaidModule = typeof import('mermaid').default;
let mermaidLoader: Promise<MermaidModule> | null = null;
let mermaidRenderSequence = 0;

function mdastText(node: MdastNode | undefined): string {
  if (!node) return '';
  if (typeof node.value === 'string') return node.value;
  return node.children?.map(mdastText).join('') ?? '';
}

function remarkHeadingIds() {
  return (tree: MdastNode) => {
    const nextHeadingId = createHeadingIdFactory();
    const visit = (node: MdastNode) => {
      if (node.type === 'heading' && (node.depth === 2 || node.depth === 3)) {
        const id = nextHeadingId(mdastText(node));
        node.data = {
          ...node.data,
          hProperties: {
            ...(node.data?.hProperties ?? {}),
            id,
          },
        };
      }
      if (node.children) {
        for (const child of node.children) visit(child);
      }
    };
    visit(tree);
  };
}

function remarkCallouts() {
  return (tree: MdastNode) => {
    const visit = (node: MdastNode) => {
      if (node.type === 'blockquote' && node.children?.length) {
        const firstChild = node.children[0];
        if (firstChild.type === 'paragraph' && firstChild.children?.length) {
          const firstInline = firstChild.children[0];
          if (firstInline.type === 'text' && typeof firstInline.value === 'string') {
            const match = firstInline.value.match(/^\[!(NOTE|TIP|WARNING|PROMPT)\](?:\r?\n|[ \t]+|$)/i);
            if (match) {
              const calloutType = match[1].toLowerCase();
              const remaining = firstInline.value.slice(match[0].length);
              if (remaining) {
                firstInline.value = remaining;
              } else {
                firstChild.children.shift();
                if (firstChild.children[0]?.type === 'break') {
                  firstChild.children.shift();
                }
                if (firstChild.children.length === 0) {
                  node.children.shift();
                }
              }
              node.data = {
                ...node.data,
                hProperties: {
                  ...(node.data?.hProperties ?? {}),
                  'data-callout': calloutType,
                },
              };
            }
          }
        }
      }
      if (node.children) {
        for (const child of node.children) visit(child);
      }
    };
    visit(tree);
  };
}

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

function blockText(node: HastLikeNode | undefined): string {
  if (!node) return '';
  if (node.type === 'text' && typeof node.value === 'string') return node.value;
  if (node.tagName === 'br') return '\n';
  const inner = node.children?.map(blockText).join('') ?? '';
  if (node.tagName === 'p' || node.tagName === 'li') return `${inner}\n`;
  return inner;
}

function codeLanguage(node: HastLikeNode | undefined): string {
  const codeNode = node?.children?.find((child) => child.tagName === 'code');
  const className = codeNode?.properties?.className;
  const classes = Array.isArray(className) ? className.map(String) : typeof className === 'string' ? className.split(' ') : [];
  return classes.find((name) => name.startsWith('language-'))?.replace('language-', '') || 'plaintext';
}

function isSafeImageSrc(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  return /^https?:\/\//i.test(trimmed);
}

function isCalloutKind(value: unknown): value is CalloutKind {
  return value === 'note' || value === 'tip' || value === 'warning' || value === 'prompt';
}

function CopyButton({ source, className = '', idleLabel = 'Salin' }: { source: string; className?: string; idleLabel?: string }) {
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

  const copyLabel = copyState === 'copied' ? 'Tersalin' : copyState === 'error' ? 'Gagal menyalin' : idleLabel;

  return (
    <button className={`code-copy-button${className ? ` ${className}` : ''}`} type="button" onClick={copyCode} aria-label={`${copyLabel} sumber`}>
      {copyState === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{copyLabel}</span>
    </button>
  );
}

function VideoEmbed({ rawUrl, caption }: { rawUrl: string; caption?: string }) {
  const parsed = parseVideoEmbed(rawUrl);

  if (!parsed) {
    return (
      <figure className="markdown-video-frame markdown-video-frame--error not-prose">
        <p>Video tidak dapat disematkan. Gunakan tautan YouTube atau file MP4/WebM HTTPS yang valid.</p>
      </figure>
    );
  }

  if (parsed.kind === 'youtube') {
    return (
      <figure className="markdown-video-frame not-prose">
        <div className="markdown-video-ratio">
          <iframe
            src={parsed.embedUrl}
            title={caption || 'Video tutorial utaraSU'}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  }

  return (
    <figure className="markdown-video-frame not-prose">
      <video className="markdown-video-player" controls playsInline preload="metadata">
        <source src={parsed.src} type={parsed.mimeType} />
      </video>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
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

  if (language === 'video') {
    const lines = source.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const caption = lines.slice(1).join(' ') || undefined;
    return <VideoEmbed rawUrl={lines[0] || ''} caption={caption} />;
  }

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

function MarkdownHeading2({ node: _node, className = '', ...props }: ComponentPropsWithoutRef<'h2'> & ExtraProps) {
  return <h2 {...props} className={`markdown-heading${className ? ` ${className}` : ''}`} />;
}

function MarkdownHeading3({ node: _node, className = '', ...props }: ComponentPropsWithoutRef<'h3'> & ExtraProps) {
  return <h3 {...props} className={`markdown-heading${className ? ` ${className}` : ''}`} />;
}

function MarkdownParagraph({ node, children, ...props }: ComponentPropsWithoutRef<'p'> & ExtraProps) {
  const hastNode = node as HastLikeNode | undefined;
  const meaningful = (hastNode?.children ?? []).filter(
    (child) => !(child.type === 'text' && typeof child.value === 'string' && child.value.trim() === ''),
  );

  if (meaningful.length === 1 && meaningful[0].tagName === 'img') {
    const imgProps = meaningful[0].properties ?? {};
    const src = imgProps.src;
    if (isSafeImageSrc(src)) {
      const alt = typeof imgProps.alt === 'string' ? imgProps.alt : '';
      const title = typeof imgProps.title === 'string' ? imgProps.title : '';
      const caption = title || alt;
      return (
        <figure className="markdown-image not-prose">
          <img src={src} alt={alt} loading="lazy" decoding="async" />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      );
    }
  }

  if (meaningful.length === 1 && meaningful[0].tagName === 'a') {
    const href = meaningful[0].properties?.href;
    const linkLabel = nodeText(meaningful[0]).trim();
    if (typeof href === 'string' && linkLabel === href.trim() && parseVideoEmbed(href)) {
      return <VideoEmbed rawUrl={href} />;
    }
  }

  return <p {...props}>{children}</p>;
}

function MarkdownImage({ node: _node, className = '', alt = '', ...props }: ComponentPropsWithoutRef<'img'> & ExtraProps) {
  return <img {...props} alt={alt} className={`markdown-inline-img${className ? ` ${className}` : ''}`} loading="lazy" decoding="async" />;
}

function MarkdownLink({ node: _node, href = '', target, rel, ...props }: ComponentPropsWithoutRef<'a'> & ExtraProps) {
  const isExternal = /^https?:\/\//i.test(href);
  return (
    <a
      {...props}
      href={href}
      target={isExternal ? '_blank' : target}
      rel={isExternal ? 'noopener noreferrer' : rel}
    />
  );
}

function MarkdownBlockquote({ node, children, ...props }: ComponentPropsWithoutRef<'blockquote'> & ExtraProps) {
  const hastNode = node as HastLikeNode | undefined;
  const rawCallout = (props as Record<string, unknown>)['data-callout'] ?? hastNode?.properties?.['data-callout'];
  const calloutKind = typeof rawCallout === 'string' ? rawCallout.toLowerCase() : null;

  if (isCalloutKind(calloutKind)) {
    const { label, Icon } = CALLOUT_META[calloutKind];
    const copySource = calloutKind === 'prompt' ? blockText(hastNode).replace(/\n{3,}/g, '\n\n').trim() : '';
    const cleanProps = { ...(props as Record<string, unknown>) };
    delete cleanProps['data-callout'];

    return (
      <aside {...(cleanProps as ComponentPropsWithoutRef<'aside'>)} className={`markdown-callout markdown-callout--${calloutKind} not-prose`}>
        <div className="markdown-callout__head">
          <span className="markdown-callout__title">
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </span>
          {calloutKind === 'prompt' && copySource && (
            <CopyButton source={copySource} className="callout-copy-button" idleLabel="Salin prompt" />
          )}
        </div>
        <div className="markdown-callout__body">{children}</div>
      </aside>
    );
  }

  return <blockquote {...props}>{children}</blockquote>;
}

const markdownComponents: Components = {
  h2: MarkdownHeading2,
  h3: MarkdownHeading3,
  p: MarkdownParagraph,
  img: MarkdownImage,
  a: MarkdownLink,
  blockquote: MarkdownBlockquote,
  pre: CodeBlock,
  table: MarkdownTable,
};

export function MarkdownContent({ children }: { children: string }) {
  const remarkPlugins = useMemo(() => [remarkGfm, remarkHeadingIds, remarkCallouts], []);
  return (
    <div className="markdown-prose prose max-w-none">
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true, plainText: ['text', 'txt', 'plaintext', 'mermaid', 'video'] }]]}
        components={markdownComponents}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
