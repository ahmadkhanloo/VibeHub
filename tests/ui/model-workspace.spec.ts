import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

for (const lang of ['en', 'fa']) {
  test(`provider notes and draft tests stay separate from saved connections: ${lang}`, async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([
      {id:'nvidia-1',name:'First NVIDIA',providerId:'nvidia',baseUrl:'https://integrate.api.nvidia.com/v1',modelId:'model-one',hasKey:true},
      {id:'nvidia-2',name:'Second NVIDIA',providerId:'nvidia',baseUrl:'https://integrate.api.nvidia.com/v1',modelId:'model-two',hasKey:true},
    ])));
    await mockNative(page, 'model-discovery', lang);
    await page.goto('/models?provider=nvidia-build');
    await expect(page.getByTestId('connection-nvidia-1')).toBeVisible();
    const detail = page.locator('.model-workspace-detail');
    const summary = detail.locator('summary').filter({ hasText: /^(My note|یادداشت من)$/ });
    const note = detail.locator('details').filter({ has: page.locator('summary').filter({ hasText: /^(My note|یادداشت من)$/ }) });
    await summary.click();
    await note.getByRole('button', { name: /^(Edit|ویرایش)$/ }).click();
    await detail.locator('textarea').fill('NVIDIA note یادداشت');
    await detail.getByRole('button', { name: /^(Save|ذخیره)$/ }).click();
    await page.reload();
    await summary.click();
    await expect(detail).toContainText('NVIDIA note یادداشت');
    await expect(page.getByTestId('saved-connections')).toHaveCount(0);
    await note.getByRole('button', { name: /^(Edit|ویرایش)$/ }).click();
    await detail.locator('textarea').fill('Updated note');
    await detail.getByRole('button', { name: /^(Save|ذخیره)$/ }).click();
    await expect(detail).toContainText('Updated note');
    await page.getByRole('button', { name: /^(Add connection|افزودن اتصال)$/ }).first().click();
    await page.getByRole('button', { name: /^(Add a custom API|افزودن API دلخواه)$/ }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('input[id$="-url"]').fill('https://fixture.invalid/v1');
    await dialog.locator('input[id$="-model"]').fill('fixture-model');
    await dialog.getByRole('button', {name: /^(Test connection|تست اتصال)$/}).click();
    await dialog.getByRole('button', {name: /^(Confirm|تأیید)$/}).click();
    await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.filter((c: any) => c.cmd === 'provider_connection_preview_test').length)).toBe(1);
    expect(await page.evaluate(() => (window as any).__mock.calls.filter((c: any) => c.cmd === 'provider_connection_save').length)).toBe(0);
  });
}

test('provider choices open on demand at narrow widths', async ({ page }) => {
  await mockNative(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/connections/api');
  await expect(page.getByTestId('provider-list')).toHaveCount(0);
  await page.getByRole('button', { name: 'Add connection', exact: true }).click();
  await page.getByTestId('provider-nvidia-build').click();
  await expect(page.getByRole('dialog').locator('input[type="password"]')).toBeVisible();
});

test('provider links retain the detail view', async ({ page }) => {
  await mockNative(page);
  await page.goto('/connections/api?provider=nvidia-build');
  await expect(page.locator('.model-workspace-detail')).toContainText('NVIDIA API Catalog');
});

test('editing a saved keyed connection reuses the vault key for its model list', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([
    {id:'nvidia-1',name:'First NVIDIA',providerId:'nvidia',baseUrl:'https://integrate.api.nvidia.com/v1',modelId:'model-one',hasKey:true},
  ])));
  await mockNative(page, 'model-discovery');
  await page.goto('/connections/api?provider=nvidia-build');
  const detail = page.locator('.model-workspace-detail');
  // The card's Edit button opens the connection editor, independently of the note section.
  const card = page.getByTestId('connection-nvidia-1');
  await card.getByRole('button', { name: /^(Edit|ویرایش)$/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: /^(Get models|دریافت مدل‌ها)$/ })).toBeVisible();
  await dialog.getByRole('button', { name: /^(Get models|دریافت مدل‌ها)$/ }).click();
  await expect(dialog.getByText('fixture-0', { exact: true })).toBeVisible();
  const calls = await page.evaluate(() => (window as any).__mock.calls
    .filter((c: any) => ['provider_connection_models', 'provider_connection_preview_models'].includes(c.cmd))
    .map((c: any) => c.cmd));
  expect(calls).toEqual(['provider_connection_models']);
});

test('an empty notebook still suggests providers and does not add catalogue filters', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([])));
  await mockNative(page, 'model-discovery');
  await page.goto('/connections/api');
  await expect(page.getByTestId('saved-connections')).toContainText('No connections saved yet.');
  await page.getByRole('button', { name: 'Add connection', exact: true }).click();
  await expect(page.getByTestId('provider-cerebras')).toBeVisible();
  await expect(page.getByTestId('provider-ollama')).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveCount(0);
});

test('adding two connections to the same provider creates distinct records', async ({ page }) => {
  await mockNative(page);
  await page.goto('/connections/api?provider=groq');
  for (const name of ['Groq work', 'Groq personal']) {
    await page.getByRole('button', { name: 'Add connection', exact: true }).first().click();
    await page.getByTestId('provider-groq').click();
    const editor = page.getByRole('dialog');
    await editor.locator('input[id$="-name"]').fill(name);
    await editor.locator('input[id$="-key"]').fill('fixture-key');
    await editor.getByRole('button', { name: 'Save connection', exact: true }).click();
    await expect(editor).toHaveCount(0);
    await page.getByRole('button', { name: 'Back to connections' }).click();
  }
  const saved = page.getByTestId('saved-connections');
  await expect(saved.getByText('Groq work')).toBeVisible();
  await expect(saved.getByText('Groq personal')).toBeVisible();
});

for (const language of ['fa', 'en']) {
  test(`connection details replace the tiles at every width and return focus: ${language}`, async ({ page }) => {
    const name = 'Gateway درگاه ' + 'نام‌بلند'.repeat(16);
    await page.addInitScript(savedName => sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify([
      { id: 'long', providerId: 'nvidia', name: savedName, baseUrl: 'https://example.test/' + 'endpoint'.repeat(20), modelId: 'owner/' + 'model'.repeat(24), hasKey: true },
    ])), name);
    await mockNative(page, 'model-discovery', language);
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto('/connections/api');
    const list = page.getByTestId('saved-connections');
    const entry = list.getByRole('button');
    await entry.focus();
    await page.keyboard.press('Enter');
    const detail = page.getByTestId('connection-long');
    const heading = page.getByRole('heading', { name, exact: true });
    await expect(heading).toBeFocused();
    await expect(heading).toHaveAttribute('dir', 'rtl');
    const detailPage = page.getByRole('region', { name, exact: true });
    for (const width of [1280, 960, 390]) {
      await page.setViewportSize({ width, height: 860 });
      await expect(list).toHaveCount(0);
      await expect(detail).toBeVisible();
      await expect.poll(() => detailPage.evaluate(element => {
        const width = element.getBoundingClientRect().width;
        const available = element.parentElement!.getBoundingClientRect().width;
        return Math.abs(width - available) <= 1 && element.scrollWidth <= element.clientWidth;
      })).toBe(true);
    }
    await page.getByRole('button', { name: language === 'fa' ? 'بازگشت به اتصال‌ها' : 'Back to connections' }).click();
    await expect(entry).toBeFocused();
    await expect(detail).toHaveCount(0);
    await page.goto('/connections/api?provider=nvidia-build&connection=missing');
    await expect(list).toBeVisible();
    await expect(detail).toHaveCount(0);
  });
}
