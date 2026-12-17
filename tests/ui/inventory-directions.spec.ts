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
    const firstBox = (await first.boundingBox())!;
    const secondBox = (await cards.nth(1).boundingBox())!;
    expect(firstBox.y).toBe(secondBox.y);
    const actions = (await first.locator('.vh-inventory-actions').boundingBox())!;
    const identity = (await first.locator('.vh-inventory-item').boundingBox())!;
    if (language === 'fa') expect(actions.x + actions.width).toBeLessThanOrEqual(identity.x + 2);
    else expect(identity.x + identity.width).toBeLessThanOrEqual(actions.x + 2);
    await page.mouse.move(firstBox.x + 5, firstBox.y + 5);
    await page.mouse.down();
    await page.waitForTimeout(500);
    await page.mouse.move(secondBox.x + 5, secondBox.y + 5, { steps: 8 });
    await page.mouse.up();
    const moved = page.getByTestId(id!);
    await expect.poll(async () => (await moved.boundingBox())!.x).toBe(secondBox.x);
    await moved.focus();
    await page.keyboard.press('Alt+ArrowDown');
    await expect.poll(async () => (await moved.boundingBox())!.y).toBeGreaterThan(firstBox.y);
    const savedOrder = await cards.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-testid')));
    await page.reload();
    await expect(cards).toHaveCount(4);
    await expect.poll(() => cards.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-testid')))).toEqual(savedOrder);
    await page.setViewportSize({ width: 600, height: 900 });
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

test('cards fit two columns at desktop width and can be reordered without dragging', async ({ page }) => {
  await mockNative(page);
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/');
  const cards = page.locator('#inventory-desktop article');
  await expect(cards).toHaveCount(2);
  const first = (await cards.nth(0).boundingBox())!;
  const second = (await cards.nth(1).boundingBox())!;
  expect(first.y).toBe(second.y);
  const id = await cards.first().getAttribute('data-testid');
  await cards.first().getByLabel(/^More actions for/).click();
  await cards.first().getByRole('button', { name: /^Move .* right$/ }).click();
  await expect(cards.nth(1)).toHaveAttribute('data-testid', id!);
  await expect(cards.nth(1)).toBeFocused();
  await page.reload();
  await expect(cards.nth(1)).toHaveAttribute('data-testid', id!);
});
