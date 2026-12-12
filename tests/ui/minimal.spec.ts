import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockNative } from './mock';

test('normal and RTL actions are separate and do not depend on a saved launch mode', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Launch mode for ZCode', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Run ZCode', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.some((call: any) => call.cmd === 'launch_app' && call.args.req.appId === 'zcode' && call.args.req.rtl === false))).toBe(true);
  await expect(page.getByRole('button', { name: 'Run RTL ZCode', exact: true }).locator('.vh-rtl-mark')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vibehub.settings.v1')!).launchModeByApp.zcode)).toBe('normal');
});

test('workspace inventory renders while proxy settings are still loading', async ({ page }) => {
  await mockNative(page, 'pending-proxy');
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Run ZCode', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.some((call: any) => call.cmd === 'proxy_config'))).toBe(true);
});

test('catalog apps render local images or icon fallbacks with external requests blocked', async ({ page }) => {
  await mockNative(page);
  await page.route('https://**/*', route => route.abort());
  await page.goto('/?category=cli&view=available');
  const tiles = page.locator('.vh-catalog-tile');
  await expect(tiles.first()).toBeVisible();
  await expect(tiles.filter({ has: page.getByRole('heading', { name: 'Pi CLI', exact: true }) })).toHaveCount(1);
  await expect.poll(() => tiles.locator('img').evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
  expect(await tiles.locator('img').evaluateAll(images => images.every(image => (image as HTMLImageElement).src.startsWith('data:image/') || new URL((image as HTMLImageElement).src).origin === location.origin))).toBe(true);
  await expect(page.getByRole('button', { name: /Filters|Open-source/i })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Terminal tools' })).toHaveAttribute('aria-current', 'page');
});

test('legacy terminal settings link returns to Apps and reset cancellation preserves data', async ({ page }) => {
  await mockNative(page);
  await page.goto('/settings?panel=terminal');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: 'Apps', level: 1 })).toBeVisible();
  await page.goto('/settings?section=data');
  const reset = page.getByRole('button', { name: 'Reset interface preferences', exact: true });
  await reset.click();
  await page.keyboard.press('Escape');
  await expect(reset).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vibehub.settings.v1')!).onboardingDone)).toBe(true);
});

const routes = ['/', '/discover', '/app/zcode', '/app/zcode?tab=connections', '/app/chatgpt?tab=accounts', '/connections/api', '/connections/proxy', '/settings', '/settings?section=updates', '/app/qoder?tab=guide', '/tools', '/helpers', '/offers', '/learning', '/guides/extensions', '/settings?section=terminal', '/onboarding'];
for (const language of ['fa', 'en']) for (const mode of ['light', 'dark']) {
  test(`restored workbench has no overflow or accessibility violations (${language}, ${mode})`, async ({ page }) => {
    test.setTimeout(180000);
    await mockNative(page, 'antigravity', language);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('h1')).toBeVisible();
      await page.evaluate(mode => { document.documentElement.dataset.mode = mode; }, mode);
      for (const width of [320, 768, 960, 1280, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await expect.poll(() => page.evaluate(() => {
          const main = document.querySelector('main')!;
          return { page: document.documentElement.scrollWidth > innerWidth, main: main.scrollWidth > main.clientWidth + 1 };
        }), { message: `${route} at ${width}px` }).toEqual({ page: false, main: false }).catch(async error => {
          console.log('Overflow elements:', await page.evaluate(() => {
            const main = document.querySelector('main')!;
            const bounds = main.getBoundingClientRect();
            return [...main.querySelectorAll('*')].filter(el => {
              const rect = el.getBoundingClientRect();
              return rect.width > 0 && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1 || el.scrollWidth > el.clientWidth + 1);
            }).map(el => ({ tag: el.tagName, class: el.className, text: el.textContent?.slice(0, 100), width: el.clientWidth, scroll: el.scrollWidth }));
          }));
          throw error;
        });
        if (route === '/' || route === '/tools') {
          await expect(page.locator('.vh-inventory-row').first()).toBeVisible();
        }
      }
      const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(scan.violations.map(item => ({ id: item.id, targets: item.nodes.map(node => node.target) })), route).toEqual([]);
      await page.screenshot({ path: `output/minimal-redesign/verified/${language}-${mode}-${route.slice(1).replace(/[^a-z0-9-]/gi, '-') || 'home'}.png`, animations: 'disabled' });
    }
    expect(errors).toEqual([]);
  });
}

test('the terminal dock and model editor fit a narrow window', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/');
  const terminal = page.locator('.vh-terminal-topbar-button');
  await terminal.focus();
  await page.keyboard.press('Enter');
  const drawer = page.locator('.vh-terminal-drawer');
  await expect(drawer).toBeVisible();
  expect(await drawer.evaluate(dock => {
    const main = document.querySelector('main')!;
    return dock.scrollWidth <= dock.clientWidth + 1
      && main.getBoundingClientRect().bottom <= dock.getBoundingClientRect().top + 1;
  })).toBe(true);
  await page.goto('/models');
  await page.getByRole('button', { name: 'افزودن اتصال', exact: true }).click();
  await page.getByRole('button', { name: 'آزمایش آدرس دلخواه', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await page.getByRole('dialog').evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth + 1)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});


test('project launch uses the selected app and records only accepted folders', async ({ page }) => {
  await mockNative(page);
  await page.goto('/app/zcode');
  await page.evaluate(() => { (window as any).__mock.selectedFolder = 'C:\\Projects\\پروژه با فاصله'; });
  await page.locator('#app-projects > summary').click();
  await page.getByRole('button', { name: 'Choose project folder', exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('vibehub.settings.v1')!).recentProjects.length)).toBe(1);
  const calls = await page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'launch_app'));
  expect(calls[0].args.req).toMatchObject({ appId: 'zcode', cwd: 'C:\\Projects\\پروژه با فاصله' });
  await page.getByRole('button', { name: 'Go to app ZCode', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.some((call: any) => call.cmd === 'launch_app' && call.args.req.focus === true))).toBe(true);
});

test('failed project launch shows recovery and does not pollute recent projects', async ({ page }) => {
  await mockNative(page, 'launchFailed');
  await page.goto('/app/zcode');
  await page.evaluate(() => { (window as any).__mock.selectedFolder = 'C:\\Missing'; });
  await page.locator('#app-projects > summary').click();
  await page.getByRole('button', { name: 'Choose project folder', exact: true }).click();
  await expect(page.getByRole('alert').first()).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vibehub.settings.v1')!).recentProjects)).toEqual([]);
});

test('contextual API and proxy selections can be undone after reload', async ({ page }) => {
  await mockNative(page);
  await page.goto('/app/zcode?tab=connections');
  const api = page.getByRole('combobox', { name: 'API reference (manual setup)', exact: true });
  await api.selectOption('connection-local');
  await page.reload();
  await expect(api).toHaveValue('connection-local');
  await page.getByRole('button', { name: 'Undo last connection selection', exact: true }).click();
  await expect(api).toHaveValue('');
});
