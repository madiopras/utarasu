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
  await page.goto('/blog');
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await expect(page.getByText('Bahasa Indonesia', { exact: true })).toBeVisible();
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(0);
  await page.goto('/admin/posts');
  await expect(page.getByRole('heading', { name: 'Masuk ke CMS' })).toBeVisible();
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
