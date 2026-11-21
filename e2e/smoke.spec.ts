import { expect, test } from '@playwright/test';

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
  await page.route('**/rest/v1/posts*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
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
  await page.route('**/rest/v1/posts*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });

  for (const path of ['/id', '/en', '/id/solusi', '/en/about', '/blog']) {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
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

  await page.route('**/rest/v1/posts*', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'markdown-modern',
      title: 'Markdown modern',
      excerpt: 'Artikel pengujian tabel, code block, dan diagram Mermaid.',
      content_md: content,
      status: 'published',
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
    }),
  }));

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
