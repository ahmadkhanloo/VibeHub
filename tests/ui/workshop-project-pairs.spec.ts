import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test, expect, type Page } from '@playwright/test';

type Scenario = (page: Page) => Promise<unknown>;
const fill = (page: Page, name: string, value: string) => page.locator(`[name="${name}"]`).fill(value);
const submit = (page: Page) => page.locator('form button').click();
const output = (page: Page) => page.locator('output').innerText();
const calculate = async (page: Page) => { await page.locator('button').first().click(); return output(page); };
const iranianNumber = new Intl.NumberFormat('fa-IR');

const pairs: Record<string, [Scenario, unknown, unknown]> = {
  calculator: [async page => {
    await fill(page, 'first', '12'); await fill(page, 'second', '3');
    await submit(page); return output(page);
  }, '9', '15'],
  tasks: [async page => {
    const boxes = page.getByRole('checkbox');
    await boxes.first().click();
    expect(await output(page)).toBe('کارهای باقی‌مانده: 1');
    await boxes.nth(1).click({ force: true });
    return [await boxes.first().isChecked(), await boxes.nth(1).isChecked()];
  }, [true, false], [true, true]],
  expenses: [async page => {
    for (const amount of ['10', '20']) {
      await page.locator('input').fill(amount);
      await submit(page);
    }
    return output(page);
  }, '01020', '30'],
  spreadsheet: [calculate, 'ردیف: 2 · جمع: 2', 'ردیف: 2 · جمع: 30'],
  'rename-preview': [async page => {
    await page.locator('textarea').fill('a.txt\nA.txt');
    return calculate(page);
  }, 'a.txt → تمرین-a.txt\nA.txt → تمرین-A.txt', 'نام تکراری پیدا شد.'],
  'csv-json': [async page => {
    const before = await page.locator('textarea').inputValue();
    const result = JSON.parse(await calculate(page));
    expect(await page.locator('textarea').inputValue()).toBe(before);
    return result;
  }, [{ item: 'کتاب', count: 'کتاب' }, { item: 'مداد', count: 'مداد' }],
  [{ item: 'کتاب', count: '2' }, { item: 'مداد', count: '1' }]],
  contacts: [async page => {
    await page.locator('input').fill('سارا');
    return page.locator('li').allTextContents();
  }, ['سارا · DEMO-1'], ['سارا · DEMO-1', 'سارا · DEMO-2']],
  'behavior-task': [async page => {
    await page.locator('#start').click(); await page.locator('#hit').click();
    return JSON.parse(await output(page));
  }, [{ trial: 1, early: true, ms: 0 }], [{ trial: 1, early: true, ms: null }]],
  'independent-project': [async page => {
    await fill(page, 'goal', 'Example'); await fill(page, 'check', 'Pass'); await fill(page, 'run', 'Open index');
    await submit(page); return output(page);
  }, 'هدف: Example\nآزمون: Pass\nاجرا: Example', 'هدف: Example\nآزمون: Pass\nاجرا: Open index'],
  'study-planner': [async page => {
    for (const [start, end] of [['10:00', '11:00'], ['11:00', '12:00']] as const) {
      await fill(page, 'topic', 'Study'); await fill(page, 'start', start); await fill(page, 'end', end);
      await submit(page);
    }
    return page.locator('li').count();
  }, 1, 2],
  quiz: [async page => {
    for (const [name, value] of [['sum', '5'], ['ext', 'html'], ['backup', 'broken']] as const) {
      await page.locator(`[name="${name}"]`).selectOption(value);
    }
    await submit(page); return output(page);
  }, '1 از 3', '2 از 3'],
  invoice: [async page => {
    for (const [quantity, price] of [['3', '100'], ['2', '40']] as const) {
      await fill(page, 'item', 'Book'); await fill(page, 'quantity', quantity); await fill(page, 'price', price);
      await submit(page);
    }
    return output(page);
  }, iranianNumber.format(145), iranianNumber.format(380)],
  resume: [async page => page.evaluate(() => document.documentElement.scrollWidth > innerWidth), true, false],
  habits: [async page => {
    await page.locator('#today').click(); await page.locator('#today').click();
    return output(page);
  }, 'روزهای ثبت‌شده: 2', 'روزهای ثبت‌شده: 1'],
  memory: [async page => {
    const cards = page.locator('#board button');
    await cards.nth(0).click(); await cards.nth(3).click();
    return output(page);
  }, 'جفت‌ها: 0', 'جفت‌ها: 1'],
  reaction: [async page => {
    await page.locator('#start').click(); await page.locator('#hit').click();
    return output(page);
  }, '0 میلی‌ثانیه', 'زود بود. دوباره شروع کن.'],
  flashcards: [async page => page.locator('#answer').isVisible(), true, false],
  'research-form': [async page => {
    await page.locator('select').selectOption('under-30');
    await submit(page); return JSON.parse(await output(page));
  }, { study: 'under-30', participant: 'DEMO-1' }, { study: 'under-30' }],
};

let extracted: string;
test.beforeAll(() => {
  extracted = mkdtempSync(join(tmpdir(), 'vibehub-project-pairs-'));
  execFileSync('python', ['-m', 'zipfile', '-e', 'apps/desktop/public/tutorials/workshop-starter-pack.zip', extracted]);
});

test.afterAll(() => {
  if (extracted) rmSync(extracted, { recursive: true, force: true });
});

for (const [slug, [exercise, broken, solution]] of Object.entries(pairs)) {
  for (const [stage, expected] of [['broken', broken], ['solution', solution]] as const) {
    test(`${slug} · ${stage} · offline acceptance`, async ({ page }) => {
      await page.context().setOffline(true);
      await page.setViewportSize({ width: 390, height: 700 });
      await page.addInitScript(() => { Math.random = () => 0.999; });
      await page.goto(pathToFileURL(join(extracted, 'projects', slug, stage, 'index.html')).href);
      expect(await exercise(page)).toEqual(expected);
      if (slug === 'expenses' && stage === 'solution') {
        await page.reload();
        await expect(page.locator('output')).toHaveText('30');
      }
    });
  }
}
