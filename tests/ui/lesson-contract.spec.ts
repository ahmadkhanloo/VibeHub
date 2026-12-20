import {previewCoursePack} from './studio-course';
import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('each path lesson states its goal, time, prerequisite, checklist and staged help', async ({ page }) => {
  await previewCoursePack(page);
  await mockNative(page, 'ready', 'fa');
  for (const id of ['prompt-basics', 'data-storage', 'project-brief', 'code-review']) {
    await page.goto('/learning/' + id);
    const brief = page.getByRole('region', { name: 'قرارداد درس' });
    await expect(brief.getByRole('heading', { name: 'هدف این درس' })).toBeVisible();
    await expect(brief.locator('dt')).toHaveCount(3);
    await expect(brief.locator('input[type="checkbox"]')).toHaveCount(3);
    const term = brief.locator('.vh-lesson-glossary button').first();
    await term.focus();
    await term.press('Enter');
    await expect(brief.locator('.vh-term-panel')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(brief.locator('.vh-term-panel')).toHaveCount(0);
    await brief.getByText('گیر کردم', { exact: true }).click();
    await expect(brief.getByText('یک قدم نزدیک‌تر', { exact: true })).toBeVisible();
    await expect(brief.getByText('نمونهٔ پاسخ', { exact: true })).toBeVisible();
    await brief.getByText('اختیاری و پیشرفته', { exact: true }).click();
    await expect(brief.getByRole('link', { name: 'یک پروژهٔ سخت‌تر از بستهٔ آفلاین' })).toBeVisible();
  }
});

test('exercise answers and checklists survive a reload while lesson completion stays separate', async ({ page }) => {
  await previewCoursePack(page);
  await mockNative(page, 'ready', 'fa');
  await page.goto('/learning/prompt-basics');
  const sample = page.getByRole('region', { name: 'تمرین کوتاه', exact: true });
  await sample.locator('fieldset button').nth(1).click();
  const brief = page.getByRole('region', { name: 'قرارداد درس' });
  await brief.locator('input[type="checkbox"]').first().check();
  await page.reload();
  await expect(page.getByRole('region', { name: 'تمرین کوتاه', exact: true }).getByRole('status')).toContainText('درست است');
  await expect(page.getByRole('region', { name: 'قرارداد درس' }).locator('input[type="checkbox"]').first()).toBeChecked();
  await page.getByTestId('lesson-done-toggle').first().click();
  await page.getByRole('region', { name: 'قرارداد درس' }).getByRole('button', { name: 'پاک کردن چک‌لیست' }).click();
  await expect(page.getByRole('region', { name: 'قرارداد درس' }).locator('input[type="checkbox"]').first()).not.toBeChecked();
  await expect(page.getByTestId('lesson-done-toggle').first()).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('region', { name: 'تمرین کوتاه', exact: true }).getByRole('button', { name: 'پاک کردن پاسخ تمرین' }).click();
  await expect(page.getByRole('region', { name: 'تمرین کوتاه', exact: true }).getByRole('status')).toBeEmpty();
  await expect(page.getByTestId('lesson-done-toggle').first()).toHaveAttribute('aria-pressed', 'true');
});
