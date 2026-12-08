import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

for (const language of ['en', 'fa'] as const) {
  test(`app positions follow visual directions and persist in ${language}`, async ({ page }) => {
    await mockNative(page, 'ready', language);
    await page.addInitScript(() => {
      const host = window as any;
      const invoke = host.__TAURI_INTERNALS__.invoke;
      host.__TAURI_INTERNALS__.invoke = async (command: string, args: unknown) => {
        if (command === 'detect_apps') return ['chatgpt', 'zcode', 'qoder', 'minimax-code'].map(id => ({ id, installed: true, path: `C:/Fixtures/${id}.exe`, via: 'fixture' }));
        return invoke(command, args);
      };
    });
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/');
    const cards = page.locator('#inventory-desktop .vh-inventory-cards > article');
    await expect(cards).toHaveCount(4);
    const first = cards.nth(0);
    const id = await first.getAttribute('data-testid');
    const name = (await first.locator('h2 bdi').first().textContent())!.trim();
    const firstBox = (await first.boundingBox())!;
    const secondBox = (await cards.nth(1).boundingBox())!;
    expect(firstBox.y).toBe(secondBox.y);
    const actions = (await first.locator('.vh-inventory-actions').boundingBox())!;
    const identity = (await first.locator('.vh-inventory-item').boundingBox())!;
    expect(actions.x + actions.width).toBeLessThanOrEqual(identity.x + 2);
    const leftOrRight = language === 'fa' ? `انتقال ${name} به چپ` : `Move ${name} right`;
    const reorderLabel = language === 'fa' ? `جابه‌جایی ${name}` : `Reorder ${name}`;
    await expect(first.getByRole('button', { name: leftOrRight })).toHaveCount(0);
    await first.getByLabel(reorderLabel).click();
    await first.getByRole('button', { name: leftOrRight }).click();
    const moved = page.getByTestId(id!);
    await expect.poll(async () => (await moved.boundingBox())!.x).toBe(secondBox.x);
    const down = language === 'fa' ? `انتقال ${name} به پایین` : `Move ${name} down`;
    await moved.getByLabel(reorderLabel).click();
    await expect(moved.getByRole('button', { name: down })).toBeEnabled();
    await moved.getByRole('button', { name: down }).click();
    await expect.poll(async () => (await moved.boundingBox())!.y).toBeGreaterThan(firstBox.y);
    const savedOrder = await cards.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-testid')));
    await page.reload();
    await expect(cards).toHaveCount(4);
    await expect.poll(() => cards.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-testid')))).toEqual(savedOrder);
    await page.setViewportSize({ width: 600, height: 900 });
    const current = page.getByTestId(id!);
    const moveLeft = language === 'fa' ? `انتقال ${name} به چپ` : `Move ${name} left`;
    const moveRight = language === 'fa' ? `انتقال ${name} به راست` : `Move ${name} right`;
    await current.getByLabel(reorderLabel).click();
    await expect(current.getByRole('button', { name: moveLeft })).toBeDisabled();
    await expect(current.getByRole('button', { name: moveRight })).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}


test('removal is separated from launch and opens confirmation only through the menu', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  const card = page.getByTestId('app-tile-zcode');
  const remove = card.getByRole('button', { name: 'Uninstall ZCode' });
  await expect(remove).toHaveCount(0);
  await expect(card.locator('.vh-inventory-actions').getByRole('button', { name: 'Uninstall ZCode' })).toHaveCount(0);
  await card.getByLabel('More actions for ZCode').click();
  await remove.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('ZCode');
});
