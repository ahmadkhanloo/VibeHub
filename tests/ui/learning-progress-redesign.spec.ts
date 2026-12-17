import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('learning path progress uses saved lesson completion and continues at the next lesson', async ({ page }) => {
  await mockNative(page);
  await page.addInitScript(() => localStorage.setItem('vibehub.progress.v1', JSON.stringify({ 'programming-basics': true })));
  await page.goto('/learning');
  const progress = page.getByRole('region', { name: 'Your progress' });
  await expect(progress).toContainText('1 of 13 lessons completed');
  await expect(progress.getByRole('progressbar')).toHaveAttribute('value', '1');
  await progress.getByRole('link', { name: /Continue learning/ }).click();
  await expect(page).toHaveURL(/\/learning\/first-project/);
});

test('learning search filters the real lesson catalogue and restores the path when cleared', async ({ page }) => {
  await mockNative(page);
  await page.goto('/learning');
  const search = page.getByRole('searchbox', { name: 'Search lessons' });
  await search.fill('programming-basics');
  await expect(page.locator('[data-article="programming-basics"]')).toBeVisible();
  await expect(page.locator('[data-article="first-project"]')).toHaveCount(0);
  await search.clear();
  await expect(page.getByRole('region', { name: 'Your progress' })).toBeVisible();
  await expect(page.locator('[data-article="first-project"]')).toBeVisible();
});
