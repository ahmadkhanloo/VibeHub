import {previewCoursePack} from './studio-course';
import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('concept panels explain project journey, software types, chat vs assistant and run methods', async ({ page }) => {
  await mockNative(page, 'ready', 'en');

  await page.goto('/learning/vibe-intro');
  const types = page.getByRole('region', { name: 'Four software types and four problems' });
  await types.getByRole('combobox').nth(0).selectOption('Website');
  await expect(types.getByRole('status').nth(0)).toContainText('Correct.');
  await types.getByRole('combobox').nth(1).selectOption('Script');
  await expect(types.getByRole('status').nth(1)).toContainText('Check again; correct: Web app');
  const diagram = page.getByRole('region', { name: 'Lesson relationship diagram' });
  await expect(diagram).toContainText('Folder');
  await expect(diagram.getByRole('list')).toHaveAttribute('aria-label', /folder connects to session/);

  await page.goto('/learning/agent-model-basics');
  const chat = page.getByRole('region', { name: 'Chat or coding assistant' });
  await expect(chat.getByText('Add a remaining counter to the task list.')).toBeVisible();
  await chat.getByRole('button', { name: 'Text answer' }).click();
  await expect(chat.getByRole('status')).toContainText('No file changed');
  await chat.getByRole('button', { name: 'File change' }).click();
  await expect(chat.getByRole('status')).toContainText('shows a plan before editing');
  await expect(chat.locator('pre')).toContainText('files changed: 1');

  await page.goto('/learning/first-project');
  const journey = page.getByRole('region', { name: 'Project journey and three sample needs' });
  await journey.getByRole('button', { name: '3. Run and test' }).click();
  await expect(journey.getByText('The page opens in the browser; add two tasks and tick one.')).toBeVisible();
  await journey.getByRole('button', { name: 'Expense tracker' }).click();
  await expect(journey).toContainText('Toman amount form saved in the browser');
  await expect(journey).toContainText('No sign-in or financial reports');
  const run = page.getByRole('region', { name: 'Two separate run methods' });
  await run.getByRole('button', { name: 'Python script' }).click();
  await expect(run).toContainText('does not run by double-clicking');
  await expect(run).toContainText('python --version');
  await expect(run).toContainText('python app.py');
  await run.getByRole('button', { name: 'index.html' }).click();
  await expect(run).toContainText('start index.html');
});

