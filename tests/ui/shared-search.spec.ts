import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('global search groups exact app, lesson and navigation matches and returns focus', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  const trigger = page.getByRole('button', { name: 'Search everything…', exact: true });
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  expect((await trigger.boundingBox())!.width).toBeGreaterThanOrEqual(150);
  await expect(trigger.locator('.vh-search-trigger-label')).toHaveText('Search everything…');
  await trigger.focus();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('searchbox');
  await expect(search).toBeFocused();
  await search.fill('QODER');
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('a[href="/app/qoder"]')).toBeVisible();
  await expect(dialog.locator('a[href="/learning/qoder"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await search.fill('support');
  await dialog.locator('a[href="/settings?section=support"]').click();
  await expect(page).toHaveURL(/settings\?section=support$/);
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeFocused();
});

test('a shared search URL stays editable and reflects the current query', async ({ page }) => {
  await mockNative(page);
  await page.goto('/search?q=Qoder');
  const search = page.getByRole('searchbox');
  await expect(search).toHaveValue('Qoder');
  await search.fill('OpenCode');
  await expect(page).toHaveURL(/search\?q=OpenCode$/);
  await expect(page.getByRole('main').locator('a[href="/app/opencode"]')).toBeVisible();
  await expect(search).toBeFocused();
});

test('learning finds Persian text in a lesson outside the selected category', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  await page.goto('/learning?category=applications');
  await expect(page.locator('.vh-page-title-row button[aria-haspopup="dialog"]')).toHaveCount(0);
  await page.locator('.vh-search-trigger').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox').selectOption('reference');
  const search = dialog.getByRole('searchbox');
  await search.fill('كتابخانه استاندارد');
  const result = page.getByRole('dialog').locator('a[href="/learning/ponytail"]');
  await expect(result).toBeVisible();
  await expect(result).toContainText('کتابخانهٔ استاندارد');
  await search.clear();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/category=applications$/);
});

test('warm search responds within the budget and opens an app without surfacing offers', async ({ page }) => {
  await mockNative(page);
  await page.goto('/learning');
  await page.getByRole('button', { name: 'Search everything…', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: 'Search scope' }).selectOption('all');
  await dialog.getByRole('searchbox').fill('Playwright');
  await expect(dialog.locator('a[href="/learning/playwright"]')).toBeVisible();
  await expect(dialog.getByRole('status')).toHaveCount(0);
  const responseMs = await dialog.getByRole('searchbox').evaluate(input => new Promise<number>((resolve, reject) => {
    const start = performance.now();
    const target = 'a[href="/app/qoder"]';
    const observer = new MutationObserver(() => {
      if (document.querySelector(target)) {
        observer.disconnect();
        clearTimeout(timeout);
        resolve(performance.now() - start);
      }
    });
    const timeout = setTimeout(() => { observer.disconnect(); reject(new Error('App result did not render')); }, 2000);
    observer.observe(input.closest('dialog')!, { childList: true, subtree: true });
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Qoder');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }));
  expect(responseMs).toBeLessThan(150);
  await expect(dialog.locator('a[href^="/learning?view=offers"]')).toHaveCount(0);
  await dialog.locator('a[href="/app/qoder"]').click();
  await expect(page).toHaveURL(/\/app\/qoder$/);
});

test('terminal search opens the terminal and learning and guides have separate results', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Search everything…', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const search = dialog.getByRole('searchbox');
  await search.fill('Terminal');
  await dialog.getByRole('link', { name: 'Terminal', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Built-in PowerShell terminal' })).toBeVisible();
  await page.getByRole('button', { name: 'Search everything…', exact: true }).click();
  await dialog.getByRole('combobox', { name: 'Search scope' }).selectOption('learning');
  await search.fill('Playwright');
  await expect(dialog.locator('a[href="/learning/playwright"]')).toHaveCount(0);
  await dialog.getByRole('combobox', { name: 'Search scope' }).selectOption('reference');
  await expect(dialog.locator('a[href="/learning/playwright"]')).toBeVisible();
  await expect(dialog.locator('a[href^="/learning?view=offers"]')).toHaveCount(0);
});

test('offline course and update shortcuts are searchable',async({page})=>{
  await mockNative(page);
  await page.route('**/learning/course.json',route=>route.abort());
  await page.goto('/');
  await page.locator('.vh-search-trigger').click();
  const dialog=page.getByRole('dialog');
  await expect(dialog.locator('a[href*="section=updates"]')).toBeVisible();
  const input=dialog.getByRole('searchbox');
  await input.fill('Show filename extensions and make a practice copy');
  await expect(dialog.locator('a[href="/learning/workshop-tool-guide"]')).toBeVisible();
  await input.fill('cards-session-5');
  await expect(dialog.locator('a[href="/learning/cards-session-5"]')).toBeVisible();
  await input.fill('download latest stable');
  await dialog.locator('a[href*="section=updates"]').click();
  await expect(page.getByRole('button',{name:'Download latest stable Windows installer'})).toBeVisible();
});
