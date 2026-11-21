import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const post = {
  id: '11111111-1111-4111-8111-111111111111', slug: 'seo-dinamis', title: 'Metadata Dinamis', excerpt: 'Artikel pengujian metadata dinamis yang dirender langsung dari server.', content_md: '# Isi artikel\n\nKonten tersedia pada HTML awal.', status: 'published', tags: ['seo', 'saas'], cover_image_path: 'covers/seo.svg', cover_image_alt: 'Ilustrasi SEO utaraSU', social_image_path: 'social/seo.png', social_image_alt: 'Preview sosial artikel SEO utaraSU', seo_title: 'Metadata Dinamis untuk SaaS', seo_description: 'Pelajari penerapan metadata dinamis untuk website SaaS utaraSU.', author_name: 'Tim utaraSU', author_id: '22222222-2222-4222-8222-222222222222', updated_by: '22222222-2222-4222-8222-222222222222', published_at: '2026-08-04T00:00:00.000Z', created_at: '2026-08-04T00:00:00.000Z', updated_at: '2026-08-04T01:00:00.000Z',
};

const manyPosts = Array.from({ length: 12 }, (_, index) => ({
  ...post,
  id: `11111111-1111-4111-8111-${String(index + 1).padStart(12, '0')}`,
  slug: index === 0 ? 'seo-dinamis' : `berita-${index + 1}`,
  title: index === 0 ? 'Metadata Dinamis' : `Berita Pilot ${index + 1}`,
  published_at: `2026-08-${String(20 - index).padStart(2, '0')}T00:00:00.000Z`,
}));

process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-publishable-key';

globalThis.fetch = async (input) => {
  const url = new URL(String(input));
  const slugFilter = url.searchParams.get('slug');
  if (slugFilter === 'eq.tidak-ada') return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
  if (slugFilter === 'eq.seo-dinamis') return new Response(JSON.stringify([post]), { status: 200, headers: { 'Content-Type': 'application/json' } });
  return new Response(JSON.stringify(manyPosts), { status: 200, headers: { 'Content-Type': 'application/json' } });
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
assert.match(article.head, /madio@utarasu\.com/);
assert.match(article.head, /\+6281585629103/);
assert.doesNotMatch(article.head, /hreflang=/);
assert.doesNotMatch(article.head, /video_robot_utarasu\.mp4/);

const document = injectRenderedPage(await readFile('dist/index.html', 'utf8'), article);
assert.match(document, /<html lang="id">/);
assert.match(document, /window\.__UTARASU_DATA__/);
assert.match(document, /Metadata Dinamis untuk SaaS — utaraSU/);
assert.doesNotMatch(document, /video_robot_utarasu\.mp4/);

const missing = await renderPage('/blog/tidak-ada', siteUrl);
assert.equal(missing.status, 404);
assert.match(missing.head, /content="noindex, nofollow"/);

const home = await renderPage('/en', siteUrl);
assert.equal(home.status, 200);
assert.match(home.html, /AI built for how Sumatra works/);
assert.match(home.head, /hreflang="id"/);
assert.match(home.head, /hreflang="en"/);
assert.match(home.head, /rel="preload" href="\/video_robot_utarasu\.mp4"/);

const solution = await renderPage('/id/solusi/agri-sense', siteUrl);
assert.equal(solution.status, 200);
assert.match(solution.head, /SoftwareApplication/);
assert.match(solution.head, /BreadcrumbList/);
assert.doesNotMatch(solution.head, /video_robot_utarasu\.mp4/);

const blogPage1 = await renderPage('/blog', siteUrl);
assert.equal(blogPage1.status, 200);
assert.equal((blogPage1.html.match(/class="blog-index__item"/g) || []).length, 10);
assert.match(blogPage1.html, /blog-index__cover/);
assert.match(blogPage1.html, /covers\/seo\.svg/);
assert.match(blogPage1.html, /blog-pagination/);
assert.match(blogPage1.head, /"@type":"Blog"/);
assert.match(blogPage1.head, /rel="canonical" href="https:\/\/utarasu\.com\/blog"/);
assert.match(blogPage1.head, /rel="next" href="https:\/\/utarasu\.com\/blog\?page=2"/);

const blogPage2 = await renderPage('/blog', siteUrl, '?page=2');
assert.equal(blogPage2.status, 200);
assert.equal((blogPage2.html.match(/class="blog-index__item"/g) || []).length, 2);
assert.match(blogPage2.head, /<title>Blog — Halaman 2 — utaraSU<\/title>/);
assert.match(blogPage2.head, /rel="canonical" href="https:\/\/utarasu\.com\/blog\?page=2"/);
assert.match(blogPage2.head, /rel="prev" href="https:\/\/utarasu\.com\/blog"/);
assert.doesNotMatch(blogPage2.head, /rel="next"/);

const blogOutOfRange = await renderPage('/blog', siteUrl, '?page=99');
assert.equal(blogOutOfRange.status, 404);
assert.match(blogOutOfRange.head, /content="noindex, nofollow"/);

const sitemap = await buildSitemap(siteUrl);
assert.match(sitemap, /<loc>https:\/\/utarasu\.com\/blog\/seo-dinamis<\/loc>/);
assert.match(sitemap, /hreflang="x-default"/);
assert.match(sitemap, /<image:image>/);

console.log('SSR metadata, pagination, rendered content, structured data, hreflang, sitemap, and 404 checks passed.');
