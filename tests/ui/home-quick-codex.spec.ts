import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('home opens Codex account management without an inline switcher', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/');
  await expect(page.getByLabel('Switch account', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Not installed', exact: true }).click();
  const manage = page.locator('article').filter({ has: page.getByRole('heading', { name: 'ChatGPT / Codex' }) }).getByRole('link', { name: /manage accounts/i });
  await expect(manage).toBeVisible();
  await manage.click();
  await expect(page).toHaveURL('/accounts');
  expect(await page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'codex_accounts' && call.args.action === 'switch'))).toHaveLength(0);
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

test('running state appears beside the app name without an installation column', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/');
  const tile = page.getByTestId('app-tile-zcode');
  await expect(page.locator('.vh-inventory-columns')).toHaveCount(0);
  const cards = page.locator('#inventory-desktop .vh-inventory-cards > article');
  await expect(cards).toHaveCount(2);
  expect((await cards.nth(0).boundingBox())!.y).toBe((await cards.nth(1).boundingBox())!.y);
  const identity = (await tile.locator('.vh-inventory-item').boundingBox())!;
  const actions = (await tile.locator('.vh-inventory-actions').boundingBox())!;
  expect(actions.y).toBeGreaterThanOrEqual(identity.y + identity.height);
  await tile.getByRole('button', { name: 'Run ZCode' }).click();
  await expect(tile.locator('h2 .vh-inventory-status')).toContainText('Running');
});

test('terminal tools share the app tiles and ChatGPT places account management beside launch', async ({ page }) => {
  await mockNative(page, 'ide-cli', 'en');
  await page.addInitScript(() => {
    const host = window as any;
    const invoke = host.__TAURI_INTERNALS__.invoke;
    host.__TAURI_INTERNALS__.invoke = async (command: string, args: any) => {
      const result = await invoke(command, args);
      if (command === 'detect_apps') {
        return [...result, { id: 'chatgpt', installed: true, path: 'C:/Fixtures/ChatGPT.exe', via: 'fixture' }];
      }
      return result;
    };
  });

  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto('/');
  const card = page.getByTestId('app-tile-chatgpt');
  const launch = card.getByRole('button', { name: 'Run ChatGPT / Codex', exact: true });
  const accounts = card.getByRole('link', { name: 'Manage accounts', exact: true });
  const expectAdjacent = async () => {
    await expect(launch).toBeVisible();
    await expect(accounts).toBeVisible();
    const [run, manage] = await Promise.all([launch.boundingBox(), accounts.boundingBox()]);
    expect(Math.abs(run!.y + run!.height / 2 - manage!.y - manage!.height / 2)).toBeLessThan(3);
    expect(run!.x + run!.width).toBeLessThanOrEqual(manage!.x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  };
  await expectAdjacent();
  const appCardDirection = await card.evaluate(element => getComputedStyle(element).flexDirection);
  await page.setViewportSize({ width: 390, height: 800 });
  await expectAdjacent();

  await page.getByRole('link', { name: 'Terminal tools', exact: true }).click();
  const codex = page.getByTestId('tool-codex-cli');
  const claude = page.getByTestId('app-tile-claude-code');
  await expect(codex).toBeVisible();
  await expect(claude).toBeVisible();
  expect(await codex.evaluate(element => getComputedStyle(element).flexDirection)).toBe(appCardDirection);
  expect(await claude.evaluate(element => getComputedStyle(element).flexDirection)).toBe(appCardDirection);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
