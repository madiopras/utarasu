import { expect, test } from '@playwright/test';

const mockCategories = [
  { slug: 'berita-ai', name: 'Berita AI & Tech', description: 'Berita terbaru seputar AI dan teknologi.', sort_order: 1 },
  { slug: 'vibe-coding', name: 'Vibe Coding', description: 'Panduan praktis membangun aplikasi dengan AI coding agent.', sort_order: 2 },
  { slug: 'arsitektur-software', name: 'Arsitektur Software', description: 'Pembahasan Monolith, Microservice, dan Monorepo.', sort_order: 3 },
  { slug: 'video-ai', name: 'Video & Kreatif AI', description: 'Tutorial membuat dan mengedit video dengan AI.', sort_order: 4 },
];

const widths = [320, 375, 414, 768];

for (const width of widths) {
  test(`homepage remains within ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.goto('/id');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('AI yang paham cara kerja Sumatera');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await expect(page.locator('video source')).toHaveAttribute('src', '/video_robot_utarasu.mp4');
    await expect(page.locator('video')).toHaveAttribute('fetchpriority', 'high');
  });
}

test('language switch preserves marketing context', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/id/solusi/agri-sense');
  await page.getByRole('link', { name: 'EN', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/solutions\/agri-sense$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('utaraSU Agri-Sense');
});

test('blog stays Indonesian and configured CMS requires authentication', async ({ page }) => {
  await page.route('**/rest/v1/categories*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockCategories) }));
  await page.route('**/rest/v1/posts*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]', headers: { 'Content-Range': '*/0' } }));
  await page.goto('/blog');
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await expect(page.getByText('Bahasa Indonesia', { exact: true })).toBeVisible();
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(0);
  await page.goto('/admin/posts');
  await expect(page.getByRole('heading', { name: 'Masuk ke CMS' })).toBeVisible();
});

test('blog paginates 10 posts per page and renders a cover on every post', async ({ page }) => {
  const samplePosts = Array.from({ length: 13 }, (_, index) => {
    const num = index + 1;
    return {
      id: `00000000-0000-4000-8000-${String(num).padStart(12, '0')}`,
      slug: `berita-${num}`,
      title: `Berita Pilot ${num}`,
      excerpt: `Ringkasan berita pilot nomor ${num} untuk pengujian pagination.`,
      status: 'published',
      category_slug: 'berita-ai',
      reading_time_minutes: 3,
      tags: ['pilot'],
      cover_image_path: num % 3 === 0 ? null : `covers/berita-${num}.webp`,
      cover_image_alt: num % 3 === 0 ? null : `Cover Berita Pilot ${num}`,
      social_image_path: null,
      social_image_alt: null,
      seo_title: null,
      seo_description: null,
      author_name: 'Tim utaraSU',
      author_id: '22222222-2222-4222-8222-222222222222',
      updated_by: '22222222-2222-4222-8222-222222222222',
      published_at: `2026-08-${String(20 - index).padStart(2, '0')}T00:00:00.000Z`,
      created_at: `2026-08-${String(20 - index).padStart(2, '0')}T00:00:00.000Z`,
      updated_at: `2026-08-${String(20 - index).padStart(2, '0')}T00:00:00.000Z`,
    };
  });

  await page.route('**/rest/v1/categories*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockCategories) }));
  await page.route('**/rest/v1/posts*', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(samplePosts),
  }));

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/blog');

  const cards = page.locator('.blog-index__item');
  await expect(cards).toHaveCount(10);
  await expect(page.locator('.blog-index__cover')).toHaveCount(10);
  await expect(page.getByText('Menampilkan 1–10 dari 13 berita · Halaman 1 dari 2')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Berita Pilot 1', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Berita Pilot 10', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Berita Pilot 11', exact: true })).toHaveCount(0);

  await page.getByRole('link', { name: 'Halaman berikutnya' }).click();
  await expect(page).toHaveURL(/\/blog\?page=2$/);
  await expect(cards).toHaveCount(3);
  await expect(page.locator('.blog-index__cover')).toHaveCount(3);
  await expect(page.getByText('Menampilkan 11–13 dari 13 berita · Halaman 2 dari 2')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Berita Pilot 11', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Berita Pilot 13', exact: true })).toBeVisible();
});

test('blog supports category tabs, search query, and tag pages', async ({ page }) => {
  const samplePosts = [
    {
      id: '00000000-0000-4000-8000-000000000001',
      slug: 'panduan-vibe-coding',
      title: 'Panduan Vibe Coding Modern',
      excerpt: 'Langkah praktis membangun aplikasi dengan AI coding agent.',
      status: 'published',
      category_slug: 'vibe-coding',
      reading_time_minutes: 5,
      tags: ['vibe-coding', 'ai'],
      cover_image_path: null,
      cover_image_alt: null,
      social_image_path: null,
      social_image_alt: null,
      seo_title: null,
      seo_description: null,
      author_name: 'Tim utaraSU',
      author_id: '22222222-2222-4222-8222-222222222222',
      updated_by: '22222222-2222-4222-8222-222222222222',
      published_at: '2026-08-20T00:00:00.000Z',
      created_at: '2026-08-20T00:00:00.000Z',
      updated_at: '2026-08-20T00:00:00.000Z',
    },
    {
      id: '00000000-0000-4000-8000-000000000002',
      slug: 'monolith-vs-microservice',
      title: 'Monolith vs Microservice di Startup',
      excerpt: 'Perbandingan arsitektur backend untuk tim kecil.',
      status: 'published',
      category_slug: 'arsitektur-software',
      reading_time_minutes: 6,
      tags: ['arsitektur'],
      cover_image_path: null,
      cover_image_alt: null,
      social_image_path: null,
      social_image_alt: null,
      seo_title: null,
      seo_description: null,
      author_name: 'Tim utaraSU',
      author_id: '22222222-2222-4222-8222-222222222222',
      updated_by: '22222222-2222-4222-8222-222222222222',
      published_at: '2026-08-19T00:00:00.000Z',
      created_at: '2026-08-19T00:00:00.000Z',
      updated_at: '2026-08-19T00:00:00.000Z',
    },
  ];

  await page.route('**/rest/v1/categories*', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(mockCategories),
  }));

  await page.route('**/rest/v1/posts*', (route) => {
    const url = new URL(route.request().url());
    let rows = [...samplePosts];
    const cat = url.searchParams.get('category_slug');
    if (cat?.startsWith('eq.')) rows = rows.filter((p) => p.category_slug === cat.slice(3));
    const tags = url.searchParams.get('tags');
    if (tags?.startsWith('cs.{') && tags.endsWith('}')) {
      const target = tags.slice(4, -1);
      rows = rows.filter((p) => p.tags.includes(target));
    }
    const or = url.searchParams.get('or');
    if (or) {
      const match = or.match(/ilike\.%([^%]+)%/i);
      if (match) {
        const needle = match[1].toLowerCase();
        rows = rows.filter((p) => p.title.toLowerCase().includes(needle) || p.excerpt.toLowerCase().includes(needle));
      }
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'Content-Range': rows.length ? `0-${rows.length - 1}/${rows.length}` : '*/0' },
      body: JSON.stringify(rows),
    });
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/blog');

  const categoryNav = page.getByRole('navigation', { name: 'Kategori blog' });
  await expect(categoryNav.getByRole('link', { name: 'Semua' })).toBeVisible();
  await expect(categoryNav.getByRole('link', { name: 'Vibe Coding' })).toBeVisible();
  await expect(categoryNav.getByRole('link', { name: 'Arsitektur Software' })).toBeVisible();
  await expect(categoryNav.getByRole('link', { name: 'Video & Kreatif AI' })).toBeVisible();

  await categoryNav.getByRole('link', { name: 'Vibe Coding' }).click();
  await expect(page).toHaveURL(/\/blog\/kategori\/vibe-coding$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vibe Coding');
  await expect(page.locator('.blog-index__item')).toHaveCount(1);
  await expect.poll(async () => (await page.locator('script[data-utarasu-jsonld]').allTextContents()).some((value) => value.includes('CollectionPage'))).toBe(true);

  await page.locator('#blog-search-input').fill('Monolith');
  await page.locator('.blog-search__submit').click();
  await expect(page).toHaveURL(/\/blog\/kategori\/vibe-coding\?q=Monolith$/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
  await expect(page.getByText('Hasil pencarian untuk “Monolith” (0 artikel)')).toBeVisible();

  await page.getByRole('link', { name: 'Reset filter' }).click();
  await expect(page).toHaveURL(/\/blog\/kategori\/vibe-coding$/);

  await page.goto('/blog/tag/vibe-coding');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tag: #vibe-coding');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
  await expect(page.locator('.blog-index__item')).toHaveCount(1);
});

test('desktop hero fits the standard laptop fold', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/id');
  const cta = page.getByRole('link', { name: /Mulai percakapan/ }).first();
  await expect(cta).toBeInViewport();
  const box = await cta.boundingBox();
  expect(box && box.y + box.height).toBeLessThanOrEqual(800);
});

test('core public routes render without browser errors', async ({ page }) => {
  const browserErrors: string[] = [];
  await page.route('**/rest/v1/categories*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockCategories) }));
  await page.route('**/rest/v1/posts*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]', headers: { 'Content-Range': '*/0' } }));
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });

  for (const path of ['/id', '/en', '/id/solusi', '/en/about', '/blog', '/blog/kategori/vibe-coding']) {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
  }

  expect(browserErrors).toEqual([]);
});

test('all admin CMS routes require authentication without errors', async ({ page }) => {
  const browserErrors: string[] = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });

  for (const path of ['/admin', '/admin/posts', '/admin/categories', '/admin/media', '/admin/team']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Masuk ke CMS' })).toBeVisible();
  }

  expect(browserErrors).toEqual([]);
});

test('modern Markdown renders table, highlighted code, and Mermaid flowchart', async ({ page, context }) => {
  const fence = String.fromCharCode(96).repeat(3);
  const content = [
    '## Ringkasan pilot',
    '',
    '| Produk | Sektor | Status |',
    '| --- | --- | --- |',
    '| Agri-Sense | Perkebunan | Pilot |',
    '',
    `${fence}typescript`,
    "const product: string = 'utaraSU';",
    fence,
    '',
    `${fence}mermaid`,
    'flowchart TD',
    '  A[Data masuk] --> B{Valid?}',
    '  B -->|Ya| C[Proses AI]',
    '  B -->|Tidak| D[Periksa kembali]',
    fence,
  ].join('\n');

  const articlePost = {
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'markdown-modern',
    title: 'Markdown modern',
    excerpt: 'Artikel pengujian tabel, code block, dan diagram Mermaid.',
    content_md: content,
    status: 'published',
    category_slug: 'arsitektur-software',
    reading_time_minutes: 2,
    tags: ['markdown'],
    cover_image_path: null,
    cover_image_alt: null,
    social_image_path: 'social/markdown-modern.png',
    social_image_alt: 'Alur pengolahan data utaraSU',
    seo_title: null,
    seo_description: null,
    author_name: 'Tim utaraSU',
    author_id: '22222222-2222-4222-8222-222222222222',
    updated_by: '22222222-2222-4222-8222-222222222222',
    published_at: '2026-08-04T00:00:00.000Z',
    created_at: '2026-08-04T00:00:00.000Z',
    updated_at: '2026-08-04T00:00:00.000Z',
  };

  await page.route('**/rest/v1/categories*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockCategories) }));
  await page.route('**/rest/v1/posts*', (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('id')?.startsWith('neq.')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(articlePost),
    });
  });

  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:5173' });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/blog/markdown-modern');
  await expect(page.getByRole('heading', { name: 'Markdown modern' })).toBeVisible();
  await expect(page).toHaveTitle('Markdown modern — utaraSU');
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /social\/markdown-modern\.png$/);
  await expect.poll(async () => (await page.locator('script[data-utarasu-jsonld]').allTextContents()).some((value) => value.includes('BlogPosting'))).toBe(true);
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
  await expect(page.getByText('Oleh Tim utaraSU')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Tabel artikel' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Produk' })).toBeVisible();
  await expect(page.getByText('TypeScript', { exact: true })).toBeVisible();
  await expect(page.locator('.hljs-keyword')).toContainText('const');
  await expect(page.locator('.mermaid-canvas.is-ready svg')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Diagram tidak dapat ditampilkan.')).toHaveCount(0);

  const copyButton = page.locator('.markdown-code-frame .code-copy-button');
  await copyButton.click();
  await expect(copyButton.getByText('Tersalin')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('article renders TOC, video embed, prompt callout, share actions, CTA, and related posts without overflow', async ({ page, context }) => {
  const fence = String.fromCharCode(96).repeat(3);
  const articleBody = [
    '## Persiapan Prompt',
    '',
    '> [!PROMPT]',
    '> Buatkan skrip video promosi produk UMKM Sumatera selama 30 detik.',
    '',
    '### Demo Video Workflow',
    '',
    `${fence}video`,
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'Alur pembuatan video AI',
    fence,
    '',
    '## Evaluasi Hasil',
    '',
    'Periksa transisi dan kualitas audio sebelum dipublikasikan.',
  ].join('\n');

  const mainPost = {
    id: '33333333-3333-4333-8333-333333333331',
    slug: 'tutorial-video-ai-umkm',
    title: 'Tutorial Video AI untuk UMKM',
    excerpt: 'Panduan membuat video promosi dengan AI secara terstruktur.',
    content_md: articleBody,
    status: 'published',
    category_slug: 'vibe-coding',
    reading_time_minutes: 4,
    tags: ['video-ai', 'umkm'],
    cover_image_path: null,
    cover_image_alt: null,
    social_image_path: null,
    social_image_alt: null,
    seo_title: null,
    seo_description: null,
    author_name: 'Tim utaraSU',
    author_id: '22222222-2222-4222-8222-222222222222',
    updated_by: '22222222-2222-4222-8222-222222222222',
    published_at: '2026-08-12T00:00:00.000Z',
    created_at: '2026-08-12T00:00:00.000Z',
    updated_at: '2026-08-12T00:00:00.000Z',
  };

  const relatedPost = {
    ...mainPost,
    id: '33333333-3333-4333-8333-333333333332',
    slug: 'artikel-terkait-vibe',
    title: 'Artikel Terkait Vibe Coding',
    excerpt: 'Catatan lanjutan untuk pengembang.',
  };

  await page.route('**/rest/v1/categories*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockCategories) }));
  await page.route('**/rest/v1/posts*', (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('id')?.startsWith('neq.')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([relatedPost]) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mainPost) });
  });

  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:5173' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/blog/tutorial-video-ai-umkm');

  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Vibe Coding');
  await expect(page.getByText('4 menit baca')).toBeVisible();
  await expect(page.locator('.article-toc--desktop')).toBeVisible();
  await expect(page.locator('.markdown-callout--prompt')).toBeVisible();
  await expect(page.locator('.markdown-video-ratio iframe')).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  await expect(page.locator('.article-share')).toBeVisible();
  await expect(page.locator('.article-cta').getByRole('link', { name: 'Diskusikan kebutuhan' })).toBeVisible();
  await expect(page.locator('.article-cta').getByRole('link', { name: 'Lihat solusi' })).toBeVisible();
  await expect(page.locator('.article-related')).toContainText('Artikel Terkait Vibe Coding');

  const promptCopyBtn = page.locator('.callout-copy-button');
  await promptCopyBtn.click();
  await expect(promptCopyBtn.getByText('Tersalin')).toBeVisible();

  for (const width of [1280, 768, 375, 320]) {
    await page.setViewportSize({ width, height: 812 });
    if (width <= 768) {
      await expect(page.locator('.article-toc--mobile')).toBeVisible();
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }
});

test('SVG cover validation enforces 16:9 and removes active content', async ({ page }) => {
  await page.goto('/admin/posts');
  await expect(page.getByRole('heading', { name: 'Masuk ke CMS' })).toBeVisible();
  const result = await page.evaluate(async () => {
    const modulePath = '/src/lib/media.ts';
    const { prepareCoverUpload, prepareSocialUpload } = await import(modulePath);
    const unsafeSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><script>alert(1)</script><image href="https://example.com/tracker.png"/><rect width="1600" height="900" fill="#0a4d68" style="filter:url(https://example.com/filter)"/></svg>';
    const prepared = await prepareCoverUpload(new File([unsafeSvg], 'cover.svg', { type: 'image/svg+xml' }));
    const cleaned = await prepared.file.text();
    let invalidRatioRejected = false;
    try {
      await prepareCoverUpload(new File(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"></svg>'], 'square.svg', { type: 'image/svg+xml' }));
    } catch {
      invalidRatioRejected = true;
    }
    const makePng = async (width: number, height: number) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Canvas export failed')), 'image/png'));
      return new File([blob], `social-${width}x${height}.png`, { type: 'image/png' });
    };
    const social = await prepareSocialUpload(await makePng(1200, 630));
    let invalidSocialSizeRejected = false;
    try {
      await prepareSocialUpload(await makePng(1200, 600));
    } catch {
      invalidSocialSizeRejected = true;
    }
    return {
      extension: prepared.extension,
      mime: prepared.file.type,
      scriptRemoved: !cleaned.includes('<script'),
      externalReferenceRemoved: !cleaned.includes('example.com'),
      inlineStyleRemoved: !cleaned.includes('style='),
      invalidRatioRejected,
      socialExtension: social.extension,
      invalidSocialSizeRejected,
    };
  });

  expect(result).toEqual({
    extension: 'svg',
    mime: 'image/svg+xml',
    scriptRemoved: true,
    externalReferenceRemoved: true,
    inlineStyleRemoved: true,
    invalidRatioRejected: true,
    socialExtension: 'png',
    invalidSocialSizeRejected: true,
  });
});

test('inline image upload and video embed helpers enforce safety rules', async ({ page }) => {
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Masuk ke CMS' })).toBeVisible();
  const result = await page.evaluate(async () => {
    const modulePath = '/src/lib/media.ts';
    const { prepareInlineImageUpload, parseVideoEmbed } = await import(modulePath);
    const makePng = async (width: number, height: number) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Canvas export failed')), 'image/png'));
      return new File([blob], `inline-${width}x${height}.png`, { type: 'image/png' });
    };

    const squarePng = await prepareInlineImageUpload(await makePng(400, 400));
    const squareSvg = await prepareInlineImageUpload(
      new File(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500"><script>alert(1)</script><rect width="500" height="500"/></svg>'], 'diagram.svg', { type: 'image/svg+xml' }),
    );
    const svgText = await squareSvg.file.text();

    let tinyRejected = false;
    try {
      await prepareInlineImageUpload(await makePng(50, 50));
    } catch {
      tinyRejected = true;
    }

    const yt = parseVideoEmbed('https://youtu.be/dQw4w9WgXcQ');
    const mp4 = parseVideoEmbed('https://cdn.utarasu.com/demo.mp4');
    const xss = parseVideoEmbed('javascript:alert(1)');
    const httpOnly = parseVideoEmbed('http://example.com/demo.mp4');
    const untrustedHost = parseVideoEmbed('https://evil.com/watch?v=dQw4w9WgXcQ');

    return {
      squareExt: squarePng.extension,
      svgClean: !svgText.includes('<script'),
      tinyRejected,
      ytEmbed: yt?.kind === 'youtube' ? yt.embedUrl : null,
      mp4Kind: mp4?.kind ?? null,
      xssNull: xss === null,
      httpNull: httpOnly === null,
      untrustedNull: untrustedHost === null,
    };
  });

  expect(result).toEqual({
    squareExt: 'png',
    svgClean: true,
    tinyRejected: true,
    ytEmbed: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    mp4Kind: 'direct',
    xssNull: true,
    httpNull: true,
    untrustedNull: true,
  });
});
