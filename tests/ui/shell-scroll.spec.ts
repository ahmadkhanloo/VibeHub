import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

for (const language of ['fa', 'en']) {
  test(`long learning articles scroll within the workbench (${language})`, async ({ page }) => {
    await mockNative(page, 'ready', language);
    await page.setViewportSize({ width: 1536, height: 816 });
    await page.goto('/learning/git-agent-github');
    await expect(page.locator('article')).toBeVisible();
    const main = page.locator('.vh-main');
    await expect.poll(() => page.locator('.vh-article-reader').evaluate(article => {
      const { width } = article.getBoundingClientRect();
      return Math.abs(width - article.closest('.vh-content')!.getBoundingClientRect().width);
    })).toBeLessThanOrEqual(1);
    await expect.poll(() => main.evaluate(element => element.scrollHeight - element.clientHeight)).toBeGreaterThan(0);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
    await main.evaluate(element => element.scrollTo(0, element.scrollHeight));
    await expect.poll(() => main.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
    await expect.poll(() => page.evaluate(() => document.scrollingElement?.scrollTop)).toBe(0);
    await expect(page.locator('.vh-sidebar')).toBeInViewport();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => main.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  });
}
