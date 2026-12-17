import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('onboarding distinguishes failed app detection from an empty scan', async ({ page }) => {
  await mockNative(page);
  await page.addInitScript(() => {
    const host = window as any;
    const invoke = host.__TAURI_INTERNALS__.invoke;
    host.__TAURI_INTERNALS__.invoke = (command: string, args: unknown) =>
      command === 'detect_apps' ? Promise.reject(new Error('Detection failed')) : invoke(command, args);
  });
  await page.goto('/onboarding');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Check this computer' }).click();
  await expect(page.getByRole('alert')).toContainText('The computer check could not finish.');
  await expect(page.getByText('No supported tools were found.')).toHaveCount(0);
  await expect(page.getByText('0 tools found')).toHaveCount(0);
});
