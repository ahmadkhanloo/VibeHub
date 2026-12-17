import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('terminal height can be adjusted with the keyboard and pointer', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Apps', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const handle = page.getByRole('separator', { name: 'Resize terminal height' });
  const body = page.locator('#terminal-drawer-body');
  await handle.focus();
  await expect(handle).toBeFocused();
  await page.keyboard.press('End');
  await expect(handle).toHaveAttribute('aria-valuenow', '387');
  await expect.poll(async () => (await body.boundingBox())!.height).toBe(387);
  const large = (await body.boundingBox())!.height;
  await page.keyboard.press('Home');
  await expect(handle).toHaveAttribute('aria-valuenow', '112');
  await expect.poll(async () => (await body.boundingBox())!.height).toBe(112);
  const small = (await body.boundingBox())!.height;
  expect(large).toBeGreaterThan(small);
  const box = (await handle.boundingBox())!;
  // The full top edge works, including points away from the visible grip.
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 8, y - 80, { steps: 4 });
  await expect.poll(async () => (await body.boundingBox())!.height).toBe(small + 80);
  await expect.poll(async () => (await handle.boundingBox())!.y).toBeCloseTo(box.y - 80);
  await page.mouse.move(box.x + 8, y - 30, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await body.boundingBox())!.height).toBe(small + 30);
  await page.mouse.move(box.x + 8, y - 90);
  await expect(handle).toHaveAttribute('aria-valuenow', String(small + 30));
});
