import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('other account apps are added explicitly and remain available', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/accounts');
  await expect(page.getByRole('tab', { name: 'Qoder' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Add app' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Qoder' }).click();
  await expect(page.getByRole('tab', { name: 'Qoder' })).toHaveAttribute('aria-selected', 'true');
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Qoder' })).toBeVisible();
});

test('helper installation commands and detection boundaries are visible', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/helpers');
  const tiles = page.locator('.vh-tool-tiles');
  await expect(tiles.locator('.vh-tool-tile').first()).toBeVisible();
  expect(await tiles.evaluate(element => getComputedStyle(element).display)).toBe('grid');
  await page.locator('.vh-tool-tile').filter({ hasText: 'RepoWise' }).locator('summary').click();
  await expect(page.getByText('uv tool install repowise')).toBeVisible();
  await page.locator('.vh-tool-tile').filter({ has: page.getByRole('link', { name: 'Playwright', exact: true }) }).locator('summary').click();
  await expect(page.getByText('npm i -D @playwright/test')).toBeVisible();
  await expect(page.getByText('The plugin itself is not checked; only the DSH environment is detected.')).toBeVisible();
});
