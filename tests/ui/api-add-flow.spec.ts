import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('add menu opens a provider form and saved credentials expose copy actions', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([
    { id: 'api-1', name: 'Example', providerId: 'nvidia', baseUrl: 'https://integrate.api.nvidia.com/v1', modelId: '', hasKey: true },
  ])));
  await mockNative(page, 'model-discovery');
  await page.goto('/connections/api');
  await expect(page.getByText(/To set up an OpenAI-compatible API in OpenCode/)).toBeVisible();
  await page.getByRole('button', { name: 'Add a custom API' }).click();
  await expect(page.getByRole('dialog').getByRole('combobox').first()).toHaveValue('custom');
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await expect(page.getByTestId('provider-list')).toHaveCount(0);
  await page.getByRole('button', { name: 'Add connection', exact: true }).click();
  await page.getByTestId('provider-nvidia-build').click();
  await expect(page.getByRole('dialog').locator('input[type="password"]')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  const card = page.getByTestId('connection-row-api-1');
  await expect(card.getByText('https://integrate.api.nvidia.com/v1').first()).toBeVisible();
  await expect(card.getByRole('button', { name: 'Copy API key' })).toBeVisible();
});

test('OpenCode custom API tab fetches, selects and applies a saved model', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([
    { id: 'api-custom', name: 'Custom gateway', providerId: 'custom', baseUrl: 'https://api.example.com/v1', modelId: '', hasKey: true },
  ])));
  await mockNative(page, 'model-discovery');
  await page.goto('/connections/api');
  await page.getByRole('link', { name: 'Set up API in OpenCode' }).click();
  await expect(page).toHaveURL(/\/app\/opencode\?tab=api/);
  await expect(page.getByRole('tab', { name: 'Custom API' })).toHaveAttribute('aria-selected', 'true');
  const connection = page.getByTestId('opencode-connection-api-custom');
  await expect(connection.getByRole('button', { name: 'Apply to OpenCode' })).toBeDisabled();
  await connection.getByRole('button', { name: 'Get models' }).click();
  await connection.getByRole('button', { name: 'Choose fixture-0' }).click();
  await expect(connection.getByText('fixture-0', { exact: true }).first()).toBeVisible();
  await connection.getByRole('button', { name: 'Apply to OpenCode' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Connection saved in OpenCode' })).toBeVisible();
  const calls = await page.evaluate(() => (window as any).__mock.calls);
  expect(calls.some((call: any) => call.cmd === 'provider_connection_models' && call.args.id === 'api-custom')).toBe(true);
  expect(calls.some((call: any) => call.cmd === 'provider_connection_save' && call.args.connection.modelId === 'fixture-0')).toBe(true);
  expect(calls.some((call: any) => call.cmd === 'provider_connection_install' && call.args.appId === 'opencode')).toBe(true);
});