test('environment, runtime, click path, server, setup, MCP and failure panels are interactive', async ({ page }) => {
  await mockNative(page, 'ready', 'en');

  await page.goto('/learning/desktop-agent-basics');
  const env = page.getByRole('region', { name: 'Environment map and one real edit' });
  await env.getByRole('button', { name: 'Session' }).click();
  await expect(env.getByRole('status').first()).toContainText('current conversation');
  await env.getByRole('button', { name: 'Apply edit in sample' }).click();
  await expect(env.locator('pre')).toContainText('+ remaining shows 1');
  await expect(env).toContainText('The file changed and the browser result changed');

  await page.goto('/learning/programming-basics');
  const runtime = page.getByRole('region', { name: 'Code runtime, dependencies and fictional rows' });
  await expect(runtime.getByRole('status').first()).toContainText('Total: 7 · Rows: 3');
  await runtime.getByRole('button', { name: 'Only more than 2' }).click();
  await expect(runtime.getByRole('status').first()).toContainText('Total: 4 · Rows: 1');
  await expect(runtime).toContainText('No real file was read or changed');
  await runtime.getByRole('button', { name: 'Read a CSV file' }).click();
  await expect(runtime.getByRole('status').last()).toContainText('papaparse');
  await expect(runtime).toContainText('Node.js is the JavaScript runtime');
  await expect(runtime).toContainText('npm is the package manager');

  await page.goto('/learning/web-building-blocks');
  const click = page.getByRole('region', { name: 'Path of one click' });
  await click.getByRole('button', { name: 'Processing on server' }).click();
  await click.getByRole('button', { name: 'Click Add' }).click();
  await expect(click.getByRole('status')).toContainText('request ran on the server');

  await page.goto('/learning/config-deploy');
  const server = page.getByRole('region', { name: 'Service name, address and where it runs' });
  await server.getByRole('button', { name: 'On an internet host' }).click();
  await expect(server).toContainText('https://my-expenses.example');
  await expect(server.getByRole('status')).toContainText('Anyone can open this address');
  await server.getByRole('button', { name: 'On this computer' }).click();
  await expect(server.getByRole('status')).toContainText('points at your friend’s own computer');
  const setup = page.getByRole('region', { name: 'Prerequisites, cost and account' });
  await expect(setup).toContainText('Windows 10 or 11');
  await expect(setup).toContainText('Edge or Chrome');
  await setup.getByRole('button', { name: 'Cost' }).click();
  await expect(setup).toContainText('Service subscription');
  await setup.getByRole('button', { name: 'Account and key' }).click();
  await expect(setup).toContainText('API key');
  await expect(setup).toContainText('Local method');
  await page.goto('/learning/release-basics');
  const maintenance = page.getByRole('region', { name: 'Maintenance: branch, test, version and rollback' });
  await maintenance.getByRole('button', { name: 'Create change branch' }).click();
  await expect(maintenance.getByRole('status')).toContainText('Branch fix/total created');
  await maintenance.getByRole('button', { name: 'Run the test' }).click();
  await expect(maintenance.getByRole('status')).toContainText('acceptance test passed');
  await maintenance.getByRole('button', { name: 'Tag the new version' }).click();
  await maintenance.getByRole('button', { name: 'Roll back to previous version' }).click();
  await expect(maintenance.getByRole('status')).toContainText('Rolled back to v1.0.0');
  await expect(maintenance.getByRole('button', { name: 'Practice complete' })).toBeDisabled();

  await page.goto('/learning/external-model-api');
  const paths = page.getByRole('region', { name: 'Ready path and custom path' });
  await expect(paths).toContainText('/connect');
  await expect(paths).toContainText('OpenRouter');
  await expect(paths).toContainText('sk-demo-ready-not-real');
  await paths.getByRole('button', { name: 'Custom path' }).click();
  await expect(paths).toContainText('https://api.example.com/v1');
  await expect(paths).toContainText('example/model-1');
  await expect(paths.getByRole('status')).toContainText('demo-only');

  await page.goto('/learning/skill-basics');
  const mcp = page.getByRole('region', { name: 'Assistant to tool connection' });
  await expect(mcp).toContainText('MCP connection');
  await mcp.getByRole('button', { name: 'Disconnect this connection' }).click();
  await expect(mcp.getByRole('status')).toContainText('Disconnected');
  await mcp.getByRole('button', { name: 'Connect again' }).click();
  await expect(mcp.getByRole('status')).toContainText('Connected');

  await page.goto('/learning/cli-basics');
  const failure = page.getByRole('region', { name: 'Fix a missing need and retry' });
  await expect(failure.getByRole('status')).toContainText('Python was not found');
  await expect(failure).toContainText('official install page');
  await failure.getByRole('button', { name: 'Check again' }).click();
  await expect(failure.getByRole('status')).toContainText('Python found and ready');
  await expect(failure).toContainText('retry succeeded');
});

