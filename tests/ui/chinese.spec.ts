import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('Simplified Chinese persists and opens translated guides while Persian stays RTL', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/settings');
  const language = page.locator('.vh-language-toggle');
  await language.getByRole('button', { name: '简体中文', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(language.getByRole('button', { name: '简体中文', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await language.getByRole('button', { name: 'فارسی', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await language.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
  await language.getByRole('button', { name: '简体中文', exact: true }).click();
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
