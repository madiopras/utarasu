interface RenderedPage {
  html: string;
  head: string;
  lang: 'id' | 'en';
  status: number;
  initialData: unknown;
}

interface RendererModule {
  injectRenderedPage(template: string, page: RenderedPage): string;
  renderPage(pathname: string, siteUrl: string, search?: string): Promise<RenderedPage>;
}

const rendererModulePath = '../.vercel-ssr/entry-server.js';
const templatePath = fileURLToPath(new URL('../dist/index.html', import.meta.url));
let rendererModulePromise: Promise<RendererModule> | undefined;
let templatePromise: Promise<string> | undefined;

function loadRenderer(): Promise<RendererModule> {
  rendererModulePromise ??= import(rendererModulePath) as Promise<RendererModule>;
  return rendererModulePromise;
}

function loadTemplate(): Promise<string> {
  templatePromise ??= readFile(templatePath, 'utf8');
  return templatePromise;
}

function locationFromRequest(request: Request): { pathname: string; search: string } {
  const url = new URL(request.url);
  const forwarded = url.searchParams.get('path') || '';
  const pathname = (forwarded ? `/${forwarded.replace(/^\/+/, '')}` : '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(url.searchParams);
  params.delete('path');
  const query = params.toString();
  return { pathname, search: query ? `?${query}` : '' };
}

function productionSiteUrl() {
  return (process.env.SITE_URL || process.env.VITE_SITE_URL || 'https://utarasu.com').replace(/\/$/, '');
}

export default {
  async fetch(request: Request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    const { pathname, search } = locationFromRequest(request);
    if (pathname === '/') return Response.redirect(new URL('/id', request.url), 308);
    try {
      const { injectRenderedPage, renderPage } = await loadRenderer();
      const template = await loadTemplate();
      const page = await renderPage(pathname, productionSiteUrl(), search);
      const body = injectRenderedPage(template, page);
      return new Response(request.method === 'HEAD' ? null : body, {
        status: page.status,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=0, must-revalidate',
          'Vercel-CDN-Cache-Control': page.status === 200 ? 's-maxage=60, stale-while-revalidate=300' : 's-maxage=10',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch (error) {
      console.error('SSR render failed.', error);
      return new Response('<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Layanan sementara tidak tersedia — utaraSU</title></head><body><main><h1>Layanan sementara tidak tersedia.</h1><p>Silakan coba kembali beberapa saat lagi.</p></main></body></html>', {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
  },
};
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
