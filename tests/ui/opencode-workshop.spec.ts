import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('OpenCode exercises explain unrelated edits and route common failures', async ({ page }) => {
  await mockNative(page);
  await page.goto('/learning/desktop-agent-basics');
  await page.getByRole('button', { name: 'Build and verify', exact: true }).click();
  const review = page.getByRole('region', { name: 'Review changes exercise' });
  const edits = review.locator('fieldset');
  await edits.nth(0).getByRole('button', { name: 'Accept' }).click();
  await edits.nth(1).getByRole('button', { name: 'Reject' }).click();
  await edits.nth(2).getByRole('button', { name: 'Reject' }).click();
  await expect(review.getByText(/verify that adding a task/)).toBeVisible();
  await review.getByRole('button', { name: 'Reset' }).click();
  await expect(review.getByText(/verify that adding a task/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Independent challenge', exact: true }).click();
  const help = page.getByRole('region', { name: 'Troubleshooting guide' });
  await help.getByRole('combobox').selectOption('1');
  await expect(help.getByRole('status')).toContainText('provider quota');
  await help.getByRole('combobox').selectOption('3');
  await expect(help.getByRole('status')).toContainText('Console');
});

test('OpenCode is an inline beginner lesson with interactive examples', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  await page.goto('/learning');
  const lesson = page.locator('[data-article="desktop-agent-basics"]');
  await expect(lesson).toContainText('کارگاه عملی OpenCode');
  await expect(page.locator('a[href*="view=workshop"]')).toHaveCount(0);
  await lesson.getByRole('link').click();
  const article = page.locator('article');
  await expect(page.getByText('پرامپت‌ساز')).toHaveCount(0);
  await article.getByRole('button', { name: 'گام بعدی' }).click();
  await article.getByRole('button', { name: /نوشتن پیام/ }).click();
  await expect(article.getByText(/در کادر بالایی/)).toBeVisible();
  await article.getByRole('button', { name: 'گام بعدی' }).click();
  await article.getByRole('checkbox').first().check();
  await expect(article.getByText(/باقی‌مانده 1/)).toBeVisible();
  await article.getByRole('button', { name: 'یک خطا را پیدا کن', exact: true }).click();
  await article.getByText('اعمال اصلاح', { exact: true }).click();
  await expect(article.locator('output')).toHaveText('= 30');
  await article.getByTestId('lesson-done-toggle').click();
  await page.reload();
  await expect(article.getByTestId('lesson-done-toggle')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.vh-learning-step-nav a')).toHaveCount(2);
});

test('old workshop link redirects to the course reader', async ({ page }) => {
  await mockNative(page);
  await page.goto('/learning?view=workshop');
  await expect(page).toHaveURL(/learning\/desktop-agent-basics$/);
  await expect(page.getByRole('heading', { name: 'OpenCode workshop' })).toBeVisible();
});
