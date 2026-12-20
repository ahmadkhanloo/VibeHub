import {previewCoursePack} from './studio-course';
import course from '../../content/learning/course.json';
import {persianPath} from '../../apps/desktop/src/lib/learning-curriculum';
import { test, expect } from '@playwright/test';
import { mockNative } from './mock';
import { readFile } from 'node:fs/promises';

test('workshop exercises compare results without changing real files or accounts', async ({ page }) => {
  await mockNative(page);
  await page.goto('/learning/prompt-basics');
  await page.getByRole('button', { name: 'Specific request' }).click();
  await expect(page.getByRole('region', { name: 'Compare requests' }).getByRole('status')).toContainText('reload');

  await page.goto('/learning/safe-agent-use');
  const permissions = page.getByRole('region', { name: 'Permission exercise' });
  await permissions.getByRole('combobox').selectOption('2');
  await permissions.getByRole('button', { name: 'Allow', exact: true }).click();
  await expect(permissions.getByRole('status')).toContainText('Check again');
  await permissions.getByRole('button', { name: 'Reject', exact: true }).click();
  await expect(permissions.getByRole('status')).toContainText('Good decision');

  await page.goto('/learning/model-cost-context');
  const cost = page.getByRole('region', { name: 'Model cost exercise' });
  await expect(cost.locator('output')).toContainText('0.006');
  await cost.getByLabel('Input tokens').fill('2000');
  await expect(cost.locator('output')).toContainText('0.008');

  await page.goto('/learning/data-storage');
  const storage = page.getByRole('region', { name: 'Storage exercise' });
  await storage.getByRole('button', { name: 'Keep in memory' }).click();
  await storage.getByRole('button', { name: 'Save to sample storage' }).click();
  await storage.getByRole('button', { name: 'Simulate reload' }).click();
  await expect(storage.getByRole('status')).toContainText('Memory – · Sample storage ✓');
});

test('web styling and behavior can be toggled independently', async ({ page }) => {
  await mockNative(page);
  await page.goto('/learning/web-building-blocks');
  const exercise = page.getByRole('region', { name: 'Web layers exercise' });
  const add = exercise.getByRole('button', { name: 'Add' });
  const taskName = exercise.getByRole('textbox', { name: 'Task name' });
  const html = exercise.getByLabel('Button in HTML');
  await taskName.fill('Read the project brief');
  await html.uncheck();
  await expect(add).toHaveCount(0);
  await html.check();
  await exercise.getByLabel('CSS', { exact: true }).check();
  await add.click();
  await expect(exercise.locator('output')).toHaveText('Count 0');
  await exercise.getByLabel('JavaScript', { exact: true }).check();
  await exercise.getByLabel('CSS', { exact: true }).uncheck();
  await expect(taskName).toHaveValue('Read the project brief');
  await add.click();
  await expect(exercise.locator('output')).toHaveText('Count 1');
  await exercise.getByRole('button', { name: 'Reset example' }).click();
  await expect(exercise.locator('output')).toHaveText('Count 0');
});

test('Persian lessons give feedback and keep prose separate from code', async ({ page }) => {
  test.setTimeout(180000);
  await previewCoursePack(page);
  await mockNative(page, 'ready', 'fa');
  await page.setViewportSize({ width: 850, height: 800 });
  const index = JSON.parse(await readFile('content/learning/index.json', 'utf8'));
  for (const { id } of index.articles) {
    await page.goto('/learning/' + id);
    const merged=course.levels.flatMap(l=>l.lessons).some(l=>'includes' in l&&l.includes.includes(id));
    const article=merged?page.locator('[data-topic="'+id+'"]'):page.locator('article');
    if (id==='vibe-intro') {
      await expect(article.getByTestId('agent-steps')).toBeVisible();
      await expect(article.getByTestId('extra-chat')).toBeVisible();
    } else if (persianPath.includes(id)) {
      await expect(article.locator('.vh-cf'),id).toBeVisible();
      await expect(article.locator('.sketch button').first(),id).toBeVisible();
      await expect(article.getByText('منبع اصلی',{exact:true})).toHaveCount(0);
      await expect(article.getByRole('heading',{name:'پیش از رفتن به مرحلهٔ بعد'})).toBeVisible();
    } else if (id === 'workshop-tool-guide') {
      await expect(article.getByRole('heading', { level: 2 }).first()).toBeVisible();
    } else {
      const sample = article.getByRole('region', { name: 'تمرین کوتاه', exact: true });
      await expect(sample, id).toBeVisible();
      await sample.locator('fieldset button').first().click();
      await expect(sample.getByRole('status').last(), id).not.toBeEmpty();
      expect(await sample.evaluate((e) => e.scrollWidth - e.clientWidth), id).toBeLessThanOrEqual(2);
    }
    if (['first-project', 'debugging-with-agent'].includes(id)) {
      const prompt = article.locator('.vh-lesson-prompt').first();
      await expect(prompt).toHaveCSS('direction', 'rtl');
      await expect(prompt).toHaveCSS('font-family', /Vazirmatn/);
    }
    if (['first-project', 'programming-basics', 'playwright'].includes(id)) {
      await expect(article.locator('pre code').first()).toHaveCSS('direction', 'ltr');
    }
  }
});
