import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('workshop destination gallery opens the sample page, local tools and the memory game', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/workshop');
  const gallery = page.getByRole('region', { name: 'Destination gallery' });
  await expect(gallery).toContainText('A calculator page to practice addition');
  await expect(gallery).toContainText('A guide to local tools with a sample input and output');
  await expect(gallery).toContainText('A memory game to practice matching cards');
  await expect(gallery.getByRole('link', { name: 'Open sample page' })).toHaveAttribute('href', '/tutorials/project-calculator.html');
  await expect(gallery.getByRole('link', { name: 'Open local tool' })).toHaveAttribute('href', '/learning?view=reference');
  await gallery.getByRole('link', { name: 'Open memory game' }).click();
  await expect(page).toHaveURL(/\/workshop\?preview=memory$/);
  await expect(page.getByRole('region', { name: 'Interactive workshop examples' }).getByRole('combobox')).toHaveValue('memory');
  await expect(page.getByRole('region', { name: 'Interactive workshop examples' }).frameLocator('iframe').locator('body')).toBeVisible();
});

test('workshop preview accepts a direct preview link for a game', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  await page.goto('/workshop?preview=memory');
  const previews = page.getByRole('region', { name: 'نمونه‌های تعاملی کارگاه' });
  await expect(previews.getByRole('combobox')).toHaveValue('memory');
  await expect(previews).toContainText('بازی حافظه برای تمرین جفت‌کردن کارت‌ها');
});

test('expense preview labels the amount and explains where to test persistence', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  await page.goto('/workshop?preview=expenses');
  const previews = page.getByRole('region', { name: 'نمونه‌های تعاملی کارگاه' });
  await expect(previews).toContainText('ماندگاری بعد از بازخوانی را در نسخهٔ دانلودی امتحان کن');
  const example = previews.frameLocator('iframe');
  await example.getByLabel('مبلغ (تومان)').fill('120');
  await example.getByRole('button', { name: 'افزودن هزینه' }).click();
  await expect(example.getByLabel('جمع هزینه‌ها')).toHaveText('120');
});

test('instructor view states its fictional data, hides the answer and enlarges text', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/workshop');
  await page.getByRole('button', { name: 'Open instructor view' }).click();
  const instructor = page.getByRole('region', { name: 'Instructor view' });
  await expect(instructor).toContainText('fictional sample data only');
  await expect(instructor).toContainText('stores no student names or personal information');
  await instructor.getByLabel('Text size').selectOption('200');
  await expect(instructor).toHaveCSS('font-size', '32px');
  await expect(instructor.getByText('The task count is one remaining.', { exact: false })).toBeHidden();
  await instructor.getByText('Facilitator answer key').click();
  await expect(instructor.getByText('The task count is one remaining.', { exact: false })).toBeVisible();
});

test('text enlarged to 200 percent keeps content and main buttons inside the viewport', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.setViewportSize({ width: 1024, height: 768 });
  for (const target of ['/learning/first-project', '/workshop']) {
    await page.goto(target);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await expect(page.locator('main, .vh-main').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, target).toBeLessThanOrEqual(1);
    const buttons = page.locator('button:visible');
    const count = await buttons.count();
    expect(count, target).toBeGreaterThan(0);
    for (let index = 0; index < Math.min(count, 12); index++) {
      const box = await buttons.nth(index).boundingBox();
      if (!box) continue;
      expect(box.x, `${target} button ${index}`).toBeGreaterThanOrEqual(-1);
      expect(box.x + box.width, `${target} button ${index}`).toBeLessThanOrEqual(1024 + 1);
    }
  }
});
