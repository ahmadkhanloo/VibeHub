import { expect, test } from '@playwright/test';
import { mockNative } from './mock';

test('helper card expands, copies the command and sends it to the terminal', async ({ page }) => {
  await mockNative(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => { (window as any).__copied = text; } } });
    window.addEventListener('vibehub:open-terminal', (event) => { (window as any).__terminalRequest = (event as CustomEvent).detail; });
  });
  await page.goto('/helpers?category=design');
  const card = page.locator('article').filter({ hasText: 'Emil Kowalski Skills' });
  await expect(card).toBeVisible();
  await card.locator('summary').click();
  const command = 'npx skills@latest add emilkowalski/skills -g';
  await expect(card.getByText(command, { exact: true })).toBeVisible();
  await card.getByRole('button', { name: 'Copy', exact: true }).first().click();
  await expect.poll(() => page.evaluate(() => (window as any).__copied)).toBe(command);
  await card.getByRole('button', { name: /Run.*terminal/i }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__terminalRequest?.command)).toBe(command);
});

test('ui-research helper exposes the documented single-skill command', async ({ page }) => {
  await mockNative(page);
  await page.goto('/helpers?category=design');
  const card = page.locator('article').filter({ hasText: 'UI Research' });
  await expect(card).toBeVisible();
  await card.locator('summary').click();
  await expect(card.getByText('npx skills@latest add emilkowalski/skills --skill ui-research', { exact: true })).toBeVisible();
});

test('learning code snippets copy the displayed text', async ({ page }) => {
  await mockNative(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => { (window as any).__copied = text; } } });
  });
  await page.goto('/learning/playwright');
  const block = page.locator('.vh-article-body pre').first();
  await expect(block).toBeVisible();
  const text = await block.innerText();
  await block.locator('..').getByRole('button', { name: 'Copy', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__copied)).toBe(text);
  const inlineCode = page.locator('.vh-article-body p code').first();
  const inlineText = await inlineCode.innerText();
  await inlineCode.locator('..').getByRole('button', { name: 'Copy', exact: true }).first().click();
  await expect.poll(() => page.evaluate(() => (window as any).__copied)).toBe(inlineText);
});

test('helper install starts a terminal session with the selected command', async ({ page }) => {
  await mockNative(page, 'ide-cli', 'en');
  await page.addInitScript(() => {
    const host = window as any;
    const original = host.__TAURI_INTERNALS__.invoke;
    host.isTauri = true;
    host.__TAURI_INTERNALS__.transformCallback = () => 1;
    host.__TAURI_INTERNALS__.metadata = { currentWindow: { label: 'main' }, currentWebview: { label: 'main' } };
    host.__TAURI_INTERNALS__.invoke = async (command: string, args: any) => {
      if (command === 'plugin:window|is_maximized') return false;
      if (command === 'plugin:event|listen' || command === 'plugin:event|unlisten') return 1;
      if (!command.startsWith('embedded_terminal_')) return original(command, args);
      host.__mock.calls.push({ cmd: command, args });
      return null;
    };
  });
  await page.goto('/helpers?category=design');
  const card = page.locator('article').filter({ hasText: 'Emil Kowalski Skills' });
  await card.getByRole('button', { name: 'Run in terminal' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'embedded_terminal_start').map((call: any) => call.args.commandText)))
    .toEqual(['npx skills@latest add emilkowalski/skills -g']);
});

test('helper status reports the host and partial Emil installation', async ({ page }) => {
  await mockNative(page);
  await page.addInitScript(() => {
    const host = window as any;
    const original = host.__TAURI_INTERNALS__.invoke;
    host.__TAURI_INTERNALS__.invoke = async (command: string, args: any) => {
      const result = await original(command, args);
      if (command === 'toolchain_status') return { ...result, personalSkills: { 'frontend-design': ['agents'] }, emilHosts: ['codex'] };
      return result;
    };
  });
  await page.goto('/helpers?category=design');
  await expect(page.locator('article').filter({ hasText: 'Emil Kowalski Skills' })).toContainText('Some skills detected (emil-design-eng in codex)');
  await expect(page.locator('article').filter({ hasText: 'frontend-design' })).toContainText('Skill folder found in agents');
});
