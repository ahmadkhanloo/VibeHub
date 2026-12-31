import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { mockNative } from './mock';

test('the bundled slide prompt can be copied and kept as a personal draft', async ({ page, context }) => {
  await mockNative(page, 'ready', 'en', true, false);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.route('https://**/*', route => route.abort());
  const source = await readFile('content/prompts/html-teaching-slides.md', 'utf8');
  await page.goto('/prompts');

  await page.getByRole('button', { name: 'Copy prompt', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Prompt copied.');
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(source);
  await page.getByRole('button', { name: 'View prompt' }).click();
  await page.getByRole('button', { name: 'Save as a personal prompt' }).click();
  const editor = page.getByRole('dialog');
  await expect(editor.getByLabel('Prompt text', { exact: true })).toHaveValue(source);
  await editor.getByLabel('Title', { exact: true }).fill('My offline deck template');
  const modified = '  متن پرامپت\n\nKeep surrounding whitespace.  ';
  await editor.getByLabel('Prompt text', { exact: true }).fill(modified);
  await editor.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My offline deck template' })).toBeVisible();
  await page.reload();

  const personal = page.getByRole('region', { name: 'My prompts' });
  await personal.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(editor.getByLabel('Prompt text', { exact: true })).toHaveValue(modified);
  await editor.getByLabel('Title', { exact: true }).fill('Revised deck template');
  await editor.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(personal.getByRole('heading', { name: 'Revised deck template' })).toBeVisible();
  await personal.getByRole('button', { name: 'Delete', exact: true }).click();
  await editor.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(personal.getByRole('heading', { name: 'Revised deck template' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Create HTML teaching slides' })).toBeVisible();

  await page.getByRole('button', { name: 'New prompt', exact: true }).click();
  await editor.getByLabel('Title', { exact: true }).fill('New from scratch');
  await editor.getByLabel('Prompt text', { exact: true }).fill('A new prompt');
  await editor.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(personal.getByRole('heading', { name: 'New from scratch' })).toBeVisible();
});
