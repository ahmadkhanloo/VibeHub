import {previewCoursePack} from './studio-course';
import course from '../../content/learning/course.json';
const sources=course.levels.flatMap(level=>level.lessons);
const topics=sources.flatMap(l=>'includes' in l?l.includes:[]);
const lessons=sources.filter(l=>l.id!=="llm-zero"&&!topics.includes(l.id));
import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('tool guides connect the class setup and debugging tools to lessons', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  await page.goto('/learning?view=reference');
  await expect(page.locator('.vh-learning-search')).toHaveCount(0);
  await expect(page.locator('[data-article="model-atlas"]')).toHaveCount(0);
  await page.locator('[data-article="workshop-tool-guide"] a').first().click();
  const panel = page.getByTestId('tool-practice');
  await expect(panel.getByRole('searchbox')).toHaveCount(0);
  await expect(panel.locator('a[href="/learning/desktop-agent-basics"]').first()).toBeAttached();
  await expect(panel.locator('a[href="/learning/cli-basics"]')).toBeAttached();
  await panel.locator('summary').filter({hasText:'Playwright'}).click();
  await panel.getByRole('link', { name: 'Playwright' }).click();
  await expect(page).toHaveURL(/\/learning\/playwright\?view=reference$/);
  await expect(page.locator('article')).toBeVisible();
});

