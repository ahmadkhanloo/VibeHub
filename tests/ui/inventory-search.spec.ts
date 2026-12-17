import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('inventory search filters the current view and can be cleared', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  const search = page.getByRole('textbox', { name: 'Search apps and tools' });
  await search.fill('zcode');
  await expect(page.getByRole('link', { name: /ZCode/ }).first()).toBeVisible();
  await expect(page.locator('[data-app-id="minimax-code"]')).toHaveCount(0);
  await search.fill('not-a-real-application');
  await expect(page.getByRole('heading', { name: 'No results found' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(search).toHaveValue('');
  await expect(page.locator('[data-app-id="minimax-code"]')).toBeVisible();
  await page.getByRole('button', { name: 'Not installed', exact: true }).click();
  await search.fill('qoder');
  await expect(page.locator('[data-app-id="qoder"]')).toBeVisible();
  await expect(page.locator('[data-app-id="zcode"]')).toHaveCount(0);
});

test('saved connection URL remains readable in a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockNative(page);
  await page.goto('/connections/api');
  const row = page.getByTestId('connection-row-connection-local');
  const url = row.locator('code[dir="ltr"]').filter({ hasText: 'http://' });
  await expect(url).toBeVisible();
  expect((await url.boundingBox())!.width).toBeGreaterThan(100);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('saved connection shows its model and credential status without a credential value', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([
    { id: 'fixture-keyed', name: 'Work connection', providerId: 'nvidia', baseUrl: 'https://integrate.api.nvidia.com/v1', modelId: 'example-model', hasKey: true },
  ])));
  await mockNative(page, 'model-discovery');
  await page.goto('/connections/api');
  const row = page.getByTestId('connection-row-fixture-keyed');
  await expect(row).toContainText('example-model');
  await expect(row).toContainText('Key saved');
  await expect(row.locator('input')).toHaveCount(0);
});
