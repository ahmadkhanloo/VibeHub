import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('Terminal and helper tools have separate sidebar destinations and contextual commands', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Command-line tools' })).toHaveCount(0);
  const sidebar = page.getByRole('navigation', { name: 'Main navigation' });
  const tools = sidebar.getByRole('link', { name: 'Terminal tools', exact: true });
  await tools.click();
  await expect(page).toHaveURL('/tools');
  await expect(tools).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('region', { name: 'Command-line tools' }).getByRole('heading', { name: 'Codex CLI' })).toBeVisible();

  const filter = page.getByRole('combobox', { name: 'Installation status' });
  await filter.selectOption('available');
  await expect(page).toHaveURL('/tools?view=available');
  await expect(page.getByRole('region', { name: 'Helper tools' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Installation guide' }).first()).toBeVisible();
  await expect(page.getByText('npm install -g --ignore-scripts @earendil-works/pi-coding-agent', { exact: true })).toBeVisible();

  const helpersLink = sidebar.getByRole('link', { name: 'Helper tools', exact: true });
  await helpersLink.click();
  await expect(page).toHaveURL('/helpers');
  await expect(helpersLink).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('combobox', { name: 'Installation status' })).toHaveCount(0);
  const helpers = page.getByRole('region', { name: 'Helper tools' });
  for (const name of ['Playwright', 'Spec Kit', 'Superpowers']) {
    await expect(helpers.getByRole('link', { name: new RegExp(name, 'i') }).first()).toBeVisible();
  }
  for (const name of ['frontend.design', 'GitHub']) {
    await expect(helpers.getByRole('heading', { name: new RegExp(name, 'i') }).first()).toBeVisible();
  }
  await expect(helpers.getByText('npm i -D @playwright/test', { exact: true })).toBeVisible();
  await expect(helpers.getByRole('button', { name: 'Run in terminal', exact: true }).first()).toBeVisible();
  await tools.click();
  await page.getByRole('button', { name: 'Essential commands' }).click();
  const drawer = page.getByRole('region', { name: 'Built-in PowerShell terminal' });
  await expect(drawer.getByRole('region', { name: 'Essential commands' })).toContainText('git status');
  await expect(drawer.getByRole('button', { name: 'Copy git status' })).toBeVisible();
  expect(await page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'embedded_terminal_start'))).toHaveLength(0);
});

test('older links open the matching tool destination', async ({ page }) => {
  await mockNative(page);
  await page.goto('/?tab=terminal&category=cli');
  await expect(page).toHaveURL('/tools?category=cli');
  await expect(page.getByRole('heading', { name: 'Terminal tools', level: 1 })).toBeVisible();
  for (const path of ['/tools?category=helpers', '/?category=skills', '/?tab=terminal&category=plugins']) {
    await page.goto(path);
    await expect(page).toHaveURL('/helpers');
    await expect(page.getByRole('heading', { name: 'Helper tools', level: 1 })).toBeVisible();
  }
});
