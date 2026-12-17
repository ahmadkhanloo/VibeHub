import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('provider catalog supports both details and the existing add flow', async ({ page }) => {
  await mockNative(page);
  await page.goto('/connections/api');
  const provider = page.getByTestId('provider-nvidia-build');
  await provider.click();
  await expect(page).toHaveURL(/provider=nvidia-build/);
  await expect(page.locator('.model-workspace-detail')).toBeVisible();
  await page.getByRole('button', { name: 'Add connection', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('combobox').first()).toHaveValue('nvidia');
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await page.locator('.model-workspace-detail').getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Add connection', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Choose a provider' })).toBeVisible();
  await provider.click();
  await expect(page.getByRole('dialog').locator('input[type="password"]')).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('combobox').first()).toHaveValue('nvidia');
});
