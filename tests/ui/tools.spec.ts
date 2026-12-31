import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('tool lists use two columns when space permits and one in a narrow window', async ({ page }) => {
  await mockNative(page);
  await page.setViewportSize({ width: 1600, height: 900 });
  for (const path of ['/tools?view=available', '/helpers?category=design']) {
    await page.goto(path);
    const cards = page.locator(path.startsWith('/tools') ? '#inventory-cli article' : '.vh-helper-list > article');
    await expect(cards.nth(1)).toBeVisible();
    const first = (await cards.nth(0).boundingBox())!;
    const second = (await cards.nth(1).boundingBox())!;
    expect(first.y).toBe(second.y);
    expect(first.x).not.toBe(second.x);
    await page.setViewportSize({ width: 600, height: 900 });
    await expect.poll(async () => {
      const narrowFirst = (await cards.nth(0).boundingBox())!;
      const narrowSecond = (await cards.nth(1).boundingBox())!;
      return narrowSecond.y > narrowFirst.y;
    }).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.setViewportSize({ width: 1600, height: 900 });
  }
});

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

  await page.getByRole('button', { name: 'Not installed', exact: true }).click();
  await expect(page).toHaveURL('/tools?view=available');
  await expect(page.getByRole('region', { name: 'Helper tools' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Installation guide' }).first()).toBeVisible();
  await expect(page.getByText('npm install -g --ignore-scripts @earendil-works/pi-coding-agent', { exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: /Pi CLI/ }).click();
  await page.getByRole('tab', { name: 'Guide' }).click();
  await expect(page.getByText('npm install -g --ignore-scripts @earendil-works/pi-coding-agent', { exact: true }).first()).toBeVisible();

  const helpersLink = sidebar.getByRole('link', { name: 'Helper tools', exact: true });
  await helpersLink.click();
  await expect(page).toHaveURL('/helpers');
  await expect(helpersLink).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('combobox', { name: 'Installation status' })).toHaveCount(0);
  const helpers = page.getByRole('region', { name: 'Helper tools' });
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(helpers.getByRole('heading', { name: 'Testing and browsers', exact: true })).toBeVisible();
  await expect(helpers.getByRole('heading', { name: 'Design and UI', exact: true })).toBeVisible();
  await expect(helpers.getByRole('heading', { name: /^Playwright/ })).toBeVisible();
  await expect(helpers.getByText('Recommended').first()).toBeVisible();
  await expect(helpers.getByText('npm init playwright@latest', { exact: true })).toBeHidden();
  await page.getByRole('button', { name: 'Design and UI', exact: true }).click();
  await expect(page).toHaveURL('/helpers?category=design');
  await expect(helpers.getByRole('heading', { name: /frontend.design/i }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Models and connections', exact: true }).click();
  const github = helpers.locator('article').filter({ has: page.getByRole('heading', { name: /^GitHub/ }) });
  await github.locator('summary').click();
  await expect(github.getByText(/In ChatGPT desktop, open Plugins/)).toBeVisible();
  await github.getByRole('link', { name: 'Setup instructions', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'GitHub', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to list' }).click();
  await page.getByRole('button', { name: 'Project understanding', exact: true }).click();
  for (const name of ['Spec Kit', 'Superpowers']) await expect(helpers.getByRole('heading', { name: new RegExp(`^${name}`, 'i') }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Testing and browsers', exact: true }).click();
  await helpers.locator('article').filter({ has: page.getByRole('heading', { name: /^Playwright/ }) }).locator('summary').click();
  await expect(page.getByText('npm init playwright@latest', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const drawer = page.getByRole('region', { name: 'Built-in PowerShell terminal' });
  await drawer.getByRole('button', { name: 'Terminal actions' }).click();
  await drawer.getByRole('button', { name: 'Essential commands' }).click();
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
