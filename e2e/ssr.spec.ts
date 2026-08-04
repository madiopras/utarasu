import { expect, test } from '@playwright/test';

test('public page sends indexable content and metadata without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const response = await page.goto('/id');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('AI yang paham cara kerja Sumatera');
  await expect(page).toHaveTitle('utaraSU — AI dan SaaS untuk Sumatera');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow, max-image-preview:large');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'utaraSU — AI dan SaaS untuk Sumatera');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'http://127.0.0.1:4174/id');
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', 'http://127.0.0.1:4174/en');
  await context.close();
});

test('server HTML hydrates and preserves dynamic metadata during navigation', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/id');
  await page.getByRole('link', { name: 'Tentang' }).click();
  await expect(page).toHaveURL('/id/tentang');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Teknologi yang tumbuh dari konteks lokal');
  await expect(page).toHaveTitle('Tentang — utaraSU');
  await expect.poll(async () => new URL(await page.locator('link[rel="canonical"]').getAttribute('href') || 'http://invalid').pathname).toBe('/id/tentang');
  expect(errors).toEqual([]);
});

test('unknown public route returns a real noindex 404', async ({ page }) => {
  const response = await page.goto('/halaman-yang-tidak-ada');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Halaman ini tidak ditemukan');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
});
