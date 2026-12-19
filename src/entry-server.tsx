import { PassThrough } from 'node:stream';
import { StrictMode } from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import App from './App.js';
import { InitialDataProvider, type PublicInitialData } from './app/initial-data.js';
import {
  BLOG_POSTS_PER_PAGE,
  blogSearchString,
  parseBlogPageParam,
  parseBlogQueryParam,
  resolvePublicRoute,
} from './app/public-routes.js';
import { RouterProvider } from './app/router.js';
import { DEFAULT_CATEGORIES } from './lib/categories.js';
import {
  getPublishedPostServer,
  listCategoriesServer,
  listLatestPublishedPostsServer,
  listPublishedPostsPageServer,
  listRelatedPostsServer,
} from './server/supabase-rest.js';
import { buildServerSeo } from './server/seo-head.js';

export interface RenderedPage {
  html: string;
  head: string;
  lang: 'id' | 'en';
  status: number;
  initialData: PublicInitialData;
}

async function loadInitialData(pathname: string, search: string): Promise<PublicInitialData> {
  const route = resolvePublicRoute(pathname);
  try {
    if (route.kind === 'marketing' && route.page === 'home') {
      return { pathname, posts: await listLatestPublishedPostsServer(3) };
    }

    if (route.kind === 'blog-index' || route.kind === 'blog-category' || route.kind === 'blog-tag') {
      const categories = await listCategoriesServer();
      const parsedPage = parseBlogPageParam(search);
      const query = parseBlogQueryParam(search);

      if (route.kind === 'blog-category' && (!route.category || !categories.some((cat) => cat.slug === route.category))) {
        return { pathname, search: '', categories, posts: [], totalPosts: 0 };
      }
      if (!parsedPage.isValid) {
        return { pathname, search: blogSearchString(1, query), categories, posts: [], totalPosts: 0 };
      }

      const result = await listPublishedPostsPageServer({
        page: parsedPage.page,
        pageSize: BLOG_POSTS_PER_PAGE,
        category: route.category,
        tag: route.tag,
        search: query,
      });

      const normalizedSearch = parsedPage.page <= result.totalPages
        ? blogSearchString(parsedPage.page, query)
        : blogSearchString(1, query);

      return {
        pathname,
        search: normalizedSearch,
        categories,
        posts: result.posts,
        totalPosts: result.total,
      };
    }

    if (route.kind === 'blog-article' && route.slug) {
      const [post, categories] = await Promise.all([
        getPublishedPostServer(route.slug),
        listCategoriesServer(),
      ]);
      const relatedPosts = post ? await listRelatedPostsServer(post, 3) : [];
      return { pathname, post, categories, relatedPosts };
    }

    return { pathname };
  } catch {
    if (route.kind === 'blog-article') {
      return { pathname, post: null, categories: [...DEFAULT_CATEGORIES], relatedPosts: [], loadError: true };
    }
    if (route.kind === 'blog-index' || route.kind === 'blog-category' || route.kind === 'blog-tag') {
      return { pathname, search: '', categories: [...DEFAULT_CATEGORIES], posts: [], totalPosts: 0, loadError: true };
    }
    if (route.kind === 'marketing' && route.page === 'home') {
      return { pathname, posts: [], loadError: true };
    }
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

export async function renderPage(pathname: string, siteUrl: string, search = ''): Promise<RenderedPage> {
  const initialData = await loadInitialData(pathname, search);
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
