import { test, expect } from '@playwright/test';
import { mockNative } from './mock';
import { readFile } from 'node:fs/promises';

test('Persian lessons give feedback and keep prose separate from code', async ({ page }) => {
  test.setTimeout(180000);
  await mockNative(page, 'ready', 'fa');
  await page.setViewportSize({ width: 850, height: 800 });
  const index = JSON.parse(await readFile('content/learning/index.json', 'utf8'));
  for (const { id } of index.articles) {
    await page.goto('/learning/' + id);
    const article = page.locator('article');
    if (id === 'desktop-agent-basics') {
      await expect(article.locator('.vh-lesson-prompt')).toHaveCount(4);
    } else {
      const sample = article.locator('.vh-lesson-example');
      await expect(sample, id).toBeVisible();
      await sample.locator('fieldset button').first().click();
      await expect(sample.getByRole('status').last(), id).not.toBeEmpty();
      expect(await sample.evaluate((e) => e.scrollWidth - e.clientWidth), id).toBeLessThanOrEqual(2);
    }
    if (['first-project', 'desktop-agent-basics', 'debugging-with-agent'].includes(id)) {
      const prompt = article.locator('.vh-lesson-prompt').first();
      await expect(prompt).toHaveCSS('direction', 'rtl');
      await expect(prompt).toHaveCSS('font-family', /Vazirmatn/);
    }
    if (['first-project', 'programming-basics', 'playwright'].includes(id)) {
      await expect(article.locator('pre code').first()).toHaveCSS('direction', 'ltr');
    }
  }
});
