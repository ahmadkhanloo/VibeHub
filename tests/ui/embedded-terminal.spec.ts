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
      arabicFont: getComputedStyle(host.querySelector('.xterm-rows')!).fontFamily.includes('VibeHub Terminal Arabic')
        && document.fonts.check('14px "VibeHub Terminal Arabic"', 'ﺳﻼﻡ'),
      visualOrder: characters.every((left, index) => index === 0 || left > characters[index - 1]),
      matchesCellWidth: latinCellWidth > 0 && widths.every(width => Math.abs(width - latinCellWidth) < 0.75),
      fits: screen.right <= bounds.right && screen.bottom <= bounds.bottom,
    };
  });
  await expect.poll(terminalLayout).toMatchObject({ shapedCharacters: expect.any(Number), arabicFont: true, visualOrder: true, fits: true });
  expect((await terminalLayout()).shapedCharacters).toBeGreaterThan(1);
  const joinsAdjacentCells = await page.locator('.xterm-rows').evaluate(rows => {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 85;
    const context = canvas.getContext('2d')!;
    context.font = `70px ${getComputedStyle(rows).fontFamily}`;
    const left = 5;
    const boundary = Math.round(left + context.measureText('M').width);
    // Final meem then initial seen, in the relay's left-to-right screen order.
    context.fillText('ﻢ', left, 64);
    context.fillText('ﺳ', boundary, 64);
    const pixels = context.getImageData(boundary - 1, 0, 2, canvas.height).data;
    return Array.from({ length: canvas.height }, (_, row) => row * 8)
      .some(index => pixels[index + 3] > 128 && pixels[index + 7] > 128);
  });
  expect(joinsAdjacentCells).toBe(true);
  if (process.platform === 'win32') await expect.poll(terminalLayout).toMatchObject({ matchesCellWidth: true });
  await page.setViewportSize({ width: 520, height: 860 });
  await expect.poll(terminalLayout).toMatchObject({ visualOrder: true, fits: true });
  await expect.poll(() => page.locator('.vh-terminal-drawer-body').evaluate(body => body.scrollWidth - body.clientWidth)).toBe(0);
  await page.setViewportSize({ width: 1280, height: 860 });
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
  const terminalSurface = drawer.locator('.vh-embedded-terminal:visible');
  const paint = () => terminalSurface.evaluate(element => ({
    surface: getComputedStyle(element).backgroundColor,
    viewport: getComputedStyle(element.querySelector('.xterm-screen')!.parentElement!).backgroundColor,
  }));
  await expect.poll(async () => { const colors = await paint(); return colors.viewport; }).toBe((await paint()).surface);
  const oldColors = await paint();
  const mode = await page.locator('html').getAttribute('data-mode');
  const themeToggle = page.getByRole('switch', { name: 'Day and night' });
  await themeToggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', mode === 'dark' ? 'light' : 'dark');
  await expect.poll(async () => {
    const colors = await paint();
    return colors.surface !== oldColors.surface && colors.viewport === colors.surface;
  }).toBe(true);
  expect(await originalTerminal.evaluate(node => node.isConnected)).toBe(true);
  await themeToggle.click();
  await expect.poll(async () => (await paint()).viewport).toBe(oldColors.viewport);

  const options = drawer.getByRole('button', { name: 'Terminal actions' });
  await expect(options).toHaveAttribute('aria-expanded', 'false');
  await expect(drawer.getByRole('button', { name: 'Run Codex' })).toBeHidden();
  await options.click();
  await expect(options).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(options).toBeFocused();
  await expect(options).toHaveAttribute('aria-expanded', 'false');
  const workspace = drawer.locator('.vh-terminal-workspace');
  const workspaceHeight = await workspace.evaluate(element => element.clientHeight);
  await options.click();
  expect(await workspace.evaluate(element => element.clientHeight)).toBe(workspaceHeight);
  await drawer.getByRole('button', { name: 'Run Codex' }).click();
  await expect(options).toHaveAttribute('aria-expanded', 'false');
  await options.click();
  await drawer.getByRole('checkbox', { name: 'Oh My Posh for new sessions' }).check();
  await expect(options).toHaveAttribute('aria-expanded', 'true');
  await drawer.getByRole('button', { name: 'Run Claude Code' }).click();
  await expect(options).toHaveAttribute('aria-expanded', 'false');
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
  const rail = drawer.getByRole('complementary', { name: 'Terminal sessions' });
  await expect(rail).toHaveCSS('width', '152px');
  await expect(drawer.getByLabel('Session starting folder')).toHaveText('C:/Projects/Persian CLI');
  await drawer.getByRole('button', { name: 'Collapse session list' }).click();
  await expect(rail).toHaveCSS('width', '44px');
  const originalSession = rail.getByRole('button', { name: /npm install/ });
  await originalSession.focus();
  await expect(page.getByRole('tooltip')).toContainText('npm install');
  await page.keyboard.press('Enter');
  await expect(originalSession).toHaveAttribute('aria-pressed', 'true');
  await expect(drawer.locator('.vh-terminal-pane:visible .xterm-rows')).toContainText(/[\uFB50-\uFDFF\uFE70-\uFEFF]/u);
  await expect(drawer.getByLabel('Session starting folder')).toHaveCount(0);
  await rail.getByRole('button', { name: 'Codex', exact: true }).click();
  await expect(drawer.getByLabel('Session starting folder')).toHaveText('C:/Projects/Persian CLI');
  await drawer.getByRole('button', { name: 'Expand session list' }).click();
  await expect(rail).toHaveCSS('width', '152px');
  expect((await calls()).filter(call => call.cmd === 'embedded_terminal_start')).toHaveLength(3);

  const closeTerminal = drawer.getByRole('button', { name: 'Close terminal', exact: true });
  const confirmation = page.getByRole('dialog', { name: 'Close terminal' });
  await closeTerminal.click();
  await expect(confirmation.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await confirmation.getByRole('button', { name: 'Cancel' }).click();
  await expect(closeTerminal).toBeFocused();
  expect((await calls()).filter(call => call.cmd === 'embedded_terminal_stop')).toHaveLength(1);
  await closeTerminal.click();
  await confirmation.getByRole('button', { name: 'Close all sessions' }).click();
  await expect(drawer).toBeHidden();
  await expect(toggle).toBeFocused();
  await expect.poll(async () => (await calls()).filter(call => call.cmd === 'embedded_terminal_stop').map(call => call.sessionId).sort()).toEqual(starts.map(call => call.sessionId).sort());
  await toggle.click();
  await expect(drawer.getByRole('button', { name: 'PowerShell', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await calls()).filter(call => call.cmd === 'embedded_terminal_start')).toHaveLength(4);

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
  const toggle = page.locator('.vh-topbar').getByRole('button', { name: 'Terminal', exact: true });
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Terminal', exact: true })).toHaveCount(0);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('region', { name: 'Built-in PowerShell terminal' })).toBeVisible();
  await page.getByRole('button', { name: 'Collapse terminal' }).click();
  await expect(page.getByRole('region', { name: 'Built-in PowerShell terminal' })).toHaveCount(0);
});

