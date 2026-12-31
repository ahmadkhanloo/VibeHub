import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('legacy offers links redirect to the app workspace', async ({ page }) => {
  await mockNative(page);
  for (const route of ['/offers', '/learning?view=offers&offer=qoder-qwen-flash', '/learning?view=news&offer=qoder-qwen-flash']) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Apps', level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Offers', exact: true })).toHaveCount(0);
  }
});

test('news is absent from navigation and old links return to apps', async ({ page }) => {
  await mockNative(page);
  await page.goto('/learning?view=news&news=minimax-code-3-1-22');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Apps', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'News', exact: true })).toHaveCount(0);
  await expect(page.locator('.vh-news-tabs')).toHaveCount(0);
});
