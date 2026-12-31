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
      if (command === 'toolchain_status') return { ...result, personalSkills: { 'no-slop-ui': ['agents'] }, emilHosts: ['codex'] };
      return result;
    };
  });
  await page.goto('/helpers?category=design');
  await expect(page.locator('article').filter({ hasText: 'Emil Kowalski Skills' })).toContainText('Some skills detected (emil-design-eng in codex)');
  await expect(page.locator('article').filter({ hasText: 'No Slop UI' })).toContainText('Skill folder found in agents');
});

test('design helpers distinguish review skills and preserve the legacy guide', async ({ page }) => {
  await mockNative(page);
  await page.addInitScript(() => {
    window.addEventListener('vibehub:open-terminal', (event) => { (window as any).__terminalRequest = (event as CustomEvent).detail; });
  });
  await page.goto('/helpers?category=design');
  for (const [name, command] of [
    ['Impeccable', 'npx impeccable install'],
    ['No Slop UI', 'npx skills@1.10.1 add https://github.com/LeoStehlik/no-slop-ui --skill no-slop-ui'],
  ]) {
    const card = page.locator('article').filter({ has: page.getByRole('heading', { name }) });
    await card.locator('summary').click();
    await expect(card.getByText(command, { exact: true })).toBeVisible();
    await card.getByRole('button', { name: /Run.*terminal/i }).click();
    await expect.poll(() => page.evaluate(() => (window as any).__terminalRequest)).toEqual({ command, projectTitle: name });
  }
  const affect = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Affect UI' }) });
  await affect.locator('summary').click();
  await expect(affect).toContainText('paid Pro');
  await expect(affect).toContainText('claude mcp add --transport http affectui https://www.affectui.com/api/mcp');
  await expect(page.locator('article').filter({ has: page.getByRole('heading', { name: 'frontend-design' }) })).toBeVisible();
  await page.goto('/helpers?category=design&tool=frontend-design');
  await expect(page.getByRole('heading', { name: 'frontend-design' })).toBeVisible();
});

for (const [language, summaries] of [
  ['fa', ['نقد و بهبود رابط موجود', 'داشبورد و فرم‌های کاری', 'جهت هنری', 'راهنمایی کوتاه', 'پالت، فونت', 'کامپوننت آمادهٔ React', 'پیش از ساخت']],
  ['en', ['improve an existing interface', 'operational dashboards and forms', 'art direction', 'concise guidance', 'palettes, fonts', 'ready-made React components', 'before building']],
  ['zh', ['改进现有界面', '操作型仪表板和表单', '艺术指导', '简明指南', '配色、字体', '现成的 React 组件', '构建前']],
] as const) {
  test(`design helper summaries are visible before expansion (${language})`, async ({ page }) => {
    await mockNative(page, 'ready', language);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/helpers?category=design');
    const names = ['Impeccable', 'No Slop UI', 'design-taste-frontend', 'frontend-design', 'UI/UX Pro Max', 'Affect UI', 'TasteLab'];
    for (const [index, name] of names.entries()) {
      const card = page.locator('article').filter({ has: page.getByRole('heading', { name }) });
      await expect(card.locator('details')).not.toHaveAttribute('open');
      await expect(card.locator('summary')).toContainText(summaries[index]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
