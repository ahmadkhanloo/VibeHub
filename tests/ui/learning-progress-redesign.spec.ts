import course from '../../content/learning/course.json';
const sources=course.levels.flatMap(level=>level.lessons);
const topics=sources.flatMap(l=>'includes' in l?l.includes:[]);
const lessons=sources.filter(l=>l.id!=="llm-zero"&&!topics.includes(l.id));
const required=lessons.length;
import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('learning path progress uses saved lesson completion and continues at the next lesson', async ({ page }) => {
  await mockNative(page);
  await page.addInitScript(() => localStorage.setItem('vibehub.progress.v1', JSON.stringify({ 'programming-basics': true })));
  await page.goto('/learning');
  const progress = page.getByRole('region', { name: 'Your progress' });
  await expect(progress).toContainText(`1 of ${required} lessons completed`);
  await expect(progress.getByRole('progressbar')).toHaveAttribute('value', '1');
  await expect(progress.getByRole('progressbar')).toHaveAttribute('max',String(required));
  await progress.getByRole('link', { name: /Continue learning/ }).click();
  await expect(page).toHaveURL(/\/learning\/vibe-intro/);
});

test('old partial marks survive merging and session progress is shared',async({page})=>{
  await mockNative(page,'ready','en');
  await page.goto('/learning');
  await page.evaluate(()=>localStorage.setItem('vibehub.progress.v1',JSON.stringify({
    'cli-basics':true,'clean-code':true,'python-project-layout':true,'cards-session-4':true
  })));
  await page.reload();
  await expect(page.getByRole('progressbar')).toHaveAttribute('value','2');
  await page.goto('/learning/git-first-commit');
  await expect(page.locator('[data-topic="cli-basics"] summary')).toContainText('Previously completed');
  await expect(page.getByTestId('lesson-done-toggle')).toHaveAttribute('aria-pressed','false');
  await page.getByTestId('lesson-done-toggle').click();
  await page.goto('/learning');
  await expect(page.getByRole('progressbar')).toHaveAttribute('value','3');
  await page.goto('/learning?track=cards');
  await expect(page.getByRole('progressbar')).toHaveAttribute('value','3');
});
