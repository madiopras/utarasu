import { buildSitemap } from '../src/server/sitemap.js';

const siteUrl = (process.env.SITE_URL || process.env.VITE_SITE_URL || 'https://utarasu.com').replace(/\/$/, '');

export default {
  async fetch() {
    const body = await buildSitemap(siteUrl);
    return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate', 'Vercel-CDN-Cache-Control': 's-maxage=300, stale-while-revalidate=3600' } });
  },
};
