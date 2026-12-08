import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('Simplified Chinese persists and opens translated guides while Persian stays RTL', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/settings');
  await page.getByRole('button', { name: '简体中文', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await page.goto('/learning/playwright');
  const article = page.locator('article[lang="zh-CN"]');
  await expect(article).toContainText('浏览器');
  await expect(article).toContainText('npm i -D @playwright/test');
  await page.goto('/settings');
  await page.getByRole('button', { name: '波斯语', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});
