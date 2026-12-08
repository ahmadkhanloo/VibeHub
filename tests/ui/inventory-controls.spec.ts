import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('filters, reorders and opens the Windows uninstall flow', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  const rows = page.locator('#inventory-desktop article');
  await expect(page.getByRole('button', { name: 'Installed', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(rows).toHaveCount(2);
  const before = await rows.evaluateAll(nodes => nodes.map(node => node.id));
  await rows.nth(1).getByRole('button', { name: /^Move .* up$/ }).click();
  await expect.poll(() => rows.evaluateAll(nodes => nodes.map(node => node.id))).toEqual([...before].reverse());
  await page.reload();
  await expect.poll(() => rows.evaluateAll(nodes => nodes.map(node => node.id))).toEqual([...before].reverse());
  await rows.first().getByRole('button', { name: /^Uninstall / }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(/Find .* and uninstall it there/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Open Windows installed apps' }).click();
  await expect(dialog).not.toBeVisible();
  expect(await page.evaluate(() => (window as any).__mock.calls.filter((call: {cmd: string}) => call.cmd === 'open_installed_apps').length)).toBe(1);
  await page.getByRole('button', { name: 'Not installed', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Not installed', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#tool-zcode')).toHaveCount(0);
});
