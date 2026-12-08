import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('home switches Codex only after restart confirmation when required', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.addInitScript(() => {
    const host = window as any;
    const invoke = host.__TAURI_INTERNALS__.invoke;
    let activeId = 'one';
    let pendingId: string | null = null;
    host.__TAURI_INTERNALS__.invoke = async (cmd: string, args: any) => {
      if (cmd !== 'codex_accounts') return invoke(cmd, args);
      host.__mock.calls.push({ cmd, args });
      if (args.action === 'switch') {
        if (args.payload.confirmRestart) { activeId = args.payload.id; pendingId = null; }
        else pendingId = args.payload.id;
      }
      return { cliReady: true, activeId, pendingId, notice: pendingId ? 'restartRequired' : null, settings: { enabled: false, threshold: 1 }, accounts: ['one', 'two', 'three', 'four', 'five', 'six'].map(id => ({ id, name: id, email: `${id}@example.invalid`, windows: [] })) };
    };
  });
  await page.goto('/');
  const account = page.getByLabel('Switch account', { exact: true });
  await expect(account).toHaveValue('one');
  await expect(account.locator('option')).toHaveCount(6);
  await expect(page.getByText('6 saved accounts', { exact: false })).toBeVisible();
  await expect(page.locator('.vh-quick-codex img[src*="codex"]')).toBeVisible();
  await account.selectOption('two');
  await expect(account).toHaveValue('one');
  await page.getByRole('button', { name: 'Switch and restart' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Finish ongoing work first');
  await dialog.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(account).toHaveValue('two');
  expect(await page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'codex_accounts' && call.args.action === 'switch').map((call: any) => call.args.payload.confirmRestart))).toEqual([false, true]);
});

test('Persian home keeps the sidebar on the right and fits a narrow window', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  await page.goto('/');
  const sidebar = page.locator('.vh-sidebar');
  const main = page.locator('main');
  await expect(page.getByTestId('app-tile-zcode')).toBeVisible();
  const sideBox = await sidebar.boundingBox();
  const mainBox = await main.boundingBox();
  expect(sideBox!.x).toBeGreaterThan(mainBox!.x);
  await page.screenshot({ path: 'output/ux-redesign/home-stage1-fa.png', fullPage: true });
  await page.setViewportSize({ width: 600, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.getByTestId('app-tile-zcode')).toBeVisible();
});
