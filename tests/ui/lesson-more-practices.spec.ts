import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('session practice asks clarifying questions, restricts context and hands off the unfinished task', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/learning/prompt-basics');
  const panel = page.getByRole('region', { name: 'Questions, context, sessions and handoff' });
  await panel.getByLabel('Where should data be saved?').check();
  await panel.getByLabel('Which currency?').check();
  await expect(panel.getByText('Two good questions chosen')).toBeVisible();
  await panel.getByLabel('index.html').check();
  await panel.getByLabel('styles.css').check();
  await expect(panel.getByText('You selected the two relevant files in this example.')).toBeVisible();
  await panel.getByLabel('Decision summary').fill('Tomans, no sign-in.');
  await expect(panel.getByText('The text is shown in this exercise.')).toBeVisible();
  await panel.getByRole('button', { name: 'New session' }).nth(0).click();
  await panel.getByRole('button', { name: 'Continue' }).nth(1).click();
  await panel.getByRole('button', { name: 'Continue' }).nth(2).click();
  await expect(panel.getByText('Correct: a new topic needs a new session')).toBeVisible();
  await panel.getByLabel('Handoff summary').fill('Files: index.html\nNext: remove button');
  await expect(panel.getByText('This exercise found the unfinished task: remove button.')).toBeVisible();
  await panel.getByLabel('Write the rule').fill('Always answer in Persian');
  await expect(panel.locator('pre')).toContainText('- Always answer in Persian');
  await expect(panel.getByText('The rule appears in the example above; no real file was created.')).toBeVisible();
  await panel.getByLabel('Files', { exact: true }).check();
  await panel.getByLabel('Decisions', { exact: true }).check();
  await panel.getByLabel('Unfinished work', { exact: true }).check();
  await expect(panel.getByText('The summary has all three parts')).toBeVisible();
});

test('fix practice shows the plan, limits the change, records a clean report and re-runs the test', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/learning/testing-basics');
  const panel = page.getByRole('region', { name: 'Plan, limited change and retest' });
  await expect(panel.getByRole('button', { name: 'Apply change' })).toBeDisabled();
  await panel.getByRole('button', { name: 'Show file plan' }).click();
  await panel.getByRole('button', { name: 'Apply change' }).click();
  await expect(panel.getByText('The plan was shown before applying.')).toBeVisible();
  await panel.getByRole('button', { name: 'Add counter (limited)' }).click();
  await expect(panel.getByText('The counter was added and earlier add and toggle still work.')).toBeVisible();
  await panel.getByRole('button', { name: 'Rewrite everything (risky)' }).click();
  await expect(panel.getByText('This change broke earlier behaviour.')).toBeVisible();
  await panel.getByRole('button', { name: 'styles.css' }).click();
  await expect(panel.getByText('Only styles.css changed; index.html stayed untouched.')).toBeVisible();
  await panel.getByRole('button', { name: 'Keep only the cause' }).click();
  await expect(panel.getByText('Only the line that caused the bug is in the change list.')).toBeVisible();
  await panel.getByRole('button', { name: 'After fix' }).click();
  await expect(panel.getByText('The same test passes after the fix.')).toBeVisible();
  await panel.getByRole('button', { name: 'Run test' }).click();
  await panel.getByRole('button', { name: 'Run test' }).click();
  await expect(panel.getByText('The sample result was displayed 2 time(s).')).toBeVisible();
  await panel.getByLabel('What I did').fill('Added 15');
  await panel.getByLabel('What I saw').fill('Total shows 0');
  await panel.getByLabel('What I expected').fill('Total shows 15');
  await panel.getByLabel('I removed keys and personal data from the report').check();
  await expect(panel.getByText('The report is complete and clean.')).toBeVisible();
});

test('safety practice backs up, restores in a copy, limits scope and checks the package', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/learning/safe-agent-use');
  const panel = page.getByRole('region', { name: 'Backup, restore and a safe package' });
  await panel.getByRole('button', { name: 'Make a healthy copy' }).click();
  await panel.getByRole('button', { name: 'Change the practice file' }).click();
  await panel.getByRole('button', { name: 'Restore in a separate copy' }).click();
  await expect(panel.getByText('This example shows separate broken and restored versions.')).toBeVisible();
  await panel.getByLabel('Only the practice folder').check();
  await expect(panel.getByText('The tool can only reach the practice folder.')).toBeVisible();
  await panel.getByLabel('I saw the extension source').check();
  await panel.getByLabel('I read its license').check();
  await panel.getByLabel('I checked its requirements').check();
  await panel.getByRole('button', { name: 'Install extension' }).click();
  await expect(panel.getByText('Source, license and needs were checked before install.')).toBeVisible();
  await panel.getByLabel('I reviewed the file list').check();
  await panel.getByLabel('I searched for secrets and keys').check();
  await panel.getByLabel('Sample data is fictional').check();
  await panel.getByLabel('I checked the destination and access').check();
  await expect(panel.getByText('The package has only sample files and run steps.')).toBeVisible();
  await panel.getByLabel('Include .env.local in the package').check();
  await expect(panel.getByRole('alert')).toContainText('Remove the private file');
});

