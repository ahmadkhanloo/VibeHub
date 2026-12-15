import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('add menu opens a provider form and saved credentials expose copy actions', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([
    { id: 'api-1', name: 'Example', providerId: 'nvidia', baseUrl: 'https://integrate.api.nvidia.com/v1', modelId: '', hasKey: true },
  ])));
  await mockNative(page, 'model-discovery');
  await page.goto('/connections/api');
  const add = page.getByRole('button', { name: 'Add connection', exact: true });
  const saved = page.getByTestId('saved-connections');
  await expect(saved).toBeVisible();
  await add.click();
  await expect(saved).toBeHidden();
  await page.getByRole('button', { name: 'Add a custom API' }).click();
  await expect(saved).toBeHidden();
  await expect(page.getByRole('dialog').getByRole('combobox').first()).toHaveValue('custom');
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await expect(page.getByTestId('provider-list')).toHaveCount(0);
  await expect(saved).toBeVisible();
  await page.getByRole('button', { name: 'Add connection', exact: true }).click();
  await page.getByTestId('provider-nvidia-build').click();
  const providerEditor = page.getByRole('dialog');
  await expect(providerEditor.locator('input[type="password"]')).toBeVisible();
  await expect(providerEditor.getByRole('button', { name: 'Get models' })).toBeVisible();
  expect(await providerEditor.evaluate(dialog => dialog.getBoundingClientRect().width)).toBeLessThanOrEqual(480);
  const fields = providerEditor.locator('.api-notebook-fields');
  expect(await fields.evaluate(fieldset => {
    const [provider, name] = [...fieldset.querySelectorAll('label')].map(label => label.getBoundingClientRect());
    return name.top >= provider.bottom && name.left === provider.left && name.width === provider.width;
  })).toBe(true);
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await page.getByTestId('connection-row-api-1').getByRole('button').click();
  const card = page.getByTestId('connection-api-1');
  await expect(card.getByText('https://integrate.api.nvidia.com/v1').first()).toBeVisible();
  await expect(card.getByRole('button', { name: 'Copy base URL' })).toBeVisible();
  await card.getByRole('button', { name: 'Copy API key' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.some((call: any) => call.cmd === 'provider_connection_copy_key' && call.args.id === 'api-1'))).toBe(true);
});

test('notebook manages OpenCode models separately from Codex', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([
    { id: 'api-custom', name: 'Gateway', providerId: 'custom', baseUrl: 'https://api.example.com/v1', modelId: 'fixture-0', hasKey: true },
  ])));
  await mockNative(page, 'model-discovery');
  await page.goto('/connections/api');
  await page.getByTestId('connection-row-api-custom').getByRole('button').click();
  const saved = page.getByTestId('connection-api-custom');
  await expect(saved.getByRole('button', { name: 'Get models' })).toBeVisible();
  await saved.getByText('Models and apps', { exact: true }).click();
  await saved.getByRole('button', { name: 'Manage OpenCode' }).click();
  const dialog = page.getByRole('dialog', { name: 'Manage OpenCode' });
  await dialog.getByRole('button', { name: 'Get models' }).click();
  await dialog.getByRole('checkbox', { name: 'Select all' }).uncheck();
  await dialog.getByRole('checkbox', { name: 'fixture-0', exact: true }).check();
  await dialog.getByRole('checkbox', { name: 'fixture-1', exact: true }).check();
  await dialog.getByRole('button', { name: 'Apply to OpenCode' }).click();
  await expect(dialog.getByRole('button', { name: 'Remove fixture-0 from OpenCode' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Remove fixture-0 from OpenCode' }).click();
  await expect(dialog.getByRole('button', { name: 'Remove fixture-0 from OpenCode' })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Remove fixture-1 from OpenCode' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await saved.getByRole('button', { name: 'Manage Codex' }).click();
  const codex = page.getByRole('dialog', { name: 'Manage Codex' });
  await expect(codex.getByText('OpenCode', { exact: true })).toHaveCount(0);
  await codex.getByRole('button', { name: 'Get models' }).click();
  await codex.getByRole('checkbox', { name: 'Select all' }).uncheck();
  await codex.getByRole('checkbox', { name: 'fixture-0', exact: true }).check();
  await codex.getByRole('checkbox', { name: 'fixture-1', exact: true }).check();
  await codex.getByRole('button', { name: 'Add models to Codex' }).click();
  await expect(codex.getByRole('button', { name: 'Remove fixture-0 from Codex' })).toBeVisible();
  await codex.getByRole('button', { name: 'Remove fixture-0 from Codex' }).click();
  await expect(codex.getByRole('button', { name: 'Remove fixture-1 from Codex' })).toBeVisible();
  await codex.getByRole('button', { name: 'Activate' }).click();
  await expect(codex.getByRole('status')).toContainText('Model selected');
  await expect(codex.getByRole('button', { name: 'Uninstall', exact: true })).toBeVisible();
  await codex.getByRole('button', { name: 'Uninstall', exact: true }).click();
  await expect(codex.getByRole('button', { name: 'Uninstall', exact: true })).toHaveCount(0);
  await codex.getByRole('button', { name: 'Close' }).click();
  await expect(codex).toBeHidden();
  await page.getByRole('link', { name: 'Set up API in OpenCode' }).click();
  await expect(page).toHaveURL(/\/app\/opencode\?tab=api/);
  const row = page.getByTestId('opencode-connection-api-custom');
  await expect(row.getByRole('button', { name: 'Remove fixture-1 from OpenCode' })).toBeVisible();
  await row.getByRole('button', { name: 'Remove provider from OpenCode' }).click();
  await row.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(row.getByRole('button', { name: 'Remove fixture-1 from OpenCode' })).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'provider_connection_uninstall').map((call: any) => [call.args.appId, call.args.modelId ?? null]))).toEqual([
    ['opencode', 'fixture-0'], ['chatgpt', 'fixture-0'], ['chatgpt', null], ['opencode', null],
  ]);
});

