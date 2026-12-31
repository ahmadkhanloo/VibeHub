import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('other account apps are added explicitly and remain available', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/accounts');
  await expect(page.getByRole('tab', { name: 'Qoder' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Choose another app' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Qoder' }).click();
  await expect(page.getByRole('tab', { name: 'Qoder' })).toHaveAttribute('aria-selected', 'true');
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Qoder' })).toBeVisible();
});

test('helper installation commands and detection boundaries are visible', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/helpers');
  const tiles = page.locator('.vh-tool-tiles').first();
  await expect(tiles.locator('.vh-tool-tile').first()).toBeVisible();
  expect(await tiles.evaluate(element => getComputedStyle(element).display)).toBe('grid');
  await page.getByRole('button', { name: 'Project understanding' }).click();
  await tiles.locator('article').filter({ has: page.getByRole('heading', { name: /^RepoWise/ }) }).locator('summary').click();
  await expect(page.getByText('python -m pip install repowise', { exact: true })).toBeVisible();
  await page.goto('/helpers');
  await tiles.locator('article').filter({ has: page.getByRole('heading', { name: /^Playwright/ }) }).locator('summary').click();
  await expect(page.getByText('npm init playwright@latest', { exact: true })).toBeVisible();
});
