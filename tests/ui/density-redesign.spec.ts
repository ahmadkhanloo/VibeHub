import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('density preference changes app spacing and persists after reload', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  const tile = page.getByTestId('app-tile-zcode');
  const compact = (await tile.boundingBox())!.height;
  await page.goto('/settings');
  const density = page.getByRole('group', { name: 'Density' });
  await density.getByRole('button', { name: 'Comfortable' }).click();
  await expect(density.getByRole('button', { name: 'Comfortable' })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/');
  await expect.poll(async () => (await tile.boundingBox())!.height).toBeGreaterThan(compact);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-density', 'comfortable');
});
