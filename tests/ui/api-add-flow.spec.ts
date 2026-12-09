import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('add menu opens a provider form and saved credentials expose copy actions', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([
    { id: 'api-1', name: 'Example', providerId: 'nvidia', baseUrl: 'https://integrate.api.nvidia.com/v1', modelId: '', hasKey: true },
  ])));
  await mockNative(page, 'model-discovery');
  await page.goto('/connections/api');
  await expect(page.getByTestId('provider-list')).toHaveCount(0);
  await page.getByRole('button', { name: 'Add connection', exact: true }).click();
  await page.getByTestId('provider-nvidia-build').click();
  await expect(page.getByRole('dialog').locator('input[type="password"]')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  const card = page.getByTestId('connection-row-api-1');
  await expect(card.getByText('https://integrate.api.nvidia.com/v1').first()).toBeVisible();
  await expect(card.getByRole('button', { name: 'Copy API key' })).toBeVisible();
});
