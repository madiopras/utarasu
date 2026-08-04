import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const post = {
  id: '11111111-1111-4111-8111-111111111111', slug: 'seo-dinamis', title: 'Metadata Dinamis', excerpt: 'Artikel pengujian metadata dinamis yang dirender langsung dari server.', content_md: '# Isi artikel\n\nKonten tersedia pada HTML awal.', status: 'published', tags: ['seo', 'saas'], cover_image_path: 'covers/seo.svg', cover_image_alt: 'Ilustrasi SEO utaraSU', social_image_path: 'social/seo.png', social_image_alt: 'Preview sosial artikel SEO utaraSU', seo_title: 'Metadata Dinamis untuk SaaS', seo_description: 'Pelajari penerapan metadata dinamis untuk website SaaS utaraSU.', author_name: 'Tim utaraSU', author_id: '22222222-2222-4222-8222-222222222222', updated_by: '22222222-2222-4222-8222-222222222222', published_at: '2026-08-04T00:00:00.000Z', created_at: '2026-08-04T00:00:00.000Z', updated_at: '2026-08-04T01:00:00.000Z',
};

process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-publishable-key';

globalThis.fetch = async (input) => {
  const url = new URL(String(input));
  const slugFilter = url.searchParams.get('slug');
  const body = slugFilter === 'eq.tidak-ada' ? [] : [post];
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
};

const { buildSitemap, injectRenderedPage, renderPage } = await import('../.vercel-ssr/entry-server.js');
const siteUrl = 'https://utarasu.com';
const article = await renderPage('/blog/seo-dinamis', siteUrl);
assert.equal(article.status, 200);
assert.match(article.html, /<h1>Metadata Dinamis<\/h1>/);
assert.match(article.html, /Konten tersedia pada HTML awal/);
assert.match(article.head, /property="og:type" content="article"/);
assert.match(article.head, /social\/seo\.png/);
assert.match(article.head, /BlogPosting/);
assert.doesNotMatch(article.head, /hreflang=/);

const document = injectRenderedPage(await readFile('dist/index.html', 'utf8'), article);
assert.match(document, /<html lang="id">/);
assert.match(document, /window\.__UTARASU_DATA__/);
assert.match(document, /Metadata Dinamis untuk SaaS — utaraSU/);

const missing = await renderPage('/blog/tidak-ada', siteUrl);
assert.equal(missing.status, 404);
assert.match(missing.head, /content="noindex, nofollow"/);

const home = await renderPage('/en', siteUrl);
assert.equal(home.status, 200);
assert.match(home.html, /AI built for how Sumatra works/);
assert.match(home.head, /hreflang="id"/);
assert.match(home.head, /hreflang="en"/);

const sitemap = await buildSitemap(siteUrl);
assert.match(sitemap, /<loc>https:\/\/utarasu\.com\/blog\/seo-dinamis<\/loc>/);
assert.match(sitemap, /hreflang="x-default"/);
assert.match(sitemap, /<image:image>/);

console.log('SSR metadata, rendered content, hreflang, sitemap, and 404 checks passed.');
