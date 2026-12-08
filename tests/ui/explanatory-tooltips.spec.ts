import { test, expect } from '@playwright/test';
import { mockNative } from './mock';
import { readFileSync } from 'node:fs';
test.use({ hasTouch: true });

for (const language of ['fa', 'en']) {
  test(`decision-critical instructions are visible without opening help (${language})`, async ({ page }) => {
    const copy = (namespace: string) => JSON.parse(readFileSync(`apps/desktop/src/i18n/${language}/${namespace}.json`, 'utf8'));
    await mockNative(page, 'ready', language);
    await page.goto('/settings?section=data');
    const settings = copy('settingsUx');
    for (const key of ['cacheHint', 'resetHint', 'credentialsHint']) {
      await expect(page.locator('main p').filter({ hasText: settings[key] })).toBeVisible();
    }
    await page.screenshot({ path: `output/explanatory-tooltips/data-reviewed-${language}.png`, fullPage: true });
  });
  test(`account explanations remain accessible on demand (${language})`, async ({ page }) => {
    const copy = JSON.parse(readFileSync(`apps/desktop/src/i18n/${language}/ux.json`, 'utf8'));
    const accounts = JSON.parse(readFileSync(`apps/desktop/src/i18n/${language}/accounts.json`, 'utf8'));
    await mockNative(page, 'ready', language);
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto('/accounts');
    const help = page.locator('main .vh-info-button').first();
    await expect(help).toHaveAccessibleName(copy.help);
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await help.focus();
    await expect(page.getByRole('tooltip')).toHaveText(accounts.initialRead);
    await expect(help).toHaveAccessibleDescription(accounts.initialRead);
    const rect = await page.getByRole('tooltip').boundingBox();
    expect(rect!.x).toBeGreaterThanOrEqual(0);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(320);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await help.tap({ force: true });
    await expect(page.getByRole('tooltip')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.screenshot({ path: `output/explanatory-tooltips/terminal-${language}.png`, fullPage: true });
  });
}
