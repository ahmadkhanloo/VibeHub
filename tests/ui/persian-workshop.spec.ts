import {test,expect} from '@playwright/test';
import {mockNative} from './mock';

test('Persian workshop interleaves six sessions and computes counts offline',async({page})=>{
  await mockNative(page,'ready','fa');
  await page.goto('/learning');
  const rows=page.locator('.vh-learning-group ol [data-article]');
  await expect(rows).toHaveCount(23);
  const ids=await rows.evaluateAll(xs=>xs.map(el=>el.getAttribute('data-article')));
  expect([1,2,3,4,5,6].map(i=>ids.indexOf('cards-session-'+i)-i+1)).toEqual([4,6,8,10,13,17]);
  await page.goto('/learning/cards-session-1');
  await page.locator('textarea').first().fill('آزمون');
  await page.getByTestId('lesson-done-toggle').click();
  await page.reload();
  await expect(page.locator('textarea').first()).toHaveValue('آزمون');
  await expect(page.getByTestId('lesson-done-toggle')).toHaveAttribute('aria-pressed','true');
  await page.goto('/learning/cards-session-2');
  const task=page.frameLocator('article iframe');
  await task.locator('#go').click();
  await task.locator('.blue').click();
  await expect(task.locator('.green')).toBeDisabled();
  await task.locator('#reset').click();
  await expect(task.locator('#go')).toBeEnabled();
  await page.goto('/learning/cards-session-5');
  const lab=page.locator('.datalab');
  await expect(lab.locator('[data-count]').first()).toHaveAttribute('data-count','3/4');
  await lab.getByRole('button',{name:'نمونهٔ ۱۲۰ دور'}).click();
  expect(await lab.locator('[data-count]').evaluateAll(xs=>xs.slice(2).map(el=>el.getAttribute('data-count')))).toEqual(['30/57','48/76','34/56','19/37','18/29','17/47','13/19','12/18']);
});
