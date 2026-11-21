import { PassThrough } from 'node:stream';
import { StrictMode } from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import App from './App.js';
import { InitialDataProvider, type PublicInitialData } from './app/initial-data.js';
import { BLOG_POSTS_PER_PAGE, parseBlogPageParam, resolvePublicRoute } from './app/public-routes.js';
import { RouterProvider } from './app/router.js';
import { getPublishedPostServer, listPublishedPostsServer } from './server/supabase-rest.js';
import { buildServerSeo } from './server/seo-head.js';

export interface RenderedPage {
  html: string;
  head: string;
  lang: 'id' | 'en';
  status: number;
  initialData: PublicInitialData;
}

async function loadInitialData(pathname: string): Promise<PublicInitialData> {
  const route = resolvePublicRoute(pathname);
  try {
    if (route.kind === 'blog-index' || route.kind === 'marketing' && route.page === 'home') {
      return { pathname, posts: await listPublishedPostsServer() };
    }
    if (route.kind === 'blog-article' && route.slug) {
      return { pathname, post: await getPublishedPostServer(route.slug) };
    }
    return { pathname };
  } catch {
    if (route.kind === 'blog-article') return { pathname, post: null, loadError: true };
    if (route.kind === 'blog-index' || route.kind === 'marketing' && route.page === 'home') return { pathname, posts: [], loadError: true };
    return { pathname, loadError: true };
  }
}

function renderReact(pathname: string, initialData: PublicInitialData): Promise<string> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let renderError: unknown;
    const stream = new PassThrough();
    const chunks: Buffer[] = [];
    stream.on('data', (chunk: Buffer | string) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    stream.on('end', () => {
      settled = true;
      if (renderError) reject(renderError);
      else resolve(Buffer.concat(chunks).toString('utf8'));
    });
    stream.on('error', reject);
    const { pipe, abort } = renderToPipeableStream(
      <StrictMode><InitialDataProvider value={initialData}><RouterProvider initialPathname={pathname} initialSearch={initialData.search ?? ''}><App /></RouterProvider></InitialDataProvider></StrictMode>,
      {
        onAllReady() { pipe(stream); },
        onError(error) { renderError = error; },
        onShellError(error) { reject(error); },
      },
    );
    setTimeout(() => { if (!settled) abort(); }, 15_000).unref();
  });
}

function normalizedBlogSearch(pathname: string, search: string, initialData: PublicInitialData): string {
  if (pathname !== '/blog') return '';
  const { page, isValid } = parseBlogPageParam(search);
  const totalPages = Math.max(1, Math.ceil((initialData.posts?.length ?? 0) / BLOG_POSTS_PER_PAGE));
  if (!isValid || page <= 1 || page > totalPages) return '';
  return `?page=${page}`;
}

export async function renderPage(pathname: string, siteUrl: string, search = ''): Promise<RenderedPage> {
  const loaded = await loadInitialData(pathname);
  const initialData: PublicInitialData = { ...loaded, search: normalizedBlogSearch(pathname, search, loaded) };
  const seo = buildServerSeo(pathname, initialData, siteUrl, search);
  return { html: await renderReact(pathname, initialData), head: seo.head, lang: seo.lang, status: seo.status, initialData };
}

export function injectRenderedPage(template: string, page: RenderedPage): string {
  const serialized = JSON.stringify(page.initialData).replace(/</g, '\\u003c').replace(/-->/g, '--\\u003e');
  return template
    .replace(/<html lang="[^"]*">/, `<html lang="${page.lang}">`)
    .replace(/\s*<meta name="description"[^>]*>/, '')
    .replace(/\s*<title>.*?<\/title>/s, '')
    .replace('</head>', `    ${page.head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${page.html}</div>\n    <script>window.__UTARASU_DATA__=${serialized}</script>`);
}

export { buildSitemap } from './server/sitemap.js';
