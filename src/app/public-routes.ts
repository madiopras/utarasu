import { content, marketingPath } from '../i18n/content.js';
import type { Locale } from '../types.js';

export type MarketingPage = 'home' | 'about' | 'solutions' | 'contact' | 'privacy';

export const BLOG_POSTS_PER_PAGE = 10;

export function parseBlogPageParam(search: string): { page: number; hasParam: boolean; isValid: boolean } {
  const params = new URLSearchParams(search);
  if (!params.has('page')) return { page: 1, hasParam: false, isValid: true };
  const raw = params.get('page')?.trim() ?? '';
  if (!/^[1-9]\d*$/.test(raw)) return { page: 1, hasParam: true, isValid: false };
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1) return { page: 1, hasParam: true, isValid: false };
  return { page: parsed, hasParam: true, isValid: true };
}

export function parseBlogQueryParam(search: string): string {
  const raw = new URLSearchParams(search).get('q') ?? '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, 120);
}

export function blogCategoryPath(slug: string): string {
  return `/blog/kategori/${encodeURIComponent(slug.trim().toLowerCase())}`;
}

export function blogTagPath(tag: string): string {
  return `/blog/tag/${encodeURIComponent(tag.trim().toLowerCase())}`;
}

export function blogSearchString(page: number, query?: string | null): string {
  const params = new URLSearchParams();
  const trimmedQuery = query?.trim();
  if (trimmedQuery) params.set('q', trimmedQuery);
  if (page > 1) params.set('page', String(page));
  const encoded = params.toString();
  return encoded ? `?${encoded}` : '';
}

export function blogPageHref(
  page: number,
  options?: { basePath?: string; query?: string | null },
): string {
  const basePath = options?.basePath || '/blog';
  return `${basePath}${blogSearchString(page, options?.query)}`;
}

export interface PublicRoute {
  kind: 'marketing' | 'blog-index' | 'blog-category' | 'blog-tag' | 'blog-article' | 'not-found';
  locale?: Locale;
  page?: MarketingPage;
  slug?: string;
  category?: string;
  tag?: string;
}

const localizedPages: Record<Locale, Record<string, MarketingPage>> = {
  id: { '': 'home', tentang: 'about', solusi: 'solutions', kontak: 'contact', privasi: 'privacy' },
  en: { '': 'home', about: 'about', solutions: 'solutions', contact: 'contact', privacy: 'privacy' },
};

export function resolvePublicRoute(pathname: string): PublicRoute {
  if (pathname === '/blog') return { kind: 'blog-index' };

  const categoryMatch = pathname.match(/^\/blog\/kategori\/([^/]+)$/);
  if (categoryMatch) {
    try {
      const category = decodeURIComponent(categoryMatch[1]).trim().toLowerCase();
      return category ? { kind: 'blog-category', category } : { kind: 'not-found' };
    } catch {
      return { kind: 'not-found' };
    }
  }

  const tagMatch = pathname.match(/^\/blog\/tag\/([^/]+)$/);
  if (tagMatch) {
    try {
      const tag = decodeURIComponent(tagMatch[1]).trim().toLowerCase();
      return tag ? { kind: 'blog-tag', tag } : { kind: 'not-found' };
    } catch {
      return { kind: 'not-found' };
    }
  }

  const blogMatch = pathname.match(/^\/blog\/([^/]+)$/);
  if (blogMatch) {
    try {
      const slug = decodeURIComponent(blogMatch[1]);
      if (slug === 'kategori' || slug === 'tag') return { kind: 'not-found' };
      return { kind: 'blog-article', slug };
    } catch {
      return { kind: 'not-found' };
    }
  }

  const parts = pathname.split('/').filter(Boolean);
  const locale = parts[0] === 'id' || parts[0] === 'en' ? parts[0] : undefined;
  if (!locale) return { kind: 'not-found' };
  const page = localizedPages[locale][parts[1] || ''];
  if (!page) return { kind: 'not-found', locale };
  if (page !== 'solutions' && parts.length > (page === 'home' ? 1 : 2)) return { kind: 'not-found', locale };
  if (page === 'solutions' && parts[2]) {
    if (parts.length !== 3 || !content[locale].products.some((product) => product.slug === parts[2])) return { kind: 'not-found', locale };
    return { kind: 'marketing', locale, page, slug: parts[2] };
  }
  return { kind: 'marketing', locale, page };
}

export function alternateMarketingPath(route: PublicRoute, locale: Locale): string | null {
  if (route.kind !== 'marketing' || !route.page) return null;
  return marketingPath(locale, route.page, route.slug);
}

export function publicMarketingPaths(): Array<{ path: string; alternate: string }> {
  const pages: MarketingPage[] = ['home', 'about', 'solutions', 'contact', 'privacy'];
  const paths = pages.flatMap((page) => {
    const id = marketingPath('id', page);
    const en = marketingPath('en', page);
    return [{ path: id, alternate: en }, { path: en, alternate: id }];
  });
  for (const product of content.id.products) {
    paths.push({ path: marketingPath('id', 'solutions', product.slug), alternate: marketingPath('en', 'solutions', product.slug) });
    paths.push({ path: marketingPath('en', 'solutions', product.slug), alternate: marketingPath('id', 'solutions', product.slug) });
  }
  return paths;
}
