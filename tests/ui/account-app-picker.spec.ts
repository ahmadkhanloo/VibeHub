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
  await tiles.getByRole('link', { name: 'RepoWise', exact: true }).click();
  await expect(page.getByText('uv tool install repowise')).toBeVisible();
  await page.goto('/helpers');
  await tiles.getByRole('link', { name: 'Playwright', exact: true }).click();
  await expect(page.getByText('npm i -D @playwright/test', { exact: true })).toBeVisible();
});