test('guided image design and console replay cover visual features, console reload and prompt copying', async ({ page }) => {
  await mockNative(page, 'ready', 'en');

  await page.goto('/learning/design-basics');
  const guide = page.getByRole('region', { name: 'Numbered guide points on the image' });
  await expect(guide.getByRole('img')).toHaveAttribute('src', /course-design-result\.webp/);
  await expect(guide.getByRole('button', { name: /^Point / })).toHaveCount(3);
  await guide.getByRole('button', { name: 'Point 3' }).click();
  await expect(guide.getByRole('button', { name: 'Point 3' })).toHaveAttribute('aria-pressed', 'true');
  await expect(guide.locator('figcaption')).toContainText('Primary button and result');
  const design = page.getByRole('region', { name: 'Label, unit and hit area' });
  await expect(design.getByRole('img')).toHaveAttribute('src', /course-design-initial\.webp/);
  await design.getByLabel('Two labelled inputs and one primary button').check();
  await design.getByLabel('The unit sits beside the label').check();
  await design.getByLabel('The error message sits beside the same field').check();
  await expect(design.getByRole('status').last()).toContainText('Ready brief');
  await expect(design.getByRole('status').last()).toContainText('Compare the attached sample');

  await page.goto('/learning/debugging-with-agent');
  const consolePanel = page.getByRole('region', { name: 'From a broken page to the first Console error' });
  await consolePanel.getByRole('button', { name: 'Line 1' }).click();
  await expect(consolePanel.getByRole('status').first()).toContainText('names index.html and line 42');
  await consolePanel.getByRole('button', { name: 'Reload page' }).click();
  await expect(consolePanel).toContainText('the Console error appeared again');
  await consolePanel.getByRole('button', { name: 'Apply the fix' }).click();
  await consolePanel.getByRole('button', { name: 'Reload page' }).click();
  await expect(consolePanel).toContainText('the Console error did not return');

  await page.goto('/learning/safe-agent-use');
  const security = page.getByRole('region', { name: 'Public sample, private file and hidden instruction' });
  await expect(security).toContainText('API_KEY=DEMO_ONLY');
  await expect(security).toContainText('.env.local');
  await security.getByLabel('Include this file in the package').check();
  await expect(security.getByRole('alert')).toContainText('must not be sent');
  await expect(security.getByRole('alert')).toContainText('private file aside');
  await security.getByRole('button', { name: 'Treat it as data only' }).click();
  await expect(security.getByRole('status')).toContainText('Do not execute file text');
  await security.getByRole('button', { name: 'Follow the instruction' }).click();
  await expect(security.getByRole('status')).toContainText('File text is data');
});

for (const [language, button, expected] of [
  ['en', 'Copy request', 'Save amounts in tomans across reloads.'],
  ['fa', 'کپی درخواست', 'مبلغ را به تومان ثبت کن.'],
] as const) {
  test(`copyable request matches the displayed ${language} sample`, async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async (text: string) => { (window as any).__copied = text; } },
      });
    });
    if(language==='fa')await previewCoursePack(page);
    await mockNative(page, 'ready', language);
    await page.goto('/learning/prompt-basics');
    const panel = page.getByRole('region', { name: language === 'fa' ? 'مقایسهٔ درخواست‌ها' : 'Compare requests' });
    await panel.getByRole('button', { name: language === 'fa' ? 'خواستهٔ دقیق' : 'Specific request' }).click();
    const shown = (await panel.locator('blockquote').textContent())?.trim();
    expect(shown).toContain(expected);
    await panel.getByRole('button', { name: button }).click();
    await expect(panel.getByTestId('copied-request')).toBeVisible();
    expect(await page.evaluate(() => (window as any).__copied)).toBe(shown);
  });
}

test('optional tools stay collapsed and lessons still work locally', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/learning?view=reference');
  await expect(page.getByRole('heading',{name:'Tool guides'})).toBeVisible();
  await expect(page.locator('.vh-tool-guide-controls')).toHaveCount(0);
  await page.goto('/learning');
  await expect(page.getByTestId('tool-practice')).toHaveCount(0);
  await page.goto('/learning/testing-basics');
  await expect(page.getByTestId('tool-practice').locator('details').filter({hasText:'Playwright'})).not.toHaveAttribute('open','');
  await page.goto('/learning/workshop-tool-guide?view=reference');
  const guide=page.getByTestId('tool-practice');
  await guide.locator('summary').filter({hasText:'PowerShell'}).click();
  await guide.locator('a[href="/learning/cli-basics"]').click();
  await expect(page).toHaveURL(/\/learning\/cli-basics$/);
  const terminal = page.locator('[data-topic="cli-basics"]').getByRole('region', { name: 'Terminal exercise' });
  await terminal.getByRole('button', { name: 'List the files in this folder' }).click();
  await terminal.getByRole('button', { name: 'Get-ChildItem' }).click();
  await expect(terminal.getByRole('status')).toContainText('That command meets the goal');
  await terminal.getByRole('button', { name: 'Know which folder I am in' }).click();
  await terminal.getByRole('button', { name: 'Get-Location' }).click();
  await expect(terminal.getByRole('status')).toContainText('That command meets the goal');
  await terminal.getByRole('button', { name: 'Stop the sample run' }).click();
  await terminal.getByRole('button', { name: 'Ctrl+C' }).click();
  await expect(terminal.getByRole('status')).toContainText('That command meets the goal');
});