test('the ordered learning path and product reference open the right articles', async ({ page }) => {
  await mockNative(page);
  await page.goto('/learning');
  await expect(page.getByRole('heading', { name: 'Learning path', level: 1 })).toBeVisible();
  const path = page.getByRole('region', { name: 'Learning path', exact: true }).getByTestId('learning-row');
  await expect(path).toHaveCount(lessons.length);
  expect(await path.evaluateAll(rows => rows.map(row => row.getAttribute('data-article')))).toEqual(lessons.map(l=>l.id));
  let start=1;
  for (const chapter of course.levels) {
    const name=chapter.title.en, count=chapter.lessons.filter(item=>lessons.includes(item)).length;
    const level = page.getByRole('region', { name, exact: true });
    await expect(level.getByRole('list')).toHaveAttribute('start', String(start));
    await expect(level.getByRole('listitem')).toHaveCount(count);
    start+=count;
  }
  await path.first().getByRole('link').click();
  const courseNav = page.getByRole('navigation', { name: 'Learning path' });
  await expect(courseNav.getByRole('link')).toHaveCount(1);
  await expect(page).toHaveURL(/\/learning\/vibe-intro$/);
  await expect(page.getByText(`Lesson 1 of ${lessons.length}`)).toBeVisible();
  await expect(courseNav.getByRole('link', { name: /Previous lesson/ })).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to learning' }).click();
  await expect(page.getByRole('link', { name: /Install and manage skills/ })).toBeVisible();
  await page.getByRole('link', { name: /Python project layout/ }).click();
  await expect(page.getByRole('heading', { name: 'Pick a layout' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Learning path' })).toHaveCount(1);
  await page.getByRole('button', { name: /Enlarge: Flat and src layouts/ }).click();
  await expect(page.getByRole('dialog', { name: /Flat and src layouts/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Back to learning' }).click();
  await path.getByRole('link', { name: /Connect an external model/ }).click();
  await expect(page.getByRole('heading', { name: /Claude Code CLI: use an Anthropic Messages gateway/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /OpenCode: connect a listed provider/ })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await page.goto('/offers');
  await expect(page).toHaveURL(/\/learning$/);
  await nav.getByRole('link', { name: 'Tool guides', exact: true }).click();
  await expect(nav.getByRole('link', { name: 'Tool guides', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByLabel('Guide categories')).toHaveValue('all');
  await expect(page.locator('[data-article="claude-code-handbook"]')).toBeVisible();
  await expect(page.getByRole('link', { name: /Install and manage skills/ })).toHaveCount(0);
  const card = page.getByRole('link', { name: /Spec Kit: from specification/ });
  await expect(card).toBeVisible();
  await expect(card.getByRole('heading')).toBeVisible();
  await card.click();
  await expect(page.getByRole('heading', { name: /Spec Kit: from specification/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to tool guides', exact: true })).toBeVisible();
  await expect(page.getByText('Original source', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Back to tool guides', exact: true }).click();
  await expect(page.locator('[data-article="skill-creator"]')).toHaveCount(0);
  await page.locator('[data-article="freebuff-desktop"] a').click();
  await page.getByRole('link', { name: /Open Freebuff.* in Apps/ }).click();
  await expect(page).toHaveURL(/\/app\/freebuff-desktop\?tab=guide$/);
  await page.getByRole('link', { name: 'Read in tool guides' }).click();
  await expect(page).toHaveURL(/\/learning\/freebuff-desktop\?view=reference$/);
});

test('a feed adds new lessons without displacing the packaged curriculum', async ({ page }) => {
  await mockNative(page);
  await page.route('**/learning/course.json',route=>route.fulfill({json:course}));
  await page.addInitScript(() => {
    const host = window as any, original = host.__TAURI_INTERNALS__.invoke;
    host.__TAURI_INTERNALS__.invoke = async (command: string, args: any) => {
      if (command !== 'feed_sync') return original(command, args);
      if (localStorage.getItem('fixture.feedOffline') === '1') throw new Error('Fixture feed unavailable');
      const catalog = structuredClone({ apps: [], providers: [], offers: [] });
      const guides = {};
      return { ok: true, updated: true, detail: 'Fixture', catalog, guides,
        learningArticles: { schemaVersion: 1, categories: [{ id: 'new-topic', title: { fa: 'موضوع تازه', en: 'New topic' } }],
          articles: [{ id: 'feed-only-lesson', category: 'new-topic', kind: 'guide', order: 1,
            title: { fa: 'آموزش تازه', en: 'New lesson' }, summary: { fa: 'خلاصه', en: 'Summary' }, sourceUrl: 'https://example.com', checkedAt: '2026-11-02', body: { fa: '# متن تازه', en: '# Fresh content' } }] },
        news: { schemaVersion: 1, news: [] } };
    };
  });
  await page.goto('/learning');
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Refresh content'})).toHaveClass(/vh-button-primary/);
  await page.getByRole('button', { name: 'Refresh content', exact: true }).click();
  await expect(page.getByText('Learning content updated.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Learning path', exact: true }).getByTestId('learning-row')).toHaveCount(lessons.length);
  await page.getByLabel('Learning categories').selectOption({ label: 'New topic' });
  await expect(page).toHaveURL(/category=new-topic/);
  await expect(page.getByRole('link', { name: /New lesson/ })).toBeVisible();
  await page.getByRole('link', { name: /New lesson/ }).click();
  await expect(page.getByText('Fresh content', { exact: true })).toBeVisible();
  await page.evaluate(() => localStorage.setItem('fixture.feedOffline', '1'));
  await page.goto('/learning');
  await page.getByRole('button', { name: 'Refresh content', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Fixture feed unavailable');
  const cachedLesson = page.getByRole('link', { name: /New lesson/ });
  await expect(cachedLesson).toBeVisible();
  await cachedLesson.click();
  await expect(page.getByText('Fresh content', { exact: true })).toBeVisible();
});

for (const language of ['fa', 'en'] as const) {
  test(`all learning screenshots load in ${language}`, async ({ page }) => {
    test.setTimeout(120_000);
    if(language==='fa')await previewCoursePack(page);
    await mockNative(page, 'ready', language);
    await page.goto('/learning');
    const rows = page.getByRole('region', { name: language === 'fa' ? 'مسیر آموزشی' : 'Learning path', exact: true })
      .getByTestId('learning-row');
    await expect(rows).toHaveCount(lessons.length);
    const course = await rows.locator('a').evaluateAll(as=>as.map(a=>a.getAttribute('href')));
    const links = await page.getByTestId('learning-row').getByRole('link')
      .evaluateAll(items => items.map(item => item.getAttribute('href')!));
    for (const href of links) {
      await page.goto(href);
      if (course.includes(href)) {
        const intro = href.endsWith('/llm-zero');
        const project = href.includes('/cards-session-');
        const marker = intro ? '.vh-introduction' : project ? '.coach-flow li' : '[data-testid="agent-steps"]';
        await expect(page.locator(marker).first(),href).toBeVisible();
        await expect(page.locator('article .guide').first(),href).toBeVisible();
        const figures=page.locator('article img');
        await figures.evaluateAll(images=>Promise.all(images.map(async el=>{
          const image=el as HTMLImageElement;
          image.loading='eager';
          await image.decode();
          if (!image.naturalWidth || !image.alt.trim()) throw new Error(image.src);
        })));
        if (intro) await expect(page.locator('.vh-intro-guide dt')).toHaveCount(10);
        if (project) await expect(page.locator('.coach textarea').first(),href).toBeVisible();
        continue;
      }
      if (['vibe-intro', 'agent-model-basics', 'files-and-projects', 'prompt-basics', 'project-brief', 'web-building-blocks', 'data-storage', 'safe-agent-use', 'model-cost-context', 'code-review'].some(id => href.endsWith('/' + id))) {
        if (language === "fa") await expect(page.locator(".vh-lesson-flow").first(), href).toBeVisible();
        continue;
      }
      const images = page.locator('.guide figure > button img');
      await expect(images.first(), href).toBeVisible();
      const loaded = await images.evaluateAll(elements => Promise.all(elements.map(async element => {
        const image = element as HTMLImageElement;
        image.loading = 'eager';
        await image.decode();
        return image.naturalWidth > 0 && image.alt.trim().length > 0;
      })));
      expect(loaded, href).not.toContain(false);
    }
  });
}

test('app guides show the Claude Code path and inline official screenshots in Persian', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  await page.goto('/guides/claude-code');
  await expect(page.getByRole('heading', { name: 'Claude Code CLI', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'بازگشت به راهنمای ابزارها', exact: true })).toBeVisible();
  await expect(page.locator('.guide img').first()).toBeVisible();
  await page.locator('.guide img').first().scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('.guide img').first().evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});


test('tutorial screenshot zoom restores focus and works offline on a narrow Persian screen', async ({ page, context }) => {
  await mockNative(page, 'ready', 'fa');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/learning/claude-code-handbook');
  const figure = page.locator('.guide figure').first();
  const image = figure.locator('button img');
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(figure.getByRole('button', { name: 'منبع تصویر', exact: true })).toBeVisible();
  const enlarge = figure.getByRole('button', { name: /^بزرگ‌نمایی:/ });
  await context.setOffline(true);
  await enlarge.focus();
  await page.keyboard.press('Enter');
  await expect(figure.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(figure.getByRole('dialog')).not.toBeVisible();
  await expect(enlarge).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.setOffline(false);
  await page.screenshot({ path: 'output/tutorials/claude-handbook-fa-narrow.png', fullPage: true });
});

test('official VS Code screenshots render in English in light and dark mode', async ({ page }) => {
  await mockNative(page);
  await page.goto('/learning/claude-code-handbook');
  // The handbook is a heavy bundled article; wait for its heading before counting figures.
  await expect(page.getByRole('heading', { name: /Claude Code: the complete CLI handbook/i })).toBeVisible();
  await expect(page.locator('.guide')).toBeVisible();
  const images = page.locator('.guide figure > button img');
  // The handbook bundles every Claude Code section, so it carries all official screenshots.
  expect(await images.count()).toBeGreaterThanOrEqual(8);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  }
  for (const mode of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: mode });
    await page.evaluate(mode => document.documentElement.dataset.mode = mode, mode);
    await images.first().scrollIntoViewIfNeeded();
    await page.screenshot({ path: `output/tutorials/claude-handbook-en-${mode}.png`, fullPage: true });
    await page.locator('.guide figure').first().getByRole('button', { name: /^Enlarge:/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Close ×', exact: true }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
  }
});

for (const language of ['fa', 'en']) {
  test(`all Claude feature lessons decode their inline screenshots in ${language}`, async ({ page }) => {
    await mockNative(page, 'ready', language);
    // The nine feature lessons were merged into one CLI handbook.
    await page.goto('/learning/claude-code-handbook');
    await expect(page.locator('.guide')).toBeVisible();
    const images = page.locator('.guide figure > button img');
    await expect(images.first()).toBeVisible();
    expect(await images.count()).toBeGreaterThanOrEqual(8);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    }
    await images.first().scrollIntoViewIfNeeded();
    await page.screenshot({ path: `output/tutorials/claude-handbook-${language}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('app-specific screenshots decode and distinguish local captures from official sources', async ({ page }) => {
  await mockNative(page, 'ready', 'fa');
  for (const app of ['qoder', 'zcode', 'deepseek-harness', 'antigravity-ide', 'chatgpt', 'opencode', 'mimocode', 'freebuff-desktop']) {
    await page.goto(`/learning/${app}`);
    const images = page.locator('.guide figure > button img');
    await expect(images.first()).toBeVisible();
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    }
    if (app === 'antigravity-ide') {
      await expect(page.getByText('اسکرین‌شات محیط واقعی؛ ثبت:', { exact: false })).toBeVisible();
      await expect(page.getByRole('button', { name: 'راهنمای رسمی برنامه', exact: true })).toBeVisible();
    }
    if (app === 'zcode') {
      await images.first().scrollIntoViewIfNeeded();
      await page.screenshot({ path: 'output/tutorials/zcode-fa.png' });
    }
  }
});
