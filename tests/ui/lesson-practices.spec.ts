import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

// One hands-on exercise per path lesson: the student changes something and sees
// the result. Each check below is local, fictional and offline.
const practices: [string, string][] = [
  ['vibe-intro', 'Request, review, test and fix cycle'],
  ['agent-model-basics', 'Match the four roles'],
  ['first-project', 'Request, review, test and fix cycle'],
  ['design-basics', 'Label, unit and hit area'],
  ['debugging-with-agent', 'From a broken page to the first Console error'],
  ['project-brief', 'One-page project brief'],
  ['programming-basics', 'Boundary case table'],
  ['cli-basics', 'Terminal exercise'],
  ['testing-basics', 'Boundary case table'],
  ['git-first-commit', 'Commits, branches and the merge point'],
  ['git-agent-github', 'Commits, branches and the merge point'],
  ['external-model-api', 'API request and response'],
  ['skill-basics', 'Skill, project rule and external connection'],
  ['clean-code', 'Rename without changing behaviour'],
  ['config-deploy', 'Two delivery paths'],
  ['release-basics', 'Two delivery paths'],
  // Lessons with a dedicated exercise component keep it.
  ['web-building-blocks', ''],
  ['files-and-projects', ''],
  ['prompt-basics', ''],
  ['safe-agent-use', ''],
  ['model-cost-context', ''],
  ['data-storage', ''],
  ['code-review', ''],
  ['desktop-agent-basics', ''],
];

test('every path lesson offers a hands-on practice with controls', async ({ page }) => {
  test.setTimeout(180000);
  await mockNative(page, 'ready', 'en');
  for (const [id, label] of practices) {
    await page.goto('/learning/' + id);
    if (label) {
      const scope=id==='release-basics'?page.locator('[data-topic="release-basics"]'):page;
      const panel = scope.getByRole('region', { name: label });
      await expect(panel, `practice for ${id}`).toBeVisible();
      await expect(panel.locator('button, input, select').first(), `control in ${id}`).toBeVisible();
    } else {
      // A dedicated component: the page must contain at least one interactive
      // control outside the article prose.
      await expect(page.locator('main button, main input, main select').first(), `control in ${id}`).toBeVisible();
    }
  }
});

test('request cycle, roles, context, API, security and brief respond to the student', async ({ page }) => {
  test.setTimeout(120000);
  await mockNative(page, 'ready', 'en');

  await page.goto('/learning/vibe-intro');
  const cycle = page.getByRole('region', { name: 'Request, review, test and fix cycle' });
  await cycle.getByRole('button', { name: '3 · Test' }).click();
  await expect(cycle.getByText('Remaining 2 — expected 1, so the counter is wrong.')).toBeVisible();
  await cycle.getByRole('button', { name: 'Apply the fix' }).click();
  await expect(cycle.getByText('Remaining 1', { exact: true })).toBeVisible();

  await page.goto('/learning/agent-model-basics');
  const roles = page.getByRole('region', { name: 'Match the four roles' });
  const selects = roles.locator('select');
  await selects.nth(0).selectOption('3');
  await selects.nth(1).selectOption('0');
  await selects.nth(2).selectOption('1');
  await selects.nth(3).selectOption('2');
  await expect(roles.getByText('You separated all four roles.')).toBeVisible();

  await page.goto('/learning/model-cost-context');
  const cost = page.getByRole('region', { name: 'Context window and cost limit' });
  await cost.getByRole('button', { name: 'Add file' }).click();
  await cost.getByRole('button', { name: 'Add file' }).click();
  await cost.getByRole('button', { name: 'Add file' }).click();
  await cost.getByRole('button', { name: 'Add file' }).click();
  await expect(cost.getByRole('alert')).toHaveCount(2);
  await expect(cost.getByRole('alert').nth(0)).toContainText('practice limit');
  await expect(cost.getByRole('alert').nth(1)).toContainText('Capacity is full');
  await cost.getByRole('button', { name: 'New session' }).click();
  await expect(cost.locator('output')).toContainText('0 messages');

  await page.goto('/learning/external-model-api');
  const api = page.getByRole('region', { name: 'API request and response' });
  await api.getByRole('button', { name: '401' }).click();
  await api.getByRole('button', { name: 'Send request' }).click();
  await expect(api.locator('pre').last()).toContainText('401 Unauthorized');
  await expect(api.getByRole('status')).toContainText('key is invalid');

  await page.goto('/learning/safe-agent-use');
  const security = page.getByRole('region', { name: 'Public sample, private file and hidden instruction' });
  await security.getByText('Include this file in the package').click();
  await expect(security.getByRole('alert')).toContainText('must not be sent');
  await security.getByRole('button', { name: 'Treat it as data only' }).click();
  await expect(security.getByRole('status')).toContainText('Do not execute file text');

  await page.goto('/learning/project-brief');
  const brief = page.getByRole('region', { name: 'One-page project brief' });
  const inputs = brief.locator('input');
  await inputs.nth(0).fill('Students');
  await inputs.nth(1).fill('Save expenses');
  await inputs.nth(2).fill('Daily total');
  await inputs.nth(3).fill('Reload keeps rows');
  await inputs.nth(4).fill('No sign-in');
  await inputs.nth(5).fill('Two expenses show a total of 30');
  await expect(brief.locator('pre')).toContainText('Out of scope: No sign-in');
  await expect(brief.locator('pre')).toContainText('Acceptance check: Two expenses show a total of 30');
  await expect(brief.getByRole('status')).toContainText('hand this to someone else');
  for (const step of ['Delivery 1: build the form', 'Delivery 2: save and reload', 'Delivery 3: cost report']) {
    await brief.getByLabel(step).check();
  }
  await expect(brief.getByText('Three separate steps')).toBeVisible();
});
