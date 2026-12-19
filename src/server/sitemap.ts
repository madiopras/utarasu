import { blogCategoryPath, publicMarketingPaths } from '../app/public-routes.js';
import { DEFAULT_CATEGORIES } from '../lib/categories.js';
import type { Category, PostSummary } from '../types.js';
import { listCategoriesServer, listPublishedPostsServer, serverMediaUrl } from './supabase-rest.js';

function xml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export async function buildSitemap(siteUrlInput: string): Promise<string> {
  const siteUrl = siteUrlInput.replace(/\/$/, '');
  let posts: PostSummary[];
  let categories: Category[];
  try { posts = await listPublishedPostsServer(); } catch { posts = []; }
  try { categories = await listCategoriesServer(); } catch { categories = [...DEFAULT_CATEGORIES]; }

  const marketing = publicMarketingPaths().map(({ path, alternate }) => {
    const locale = path.startsWith('/en') ? 'en' : 'id';
    const otherLocale = locale === 'id' ? 'en' : 'id';
    return `<url><loc>${xml(`${siteUrl}${path}`)}</loc><xhtml:link rel="alternate" hreflang="${locale}" href="${xml(`${siteUrl}${path}`)}"/><xhtml:link rel="alternate" hreflang="${otherLocale}" href="${xml(`${siteUrl}${alternate}`)}"/><xhtml:link rel="alternate" hreflang="x-default" href="${xml(`${siteUrl}${locale === 'id' ? path : alternate}`)}"/></url>`;
  }).join('');

  const blogIndex = `<url><loc>${xml(`${siteUrl}/blog`)}</loc></url>`;
  const categoryEntries = categories.map((category) => (
    `<url><loc>${xml(`${siteUrl}${blogCategoryPath(category.slug)}`)}</loc></url>`
  )).join('');

  const articles = posts.map((post) => {
    const image = serverMediaUrl(post.social_image_path || post.cover_image_path);
    return `<url><loc>${xml(`${siteUrl}/blog/${post.slug}`)}</loc><lastmod>${xml(post.updated_at)}</lastmod>${image ? `<image:image><image:loc>${xml(image)}</image:loc></image:image>` : ''}</url>`;
  }).join('');

  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${marketing}${blogIndex}${categoryEntries}${articles}</urlset>`;
}