test('notebook adds a selected model to Claude Code accounts without activating it', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([
    { id: 'api-custom', name: 'Gateway', providerId: 'custom', baseUrl: 'https://api.example.com/v1', modelId: '', hasKey: true },
  ])));
  await mockNative(page, 'model-discovery');
  await page.goto('/connections/api');
  await page.getByTestId('connection-row-api-custom').getByRole('button').click();
  const saved = page.getByTestId('connection-api-custom');
  await saved.getByText('Models and apps', { exact: true }).click();
  await saved.getByRole('button', { name: 'Manage Claude Code' }).click();
  const dialog = page.getByRole('dialog', { name: 'Manage Claude Code' });
  await expect(dialog.getByText(/Anthropic Messages-compatible/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Get models' }).click();
  await dialog.getByRole('checkbox', { name: 'fixture-1', exact: true }).check();
  await dialog.getByRole('checkbox', { name: 'fixture-2', exact: true }).check();
  await dialog.getByLabel('Authentication').selectOption('bearer');
  await dialog.getByRole('button', { name: 'Add to Claude Code accounts' }).click();
  await expect(dialog.getByRole('status').filter({ hasText: 'Added to Claude Code accounts' })).toBeVisible();
  const calls = await page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'claude_accounts'));
  expect(calls.filter((call: any) => call.args.action === 'importConnection').map((call: any) => call.args.payload.modelId)).toEqual(['fixture-1', 'fixture-2']);
  expect(calls.find((call: any) => call.args.action === 'importConnection').args.payload).toMatchObject({ connectionId: 'api-custom', authHeader: 'bearer' });
  expect(calls.some((call: any) => call.args.action === 'apply')).toBe(false);
  await expect(dialog.getByRole('link', { name: 'Claude Code accounts' })).toHaveAttribute('href', '/accounts?app=claude-code');
  await expect(dialog.getByText('fixture-2', { exact: true }).first()).toBeVisible();
  await dialog.getByRole('button', { name: 'Remove fixture-1 from Claude Code' }).click();
  await expect(dialog.getByRole('button', { name: 'Remove fixture-1 from Claude Code' })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Remove fixture-2 from Claude Code' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Activate' }).click();
  await expect(dialog.getByRole('button', { name: 'Activate' })).toBeDisabled();
});

test('OpenCode groups fetched models under the provider and applies all or a selection', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([
    { id: 'api-custom', name: 'Custom gateway', providerId: 'custom', baseUrl: 'https://api.example.com/v1', modelId: '', hasKey: true },
  ])));
  await mockNative(page, 'model-discovery');
  await page.goto('/connections/api');
  await page.getByRole('link', { name: 'Set up API in OpenCode' }).click();
  await expect(page).toHaveURL(/\/app\/opencode\?tab=api/);
  await expect(page.getByRole('tab', { name: 'Custom API' })).toHaveAttribute('aria-selected', 'true');
  const connection = page.getByTestId('opencode-connection-api-custom');
  await expect(connection.getByRole('heading', { name: 'Custom gateway' })).toBeVisible();
  await expect(connection.getByRole('button', { name: 'Apply to OpenCode' })).toHaveCount(0);
  await connection.getByRole('button', { name: 'Get models' }).click();
  await expect(connection.getByText('200 models')).toBeVisible();
  await expect(connection.getByRole('checkbox', { name: 'Select all' })).toBeChecked();
  await expect(connection.getByText('200 selected')).toBeVisible();
  await expect(connection.getByText(/key is stored as plain text/)).toBeVisible();
  await connection.getByRole('button', { name: 'Apply to OpenCode' }).click();
  await expect(connection.getByRole('status').filter({ hasText: '200 models added' })).toBeVisible();
  let calls = await page.evaluate(() => (window as any).__mock.calls);
  expect(calls.some((call: any) => call.cmd === 'provider_connection_models' && call.args.id === 'api-custom')).toBe(true);
  const allCall = calls.find((call: any) => call.cmd === 'provider_connection_install');
  expect(allCall.args.appId).toBe('opencode');
  expect(allCall.args.models).toHaveLength(200);
  expect(allCall.args.models).toContain('fixture-199');
  await connection.getByRole('checkbox', { name: 'Select all' }).uncheck();
  await connection.getByRole('checkbox', { name: 'fixture-0', exact: true }).check();
  await connection.getByRole('button', { name: 'Apply to OpenCode' }).click();
  calls = await page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'provider_connection_install'));
  expect(calls.at(-1).args.models).toEqual(['fixture-0']);
});

test('OpenCode provider editor validates and saves the compact form', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', '[]'));
  await mockNative(page, 'model-discovery');
  await page.goto('/app/opencode?tab=api');
  await page.getByRole('button', { name: 'Add provider' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add provider' });
  await expect(dialog.getByLabel('Provider name')).toBeFocused();
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog.getByRole('alert')).toHaveCount(3);
  await dialog.getByLabel('Provider name').fill('Acme AI');
  await dialog.getByLabel('Base URL').fill('https://api.example.com/v1');
  await dialog.getByLabel('API key').fill('fixture-secret');
  await expect(dialog.getByLabel('API key')).toHaveAttribute('type', 'password');
  await dialog.getByRole('button', { name: 'Get models' }).click();
  await dialog.getByRole('button', { name: 'Choose fixture-0' }).click();
  await expect(dialog.locator('input[id$="-model"]')).toHaveValue('fixture-0');
  await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'provider_connection_save').length)).toBe(0);
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Acme AI' })).toBeVisible();
});