test('git practice compares two commits, shows the remote after push and reverts in a copy', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/learning/git-first-commit');
  const panel = page.getByRole('region', { name: 'Compare two commits, push and revert' });
  await panel.getByRole('button', { name: 'Second commit' }).click();
  await expect(panel.locator('pre')).toContainText('+ total = Number(input.value)');
  await expect(panel.locator('p').filter({ hasText: 'origin/main' })).toContainText('nothing sent yet');
  await panel.getByRole('button', { name: 'Push to GitHub' }).click();
  await expect(panel.locator('p').filter({ hasText: 'origin/main' })).toContainText('visible on GitHub');
  await panel.getByRole('button', { name: 'Restore previous version in a copy' }).click();
  await expect(panel.getByText('The copy is back to the previous version and current work is untouched.')).toBeVisible();
  await expect(panel.locator('li').filter({ hasText: 'current/app.js' })).toContainText('total = Number(input.value)');
});

test('permission practice offers asking and shows the access scope', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/learning/safe-agent-use');
  const permissions = page.getByRole('region', { name: 'Permission exercise' });
  await expect(permissions).toContainText('Access limit of this exercise: only C:\\practice\\first-vibe');
  await permissions.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(permissions.getByRole('status')).toContainText('Good decision');
  await permissions.getByRole('combobox').selectOption('2');
  await permissions.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(permissions.getByRole('status')).toContainText('Check again');
});

test('model cost practice shows short and long fictional samples with token units', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/learning/model-cost-context');
  const cost = page.getByRole('region', { name: 'Model cost exercise' });
  await expect(cost.getByText('7 fictional tokens')).toBeVisible();
  await cost.getByRole('button', { name: 'Long text' }).click();
  await expect(cost.getByText('46 fictional tokens')).toBeVisible();
});

test('stuck help shows the symptom, check, action and retest order', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/learning/testing-basics');
  const brief = page.getByRole('region', { name: 'Lesson contract' });
  await brief.getByText('I am stuck', { exact: true }).click();
  const items = brief.locator('.vh-lesson-troubleshoot li');
  await expect(items).toHaveCount(4);
  await expect(items.nth(0)).toContainText('1. Symptom');
  await expect(items.nth(1)).toContainText('2. Simple check');
  await expect(items.nth(2)).toContainText('3. Action');
  await expect(items.nth(3)).toContainText('4. Retest');
});

test('task preview lets the student add a task, tick it and undo the change', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  await page.goto('/workshop');
  const previews = page.getByRole('region', { name: 'نمونه‌های تعاملی کارگاه' });
  await previews.getByRole('combobox').selectOption('tasks');
  const frame = previews.frameLocator('iframe');
  await expect(frame.locator('output')).toHaveText('کارهای باقی‌مانده: 2');
  await frame.locator('input[name="title"]').fill('خرید نان');
  await frame.getByRole('button', { name: 'افزودن' }).click();
  await expect(frame.locator('output')).toHaveText('کارهای باقی‌مانده: 3');
  await frame.getByRole('checkbox').first().check();
  await expect(frame.locator('output')).toHaveText('کارهای باقی‌مانده: 2');
  await frame.getByRole('button', { name: 'بازگشت' }).click();
  await expect(frame.locator('output')).toHaveText('کارهای باقی‌مانده: 3');
  await expect(frame.getByRole('checkbox').first()).not.toBeChecked();
});

test('Persian body and form controls use Vazirmatn in normal and bold weights', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  await page.goto('/learning/vibe-intro');
  await expect(page.locator('.vh-cf')).toBeVisible();
  const fonts = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const input = document.querySelector('input, button, select');
    const strong = document.querySelector('.guide h2');
    const faces = [...document.fonts].filter(face => face.family.includes('Vazirmatn')).map(face => face.weight);
    return {
      body: body.fontFamily,
      control: input ? getComputedStyle(input).fontFamily : '',
      normal: body.fontWeight,
      bold: strong ? getComputedStyle(strong).fontWeight : '',
      faces,
    };
  });
  expect(fonts.body).toContain('Vazirmatn');
  expect(fonts.control).toContain('Vazirmatn');
  expect(Number(fonts.normal)).toBeLessThan(600);
  expect(Number(fonts.bold)).toBeGreaterThanOrEqual(600);
  expect(fonts.faces).toEqual(expect.arrayContaining(['400', '700']));
});

