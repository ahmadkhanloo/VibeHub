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
        args.output.onmessage(Array.from(new TextEncoder().encode('سلام دنیا')));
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
  await page.locator('.xterm-helper-textarea').focus();
  await page.keyboard.insertText('سلام');
  await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.filter((call: any) => call.cmd === 'embedded_terminal_write').map((call: any) => call.args.data).join(''))).toContain('سلام');

  const drawer = page.getByRole('region', { name: 'Built-in PowerShell terminal' });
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

test('the accounts page and Codex CLI launcher open the selected account without switching desktop', async ({ page }) => {
  await mockNative(page, 'ide-cli', 'en');
  await page.addInitScript(() => {
    const host = window as any, original = host.__TAURI_INTERNALS__.invoke;
    host.isTauri = true;
    host.__TAURI_INTERNALS__.transformCallback = () => 1;
    host.__TAURI_INTERNALS__.metadata = { currentWindow: { label: 'main' }, currentWebview: { label: 'main' } };
    host.__TAURI_INTERNALS__.invoke = async (command: string, args: any) => {
      if (command === 'plugin:window|is_maximized') return false;
      if (command === 'plugin:event|listen' || command === 'plugin:event|unlisten') return 1;
      if (command === 'plugin:dialog|open') return 'C:/Projects/Codex sessions';
      if (command === 'codex_accounts') {
        host.__mock.calls.push({ cmd: command, args });
        return {
          cliReady: true,
          activeId: 'account-desktop',
          settings: { enabled: false, threshold: 1 },
          accounts: [
            { id: 'account-desktop', name: 'Desktop', windows: [] },
            { id: 'account-cli', name: 'Work CLI', windows: [] },
            { id: 'account-extra', name: 'Lab CLI', windows: [] },
          ],
        };
      }
      if (!command.startsWith('embedded_terminal_')) return original(command, args);
      const { output, ...plain } = args;
      host.__mock.calls.push({ cmd: command, args: plain });
      return null;
    };
  });

  await page.goto('/accounts?app=chatgpt');
  const desktop = page.getByTestId('account-account-desktop');
  const cli = page.getByTestId('account-account-cli');
  const run = 'Run Codex CLI with this account';
  await expect(desktop.getByRole('button', { name: run })).toBeDisabled();
  await cli.getByRole('button', { name: run }).click();

  const starts = () => page.evaluate(() => (window as any).__mock.calls
    .filter((call: any) => call.cmd === 'embedded_terminal_start')
    .map((call: any) => call.args));
  const drawer = page.getByRole('region', { name: 'Built-in PowerShell terminal' });
  await expect(drawer.getByRole('button', { name: 'Codex CLI · Work CLI' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(starts).toEqual([
    expect.objectContaining({ codexAccountId: 'account-cli', commandText: null, cwd: 'C:/Projects/Codex sessions', themed: false }),
  ]);
  await expect(desktop).toHaveAttribute('data-active', 'true');

  await drawer.getByRole('button', { name: 'Collapse terminal' }).click();
  await cli.getByRole('button', { name: run }).click();
  await expect(drawer.getByRole('button', { name: 'Codex CLI · Work CLI' })).toHaveAttribute('aria-pressed', 'true');
  expect(await starts()).toHaveLength(1);

  await page.getByRole('link', { name: 'Terminal tools', exact: true }).click();
  await page.getByTestId('tool-codex-cli').getByRole('button', { name: 'Choose a Codex CLI account' }).click();
  const picker = page.getByRole('dialog', { name: 'Choose a Codex CLI account' });
  await expect(picker.getByRole('button', { name: 'Run Codex CLI as Desktop' })).toBeDisabled();
  await picker.getByRole('button', { name: 'Run Codex CLI as Lab CLI' }).click();
  await expect(drawer.getByRole('button', { name: 'Codex CLI · Lab CLI' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(starts).toEqual([
    expect.objectContaining({ codexAccountId: 'account-cli', commandText: null }),
    expect.objectContaining({ codexAccountId: 'account-extra', commandText: null }),
  ]);
  await drawer.getByRole('button', { name: 'End active session' }).click();
  await expect(drawer.getByRole('button', { name: 'Codex CLI · Work CLI' })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => (window as any).__mock.calls.filter((call: any) =>
    call.cmd === 'codex_accounts' && call.args.action !== 'list'))).toEqual([]);
});
