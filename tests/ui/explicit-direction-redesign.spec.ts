import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('connection labels use explicit direction for English and mixed Persian text', async ({ page }) => {
  await mockNative(page);
  await page.goto('/connections/api');
  await page.getByRole('button', { name: 'Add a custom API' }).click();
  const name = page.getByRole('dialog').getByLabel('Display name');
  await name.fill('English connection');
  await expect(name).toHaveAttribute('dir', 'ltr');
  await name.fill('API اتصال آزمایشی');
  await expect(name).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('dialog').getByLabel('Base URL')).toHaveAttribute('dir', 'ltr');
});