test('tool guide filters by level, shows examples and comparison and remembers the group on return', async ({ page }) => {
  await mockNative(page, 'ready', 'en');
  await page.goto('/learning?view=reference');
  await expect(page.getByRole('heading',{name:'Tool guides'})).toBeVisible();
  await expect(page.locator('.vh-tool-guide-controls')).toHaveCount(0);
  await page.goto('/learning');
  const guide = page.getByRole('region', { name: 'Choose tools by what you want to do' });
  await guide.getByRole('button', { name: 'Version and share' }).click();
  await expect(guide.getByRole('status')).toContainText('3 tool(s) shown; 0 optional tool(s) hidden.');
  await expect(guide.getByText('Input: total = 0')).toBeVisible();
  await expect(guide.getByText('Output: diff یک خطی')).toBeVisible();
  await guide.getByRole('button', { name: 'Beginner (essential)' }).click();
  await expect(guide.getByRole('status')).toContainText('1 tool(s) shown; 2 optional tool(s) hidden.');
  await expect(guide.getByRole('link', { name: 'Git', exact: true })).toBeVisible();
  await expect(guide.getByRole('link', { name: 'GitHub', exact: true })).toHaveCount(0);
  await expect(guide.getByText('Compare similar tools')).toBeVisible();
  await expect(guide.getByText('Python and Node.js')).toBeVisible();
  await guide.getByRole('link', { name: 'Git', exact: true }).click();
  await expect(page).toHaveURL(/\/learning\/git-first-commit$/);
  await page.goBack();
  const back = page.getByRole('region', { name: 'Choose tools by what you want to do' });
  await expect(back.getByRole('button', { name: 'Version and share' })).toHaveAttribute('aria-pressed', 'true');
  await expect(back.getByRole('button', { name: 'Beginner (essential)' })).toHaveAttribute('aria-pressed', 'true');
});

test('reference catalog keeps the workshop tools in the same full-width list', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  await page.goto('/learning?view=reference');
  await expect(page.getByRole('heading',{name:'Tool guides'})).toBeVisible();
  await expect(page.locator('.vh-tool-guide-controls')).toHaveCount(0);
  await page.goto('/learning');
  const guide = page.getByRole('region', { name: 'برای کاری که می‌خواهی انجام بدهی' });
  const search = page.getByRole('searchbox');
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(guide).toBeVisible();
    const layout = await guide.evaluate(section => {
      const card = section.querySelector(':scope > div')!;
      const controls = card.querySelector('header')!;
      const list = card.querySelector('ul')!;
      return {
        cardWidth: card.clientWidth,
        controlsWidth: controls.clientWidth,
        listWidth: list.clientWidth,
        cardOverflow: card.scrollWidth - card.clientWidth,
      };
    });
    expect(layout.controlsWidth).toBe(layout.cardWidth);
    expect(layout.listWidth).toBe(layout.cardWidth);
    expect(layout.cardOverflow).toBeLessThanOrEqual(1);
    expect((await search.boundingBox())!.y).toBeLessThan((await guide.boundingBox())!.y);
  }
  await search.fill('File Explorer');
  await expect(guide.getByRole('link', { name: 'File Explorer' })).toBeVisible();
  await expect(guide.getByRole('link', { name: 'OpenCode Desktop' })).toHaveCount(0);
  await search.fill('Playwright');
  await expect(guide.getByRole('link', { name: 'Playwright', exact: true })).toBeVisible();
  await expect(page.getByTestId('learning-row').filter({ hasText: 'Playwright' })).toHaveCount(0);
});

test('project tree finds data, the boundary table records error and preserved behaviour, and every lesson previews its result', async ({ page }) => {
  test.setTimeout(180000);
  await mockNative(page, 'ready', 'en');
  await page.goto('/learning/files-and-projects');
  const tree = page.getByRole('region', { name: 'Project tree' });
  await tree.getByRole('button', { name: 'Where the records are stored' }).click();
  await tree.getByRole('button', { name: 'records.json', exact: true }).click();
  await expect(tree.getByRole('status')).toContainText('That is the file.');
  await tree.getByRole('button', { name: 'The page the browser opens' }).click();
  await tree.getByRole('button', { name: 'package.json', exact: true }).click();
  await expect(tree.getByRole('status')).toContainText('Correct: index.html');

  await page.goto('/learning/testing-basics');
  const boundary = page.getByRole('region', { name: 'Boundary case table' });
  await boundary.getByLabel('I recorded the error state separately').check();
  await expect(boundary.getByText('All four parts are not recorded yet.')).toBeVisible();
  await boundary.getByLabel('I re-ran the earlier behaviour check').check();
  await expect(boundary.getByText('Complete: normal, boundary, error and preserved earlier behaviour.')).toBeVisible();

  for (const id of ['vibe-intro', 'agent-model-basics', 'files-and-projects', 'desktop-agent-basics', 'first-project', 'prompt-basics', 'design-basics', 'debugging-with-agent', 'project-brief', 'programming-basics', 'web-building-blocks', 'cli-basics', 'data-storage', 'testing-basics', 'git-first-commit', 'git-agent-github', 'safe-agent-use', 'code-review', 'model-cost-context', 'external-model-api', 'skill-basics', 'clean-code', 'config-deploy', 'release-basics']) {
    await page.goto('/learning/' + id);
    const preview = page.getByRole('note', { name: 'Target result preview' });
    await expect(preview.locator('img'), id).toBeVisible();
    await expect(preview.locator('figcaption'), id).toContainText('Result sample, before the steps');
  }
});
