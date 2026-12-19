import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const categories = [
  { slug: 'berita-ai', name: 'Berita AI & Tech', description: 'Berita terbaru seputar kecerdasan buatan.', sort_order: 1 },
  { slug: 'vibe-coding', name: 'Vibe Coding', description: 'Panduan membangun aplikasi dengan AI coding agent.', sort_order: 2 },
  { slug: 'arsitektur-software', name: 'Arsitektur Software', description: 'Pembahasan Monolith, Microservice, dan Monorepo.', sort_order: 3 },
  { slug: 'video-ai', name: 'Video & Kreatif AI', description: 'Tutorial video AI untuk bisnis dan kreator.', sort_order: 4 },
];

const richMarkdown = [
  '# Isi artikel',
  '',
  'Konten tersedia pada HTML awal.',
  '',
  '## Pendahuluan Arsitektur',
  '',
  'Penjelasan awal.',
  '',
  '### Pola Modular',
  '',
  '> [!PROMPT]',
  '> Buatkan arsitektur modular untuk aplikasi SaaS.',
  '',
  '```video',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  'Demo tutorial video',
  '```',
  '',
  '![Ilustrasi arsitektur](/logo.png)',
  '',
  '## Langkah Implementasi',
  '',
  'Detail implementasi.',
].join('\n');

const post = {
  id: '11111111-1111-4111-8111-111111111111',
  slug: 'seo-dinamis',
  title: 'Metadata Dinamis',
  excerpt: 'Artikel pengujian metadata dinamis yang dirender langsung dari server.',
  content_md: richMarkdown,
  status: 'published',
  category_slug: 'vibe-coding',
  reading_time_minutes: 4,
  tags: ['seo', 'saas'],
  cover_image_path: 'covers/seo.svg',
  cover_image_alt: 'Ilustrasi SEO utaraSU',
  social_image_path: 'social/seo.png',
  social_image_alt: 'Preview sosial artikel SEO utaraSU',
  seo_title: 'Metadata Dinamis untuk SaaS',
  seo_description: 'Pelajari penerapan metadata dinamis untuk website SaaS utaraSU.',
  author_name: 'Tim utaraSU',
  author_id: '22222222-2222-4222-8222-222222222222',
  updated_by: '22222222-2222-4222-8222-222222222222',
  published_at: '2026-08-04T00:00:00.000Z',
  created_at: '2026-08-04T00:00:00.000Z',
  updated_at: '2026-08-04T01:00:00.000Z',
};

const manyPosts = Array.from({ length: 12 }, (_, index) => ({
  ...post,
  id: `11111111-1111-4111-8111-${String(index + 1).padStart(12, '0')}`,
  slug: index === 0 ? 'seo-dinamis' : `berita-${index + 1}`,
  title: index === 0 ? 'Metadata Dinamis' : `Berita Pilot ${index + 1}`,
  excerpt: index === 0 ? post.excerpt : `Ringkasan berita pilot ke-${index + 1}.`,
  category_slug: index % 2 === 0 ? 'vibe-coding' : 'berita-ai',
  tags: index === 0 ? ['seo', 'saas'] : ['pilot'],
  published_at: `2026-08-${String(20 - index).padStart(2, '0')}T00:00:00.000Z`,
}));

process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-publishable-key';

