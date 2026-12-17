import { test, expect } from '@playwright/test';
import { mockNative } from './mock';
import { INJECT_JS, STYLE_ID, OBSERVER_KEY } from '../../apps/Antigravity/style.mjs';

test('standalone chat RTL stays scoped, supports streaming and cleans up without duplicate observers', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  await expect(page.getByRole('heading', {name:'Apps',exact:true})).toBeVisible();
  await page.setContent(`
    <h1 id="outside">عنوان بیرون از چت</h1>
    <div data-testid="planner-response-text">
      <p id="fa">سلام، نسخهٔ API آماده است.</p><p id="en">Hello API 123.</p>
      <p id="lead">API را بررسی کن</p><p id="bullet">• API سلام</p>
      <pre><code id="code">const x = 'سلام';</code></pre>
      <table><tr><td><p>ستون اول</p></td></tr></table>
    </div>
    <div data-testid="user-input-step"><div class="whitespace-pre-wrap" id="user">پرسش فارسی</div></div>
    <div contenteditable="true" data-lexical-editor="true" aria-label="Message input"><p id="input">متن ورودی English</p></div>
    <div class="monaco-editor"><p id="editor">کد ویرایشگر</p></div>
  `);
  await page.evaluate(() => {
    (window as any).__APP_CONFIG__ = { productName: 'antigravity' };
    const Original = window.MutationObserver;
    (window as any).__observerCount = 0;
    window.MutationObserver = class extends Original {
      constructor(callback: MutationCallback) { super(callback); (window as any).__observerCount++; }
    };
  });
  const apply = () => page.evaluate(source => { (0, eval)(source); }, INJECT_JS);
  await apply(); await apply();
  await expect(page.locator('#fa')).toHaveCSS('direction', 'rtl');
  await expect(page.locator('#en')).toHaveCSS('direction', 'ltr');
  // A block that opens with English or a bullet still holds Persian.
  await expect(page.locator('#lead')).toHaveCSS('direction', 'rtl');
  await expect(page.locator('#bullet')).toHaveCSS('direction', 'rtl');
  await expect(page.locator('#user')).toHaveCSS('direction', 'rtl');
  await expect(page.locator('#input')).toHaveCSS('direction', 'rtl');
  await expect(page.locator('#code')).toHaveCSS('direction', 'ltr');
  expect(await page.locator('#outside').getAttribute('dir')).toBeNull();
  expect(await page.locator('#editor').getAttribute('dir')).toBeNull();
  expect(await page.locator(`#${STYLE_ID}`).count()).toBe(1);
  expect(await page.evaluate(() => (window as any).__observerCount)).toBe(1);
  await page.locator('[data-testid="planner-response-text"]').evaluate(el => {
    const p = document.createElement('p'); p.id = 'stream'; p.textContent = 'پاسخ'; el.appendChild(p);
  });
  await expect(page.locator('#stream')).toHaveAttribute('dir', 'rtl');
  await page.locator('#stream').evaluate(el => { el.textContent = 'English now'; });
  // Direction is re-resolved on streamed text, so a turn that switches language
  // flips in place instead of waiting for the app to replace the node.
  await expect(page.locator('#stream')).toHaveCSS('direction', 'ltr');
  await page.evaluate(key => (window as any)[key].disconnect(), OBSERVER_KEY);
  await page.locator(`#${STYLE_ID}`).evaluate(el => el.remove());
  // Every marker still agrees with the explicit dir it was written with.
  expect(await page.evaluate(() => [...document.querySelectorAll('[data-vh-dir]')].every(el => el.getAttribute('dir') === el.getAttribute('data-vh-dir')))).toBe(true);
  expect(await page.locator(`#${STYLE_ID}`).count()).toBe(0);
});

test('injector ignores pages outside standalone Antigravity', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  await expect(page.getByRole('heading', {name:'Apps',exact:true})).toBeVisible();
  await page.setContent('<div data-testid="planner-response-text"><p>سلام</p></div>');
  await page.evaluate(source => { (0, eval)(source); }, INJECT_JS);
  expect(await page.locator(`#${STYLE_ID}`).count()).toBe(0);
});

test('new-document injection waits for product configuration and survives reload', async ({ page }) => {
  await page.route('**/rtl-fixture', route => route.fulfill({contentType:'text/html; charset=utf-8', body:`
    <script>window.__APP_CONFIG__={productName:'antigravity'}</script>
    <div data-testid="planner-response-text"><p id="response">سلام API</p></div>
  `}));
  await page.addInitScript(INJECT_JS);
  await page.goto('/rtl-fixture');
  await expect(page.locator('#response')).toHaveCSS('direction', 'rtl');
  await page.reload();
  await expect(page.locator('#response')).toHaveCSS('direction', 'rtl');
  await expect(page.locator(`#${STYLE_ID}`)).toHaveCount(1);
});


test('Antigravity IDE uses normal app launch without an unverified RTL action', async ({ page }) => {
  await mockNative(page, 'ide-cli');
  await page.goto('/app/antigravity-ide');
  await expect(page.getByRole('button', {name:'Run Antigravity IDE', exact:true})).toBeVisible();
  await expect(page.getByRole('button', {name:/Run RTL Antigravity/})).toHaveCount(0);
  await page.getByRole('button', {name:'Run Antigravity IDE',exact:true}).click();
  await expect.poll(() => page.evaluate(() => (window as any).__mock.calls.filter((c: any) => c.cmd === 'launch_app'))).toEqual([{cmd:'launch_app',args:{req:{appId:'antigravity-ide',rtl:false}}}]);
  expect(await page.evaluate(() => (window as any).__mock.calls.some((c: any) => c.cmd === 'launch_editor'))).toBe(false);
});
