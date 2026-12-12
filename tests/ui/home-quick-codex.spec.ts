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
