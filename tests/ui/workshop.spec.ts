import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('workshop previews let learners try projects before downloading', async ({ page }) => {
  await mockNative(page);
  await page.goto('/workshop');
  const preview = page.getByRole('region', { name: 'Interactive project previews' });
  await preview.getByRole('checkbox').check();
  await expect(preview.locator('output')).toContainText('0');
  const picker = preview.getByRole('combobox');
  await picker.selectOption('calculator');
  await expect(preview.locator('output')).toContainText('15');
  await picker.selectOption('invoice');
  await expect(preview.locator('output')).toContainText('36');
  await picker.selectOption('flashcards');
  await expect(preview.getByText('.html', { exact: true })).toHaveCount(0);
  await preview.getByRole('button', { name: 'Reveal answer' }).click();
  await expect(preview.getByText('.html', { exact: true })).toBeVisible();
  await expect(picker.locator('option')).toHaveCount(18);
  await picker.selectOption('spreadsheet');
  const frame = preview.frameLocator('iframe');
  await expect.poll(() => frame.locator('button').evaluate((button: HTMLButtonElement) => typeof button.onclick)).toBe('function');
  await frame.getByRole('button').click();
  await expect(frame.locator('output')).toHaveText('ردیف: 2 · جمع: 30');
  await expect(preview.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts');
});

test('offline workshop calculator adds amounts and explains division by zero', async ({ page }) => {
  await page.goto('/tutorials/project-calculator.html');
  await page.context().setOffline(true);
  await page.getByLabel('عدد اول').fill('12');
  await page.getByLabel('عدد دوم').fill('3');
  await page.getByRole('button', { name: 'محاسبه' }).click();
  await expect(page.locator('output')).toHaveText('15');
  await page.getByLabel('عملیات').selectOption('divide');
  await page.getByLabel('عدد دوم').fill('0');
  await page.getByRole('button', { name: 'محاسبه' }).click();
  await expect(page.locator('output')).toHaveText('تقسیم بر صفر ممکن نیست.');
});

test('workshop readiness records a manual model reply separately from lesson completion', async ({ page }) => {
  await mockNative(page);
  await page.goto('/workshop');
  const readiness = page.getByRole('region', { name: 'Before class' });
  const pack = readiness.getByRole('link', { name: 'Download offline starter pack' });
  await expect(pack).toHaveAttribute('href', '/tutorials/workshop-starter-pack.zip');
  const archive = await page.request.get('/tutorials/workshop-starter-pack.zip');
  expect(archive.ok()).toBe(true);
  expect((await archive.body()).subarray(0, 2).toString()).toBe('PK');
  await expect(readiness.getByRole('link', { name: 'OpenCode setup guide' })).toHaveAttribute('href', '/app/opencode?tab=guide');
  await expect(readiness.getByRole('link', { name: 'Download the starter page' })).toHaveAttribute('download', 'index.html');
  const reply = readiness.getByRole('checkbox', { name: 'I received a read-only reply from my model' });
  await reply.check();
  await page.reload();
  await expect(reply).toBeChecked();
  await expect(page.getByText('0 of 8 steps done')).toBeVisible();
  await expect(page.locator('[data-step="final-project"]').getByRole('link')).toHaveAttribute('href', '/learning/release-basics');
  await page.getByText('Suggested six-hour schedule', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'Peer review and handoff' })).toHaveAttribute('href', '/learning/release-basics');
});

test('the workshop path lists the beginner steps and marks progress on the device', async ({ page }) => {
  await mockNative(page);
  await page.goto('/workshop');
  await expect(page.getByRole('heading', { name: 'Two-day workshop path' })).toBeVisible();
  const steps = page.getByTestId('workshop-step');
  await expect(steps).toHaveCount(8);
  await expect(page.getByText('0 of 8 steps done')).toBeVisible();

  const first = steps.first();
  await first.getByTestId('workshop-step-toggle').click();
  await expect(first).toHaveClass(/border-success\/50/);
  await expect(page.getByText('1 of 8 steps done')).toBeVisible();

  await page.reload();
  await expect(page.getByText('1 of 8 steps done')).toBeVisible();
  await expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('vibehub.progress.v1') ?? '{}')).length)).toBe(1);

  await first.getByTestId('workshop-step-toggle').click();
  await expect(page.getByText('0 of 8 steps done')).toBeVisible();
});

test('workshop mode narrows the sidebar and survives reload', async ({ page }) => {
  await mockNative(page);
  await page.goto('/settings');
  const sidebar = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(sidebar.getByRole('link', { name: 'Proxy', exact: true })).toBeVisible();

  await page.getByRole('switch', { name: 'Workshop mode' }).click();
  await expect(sidebar.getByRole('link', { name: 'Two-day workshop path' })).toBeVisible();
  await expect(sidebar.getByRole('link', { name: 'Learning path', exact: true })).toBeVisible();
  await expect(sidebar.getByRole('link', { name: 'API notebook', exact: true })).toBeVisible();
  await expect(sidebar.getByRole('link', { name: 'Proxy', exact: true })).toHaveCount(0);
  await expect(sidebar.getByRole('link', { name: 'Diagnostics', exact: true })).toHaveCount(0);

  await page.reload();
  await expect(sidebar.getByRole('link', { name: 'Two-day workshop path' })).toBeVisible();
  await expect(sidebar.getByRole('link', { name: 'Diagnostics', exact: true })).toHaveCount(0);

  await page.getByRole('switch', { name: 'Workshop mode' }).click();
  await expect(sidebar.getByRole('link', { name: 'Proxy', exact: true })).toBeVisible();
});

test('lesson progress marks from the learning list persist in local storage', async ({ page }) => {
  await mockNative(page);
  await page.goto('/learning');
  const row = page.getByTestId('learning-row').first();
  await expect(row).toBeVisible();
  const articleId = await row.getAttribute('data-article');
  expect(articleId).toBeTruthy();

  await row.getByTestId('lesson-done-toggle').click();
  await expect(row.locator('.vh-learning-done')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('vibehub.progress.v1') ?? '{}'))).toEqual({ [articleId as string]: true });

  await page.goto(`/learning/${articleId}`);
  await expect(page.getByTestId('lesson-done-toggle')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Lesson done' })).toBeVisible();
});
