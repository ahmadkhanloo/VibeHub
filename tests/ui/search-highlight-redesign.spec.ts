import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('search highlights matching text without changing the result link', async ({ page }) => {
  await mockNative(page);
  await page.goto('/search?q=zcode');
  const result = page.locator('.vh-search-result').filter({ hasText: 'ZCode' }).first();
  await expect(result.locator('mark').first()).toHaveText(/zcode/i);
  await expect(result).toHaveAttribute('href', /zcode/);
});