test('the accounts page and Codex CLI launcher open the selected account without switching desktop', async ({ page }) => {
  await mockNative(page, 'ide-cli', 'en');
  await page.addInitScript(() => {
    const host = window as any, original = host.__TAURI_INTERNALS__.invoke;
    host.isTauri = true;
    const sessions = new Map<number, string>();
    const callbacks = new Map<number, (event: unknown) => void>();
    let nextCallback = 1;
    let cliListener: number | undefined;
    host.__TAURI_INTERNALS__.transformCallback = (callback: (event: unknown) => void) => {
      const id = nextCallback++;
      callbacks.set(id, callback);
      return id;
    };
    host.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener: (_event: string, id: number) => {
      if (cliListener === id) cliListener = undefined;
    } };
    host.__TAURI_INTERNALS__.metadata = { currentWindow: { label: 'main' }, currentWebview: { label: 'main' } };
    host.__TAURI_INTERNALS__.invoke = async (command: string, args: any) => {
      if (command === 'plugin:window|is_maximized') return false;
      if (command === 'plugin:event|listen') {
        if (args.event === 'codex-cli-sessions-changed') cliListener = args.handler;
        return args.handler;
      }
      if (command === 'plugin:event|unlisten') return null;
      if (command === 'plugin:dialog|open') return 'C:/Projects/Codex sessions';
      if (command === 'codex_accounts') {
        host.__mock.calls.push({ cmd: command, args });
        return {
          cliReady: true,
          cliActiveIds: [...sessions.values()],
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
      if (command === 'embedded_terminal_start' && plain.codexAccountId) sessions.set(plain.sessionId, plain.codexAccountId);
      else if (command === 'embedded_terminal_stop') sessions.delete(plain.sessionId);
      if (cliListener !== undefined) callbacks.get(cliListener)?.({ payload: [...sessions.values()] });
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
  await expect(desktop.getByText('Active in Codex CLI', { exact: true })).toHaveCount(0);
  const badge = cli.getByText('Active in Codex CLI', { exact: true });
  await expect(badge).toBeVisible();

  await drawer.getByRole('button', { name: 'Collapse terminal' }).click();
  await expect(badge).toBeVisible();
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
  await drawer.getByRole('button', { name: 'Terminal actions', exact: true }).click();
  await drawer.getByRole('button', { name: 'Choose a Codex CLI account' }).click();
  await picker.getByRole('button', { name: 'Run Codex CLI as Lab CLI' }).click();
  await expect.poll(starts).toHaveLength(3);
  await expect(drawer.getByRole('button', { name: 'Codex CLI · Lab CLI' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: 'Accounts', exact: true }).click();
  const labBadge = page.getByTestId('account-account-extra').getByText('Active in Codex CLI', { exact: true });
  await expect(badge).toBeVisible();
  await expect(labBadge).toBeVisible();
  await drawer.getByRole('button', { name: 'End active session' }).click();
  await expect(labBadge).toHaveCount(0);
  await expect(badge).toBeVisible();
  expect(await page.evaluate(() => (window as any).__mock.calls.filter((call: any) =>
    call.cmd === 'codex_accounts' && call.args.action !== 'list'))).toEqual([]);
});

test('the Persian session rail starts compact at narrow window widths', async ({ page }) => {
  await mockNative(page, 'ide-cli', 'fa');
  await page.addInitScript(() => {
    const host = window as any, original = host.__TAURI_INTERNALS__.invoke;
    host.isTauri = true;
    host.__TAURI_INTERNALS__.transformCallback = () => 1;
    host.__TAURI_INTERNALS__.metadata = { currentWindow: { label: 'main' }, currentWebview: { label: 'main' } };
    host.__TAURI_INTERNALS__.invoke = async (command: string, args: any) => {
      if (command === 'plugin:window|is_maximized') return false;
      if (command.startsWith('embedded_terminal_')) return null;
      return original(command, args);
    };
  });
  await page.setViewportSize({ width: 960, height: 640 });
  await page.goto('/tools');
  await page.locator('.vh-terminal-topbar-button').click();
  const rail = page.locator('.vh-terminal-rail');
  const screen = page.locator('.vh-embedded-terminal:visible');
  await expect(rail).toHaveCSS('width', '44px');
  await expect(screen).toHaveAttribute('dir', 'ltr');
  expect((await rail.boundingBox())!.x).toBeGreaterThan((await screen.boundingBox())!.x);
  await page.locator('.vh-terminal-drawer-header').getByRole('button', { name: 'باز کردن فهرست نشست‌ها' }).click();
  await expect(rail).toHaveCSS('width', '152px');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(960);
});

test('resizes the drawer from its top edge in either direction', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/');
  await page.locator('.vh-terminal-topbar-button').click();
  const drawer = page.getByRole('region', { name: 'Built-in PowerShell terminal' });
  const handle = drawer.getByRole('separator', { name: 'Resize terminal height' });
  await handle.focus();
  await page.keyboard.press('Home');
  await expect(handle).toHaveAttribute('aria-valuenow', '180');
  await expect.poll(async () => (await drawer.boundingBox())!.height).toBe(180);

  const edge = (await handle.boundingBox())!;
  const x = edge.x + 8;
  const y = edge.y + edge.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 100, { steps: 4 });
  await expect.poll(async () => (await drawer.boundingBox())!.height).toBe(280);
  await page.mouse.move(x, y - 40, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await drawer.boundingBox())!.height).toBe(220);
});