globalThis.fetch = async (input, init) => {
  const url = new URL(String(input));
  if (url.pathname.endsWith('/categories')) {
    return new Response(JSON.stringify(categories), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  let rows = [...manyPosts];
  const slugFilter = url.searchParams.get('slug');
  if (slugFilter?.startsWith('eq.')) rows = rows.filter((item) => item.slug === slugFilter.slice(3));

  const idFilter = url.searchParams.get('id');
  if (idFilter?.startsWith('neq.')) rows = rows.filter((item) => item.id !== idFilter.slice(4));

  const categoryFilter = url.searchParams.get('category_slug');
  if (categoryFilter?.startsWith('eq.')) rows = rows.filter((item) => item.category_slug === categoryFilter.slice(3));

  const tagsFilter = url.searchParams.get('tags');
  if (tagsFilter?.startsWith('cs.{') && tagsFilter.endsWith('}')) {
    const tag = tagsFilter.slice(4, -1);
    rows = rows.filter((item) => item.tags.includes(tag));
  }

  const orFilter = url.searchParams.get('or');
  if (orFilter) {
    const match = orFilter.match(/ilike\.\*([^*]+)\*/i);
    if (match) {
      const needle = match[1].toLowerCase();
      rows = rows.filter((item) => item.title.toLowerCase().includes(needle) || item.excerpt.toLowerCase().includes(needle));
    }
  }

  const total = rows.length;
  const limitParam = url.searchParams.get('limit');
  if (limitParam) {
    rows = rows.slice(0, Number.parseInt(limitParam, 10));
    return new Response(JSON.stringify(rows), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  const headers = init?.headers && typeof init.headers === 'object' ? init.headers : {};
  const rangeHeader = headers.Range || headers.range;
  if (typeof rangeHeader === 'string') {
    const [startStr, endStr] = rangeHeader.split('-');
    const start = Number.parseInt(startStr, 10);
    const end = Number.parseInt(endStr, 10);
    if (total > 0 && start >= total) {
      return new Response(JSON.stringify({ code: 'PGRST103', message: 'Requested range not satisfiable' }), {
        status: 416,
        headers: { 'Content-Type': 'application/json', 'Content-Range': `*/${total}` },
      });
    }
    const sliced = rows.slice(start, end + 1);
    const contentRange = sliced.length > 0 ? `${start}-${start + sliced.length - 1}/${total}` : `*/${total}`;
    return new Response(JSON.stringify(sliced), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Content-Range': contentRange },
    });
  }

  return new Response(JSON.stringify(rows), { status: 200, headers: { 'Content-Type': 'application/json' } });
};

const { buildSitemap, injectRenderedPage, renderPage } = await import('../.vercel-ssr/entry-server.js');
const siteUrl = 'https://utarasu.com';

const article = await renderPage('/blog/seo-dinamis', siteUrl);
assert.equal(article.status, 200);
assert.match(article.html, /<h1>Metadata Dinamis<\/h1>/);
assert.match(article.html, /Konten tersedia pada HTML awal/);
assert.match(article.html, /id="pendahuluan-arsitektur"/);
assert.match(article.html, /article-toc/);
assert.match(article.html, /https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
assert.match(article.html, /markdown-callout--prompt/);
assert.match(article.html, /article-share/);
assert.match(article.html, /article-cta/);
assert.match(article.html, /article-related/);
assert.match(article.head, /property="og:type" content="article"/);
assert.match(article.head, /social\/seo\.png/);
assert.match(article.head, /BlogPosting/);
assert.match(article.head, /"articleSection":"Vibe Coding"/);
assert.match(article.head, /"position":3/);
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
assert.equal(home.initialData.posts?.length, 3);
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
assert.match(blogPage1.html, /blog-categories/);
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

const categoryPage = await renderPage('/blog/kategori/vibe-coding', siteUrl);
assert.equal(categoryPage.status, 200);
assert.equal((categoryPage.html.match(/class="blog-index__item"/g) || []).length, 6);
assert.match(categoryPage.head, /CollectionPage/);
assert.match(categoryPage.head, /BreadcrumbList/);
assert.match(categoryPage.head, /rel="canonical" href="https:\/\/utarasu\.com\/blog\/kategori\/vibe-coding"/);

const unknownCategory = await renderPage('/blog/kategori/tidak-ada', siteUrl);
assert.equal(unknownCategory.status, 404);
assert.match(unknownCategory.head, /content="noindex, nofollow"/);

const tagPage = await renderPage('/blog/tag/seo', siteUrl);
assert.equal(tagPage.status, 200);
assert.equal((tagPage.html.match(/class="blog-index__item"/g) || []).length, 1);
assert.match(tagPage.head, /content="noindex, follow"/);

const searchPage = await renderPage('/blog', siteUrl, '?q=metadata');
assert.equal(searchPage.status, 200);
assert.equal((searchPage.html.match(/class="blog-index__item"/g) || []).length, 1);
assert.match(searchPage.head, /content="noindex, follow"/);

const sitemap = await buildSitemap(siteUrl);
assert.match(sitemap, /<loc>https:\/\/utarasu\.com\/blog\/seo-dinamis<\/loc>/);
assert.match(sitemap, /<loc>https:\/\/utarasu\.com\/blog\/kategori\/vibe-coding<\/loc>/);
assert.doesNotMatch(sitemap, /\/blog\/tag\//);
assert.match(sitemap, /hreflang="x-default"/);
assert.match(sitemap, /<image:image>/);

console.log('SSR metadata, categories, tags, search, TOC, video embeds, callouts, related posts, sitemap, and 404 checks passed.');
