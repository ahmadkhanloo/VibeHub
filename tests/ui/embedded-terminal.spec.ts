import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('terminal keeps Persian sessions and launches both CLIs in the selected project', async ({ page }) => {
  await mockNative(page, 'ide-cli', 'en');
  await page.addInitScript(() => {
    const host = window as any, original = host.__TAURI_INTERNALS__.invoke;
    host.isTauri = true;
    host.__TAURI_INTERNALS__.transformCallback = () => 1;
    host.__TAURI_INTERNALS__.metadata = { currentWindow: { label: 'main' }, currentWebview: { label: 'main' } };
    host.__TAURI_INTERNALS__.invoke = async (command: string, args: any) => {
      if (command === 'plugin:window|is_maximized') return false;
      if (command === 'plugin:event|listen' || command === 'plugin:event|unlisten') return 1;
      if (command === 'plugin:dialog|open') return 'C:/Projects/Persian CLI';
      if (!command.startsWith('embedded_terminal_')) return original(command, args);
      host.__mock.calls.push({ cmd: command, args });
      if (command === 'embedded_terminal_start') {
        args.output.onmessage(Array.from(new TextEncoder().encode('PS> سلام دنیا')));
      }
      return null;
    };
  });
  await page.goto('/app/pi?tab=guide');
  await page.getByRole('button', { name: 'Run in terminal' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'embedded_terminal_start').map((call: any) => call.args.commandText)))
    .toEqual(['npm install -g --ignore-scripts @earendil-works/pi-coding-agent']);
  await expect(page.getByLabel('Write Persian text')).toHaveCount(0);
  await expect(page.locator('.xterm-rows')).toContainText(/[\uFB50-\uFDFF\uFE70-\uFEFF]/u);
  const terminalLayout = () => page.locator('.vh-embedded-terminal-grid').evaluate(host => {
    const characters: number[] = [];
    const widths: number[] = [];
    let latinCellWidth = 0;
    for (const span of host.querySelectorAll('.xterm-rows span')) {
      const text = span.firstChild;
      if (!text) continue;
      for (const match of (text.textContent ?? '').matchAll(/P|[\uFB50-\uFDFF\uFE70-\uFEFF]/gu)) {
        const range = document.createRange();
        range.setStart(text, match.index!);
        range.setEnd(text, match.index! + 1);
        const { left, width } = range.getBoundingClientRect();
        if (match[0] === 'P') latinCellWidth = width;
        else {
          characters.push(left);
          widths.push(width);
        }
      }
    }
    const screen = host.querySelector('.xterm-screen')!.getBoundingClientRect();
    const bounds = host.getBoundingClientRect();
    return {
      shapedCharacters: characters.length,
      visualOrder: characters.every((left, index) => index === 0 || left > characters[index - 1]),
      matchesCellWidth: latinCellWidth > 0 && widths.every(width => Math.abs(width - latinCellWidth) < 0.75),
      fits: screen.right <= bounds.right && screen.bottom <= bounds.bottom,
    };
  });
  await expect.poll(terminalLayout).toMatchObject({ shapedCharacters: expect.any(Number), visualOrder: true, fits: true });
  expect((await terminalLayout()).shapedCharacters).toBeGreaterThan(1);
  if (process.platform === 'win32') await expect.poll(terminalLayout).toMatchObject({ matchesCellWidth: true });
  await page.setViewportSize({ width: 520, height: 860 });
  await expect.poll(terminalLayout).toMatchObject({ visualOrder: true, fits: true });
  await expect.poll(() => page.locator('#terminal-drawer-body').evaluate(body => body.scrollWidth - body.clientWidth)).toBe(0);
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.locator('.xterm-helper-textarea').focus();
  await page.keyboard.insertText('سلام');
  await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'embedded_terminal_write').map((call: any) => call.args.data).join(''))).toContain('سلام');

  const drawer = page.getByRole('region', { name: 'Built-in PowerShell terminal' });
  const resize = drawer.getByRole('separator', { name: 'Resize terminal height' });
  await resize.focus();
  await page.keyboard.press('Home');
  await expect(resize).toHaveAttribute('aria-valuenow', '112');
  await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'embedded_terminal_resize').length)).toBeGreaterThan(0);
  const originalTerminal = await drawer.locator('.xterm-helper-textarea').elementHandle();
  if (!originalTerminal) throw new Error('The active terminal input did not mount');
  await drawer.getByRole('button', { name: 'Collapse terminal' }).click();
  await expect(drawer).toBeHidden();
  const toggle = page.getByRole('button', { name: 'Terminal', exact: true });
  const reopenMs = await toggle.evaluate(button => new Promise<number>(resolve => {
    const started = performance.now();
    button.addEventListener('click', () => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now() - started)));
    }, { once: true });
    (button as HTMLButtonElement).click();
  }));
  console.log(`Existing terminal panel reopened by the next paint in ${Math.round(reopenMs)} ms (mocked IPC)`);
  await expect(drawer).toBeVisible();
  expect(await originalTerminal.evaluate(node => node === document.activeElement)).toBe(true);

  await drawer.getByRole('button', { name: 'Run Codex' }).click();
  await drawer.getByRole('checkbox', { name: 'Oh My Posh for new sessions' }).check();
  await drawer.getByRole('button', { name: 'Run Claude Code' }).click();
  const calls = () => page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd.startsWith('embedded_terminal_')).map((call: any) => ({
    cmd: call.cmd, sessionId: call.args.sessionId, commandText: call.args.commandText, cwd: call.args.cwd, themed: call.args.themed,
  })));
  await expect.poll(async () => (await calls()).filter(call => call.cmd === 'embedded_terminal_start')).toEqual([
    expect.objectContaining({ commandText: 'npm install -g --ignore-scripts @earendil-works/pi-coding-agent', themed: false }),
    expect.objectContaining({ commandText: 'codex', cwd: 'C:/Projects/Persian CLI', themed: false }),
    expect.objectContaining({ commandText: 'claude', cwd: 'C:/Projects/Persian CLI', themed: true }),
  ]);
  expect((await calls()).filter(call => call.cmd === 'embedded_terminal_stop')).toHaveLength(0);
  const nativeCommands = await page.evaluate(() => (window as any).__mock.calls.map((call: any) => call.cmd));
  expect(nativeCommands).not.toContain('terminal_install_persian');
  expect(nativeCommands).not.toContain('terminal_apply_theme');
  const starts = (await calls()).filter(call => call.cmd === 'embedded_terminal_start');
  expect(new Set(starts.map(call => call.sessionId)).size).toBe(3);
  await drawer.getByRole('button', { name: 'End active session' }).click();
  await expect.poll(async () => (await calls()).filter(call => call.cmd === 'embedded_terminal_stop').map(call => call.sessionId)).toEqual([starts[2].sessionId]);

  await page.goto('/tools');
  await page.getByTestId('app-tile-claude-code').getByRole('button', { name: 'Run in terminal', exact: true }).click();
  await expect.poll(async () => (await calls()).find(call => call.cmd === 'embedded_terminal_start')).toEqual(
    expect.objectContaining({ commandText: "& 'C:/Fixtures/claude.cmd'", cwd: 'C:/Projects/Persian CLI' }),
  );
  await expect(drawer.getByRole('button', { name: 'Claude Code CLI', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('tool-codex-cli').getByRole('button', { name: 'Run in terminal', exact: true }).click();
  await expect.poll(async () => (await calls()).filter(call => call.cmd === 'embedded_terminal_start').at(-1)).toEqual(
    expect.objectContaining({ commandText: 'codex', cwd: 'C:/Projects/Persian CLI' }),
  );
});

test('top bar terminal button opens and closes the bottom drawer', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Terminal' }).first();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('region', { name: 'Built-in PowerShell terminal' })).toBeVisible();
  await page.getByRole('button', { name: 'Collapse terminal' }).click();
  await expect(page.getByRole('region', { name: 'Built-in PowerShell terminal' })).toHaveCount(0);
});
