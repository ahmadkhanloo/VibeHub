import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { chromium } from '@playwright/test';
import { CSS, INJECT_SOURCE, STYLE_ID } from '../apps/ZCode/injector.mjs';
import { isZCodePageTarget } from '../apps/ZCode/cdp-targets.mjs';

test('ZCode shipped injector keeps Persian blocks right-aligned and code surfaces LTR', async () => {
  const regular = await readFile(new URL('../apps/ZCode/assets/Vazirmatn-Regular.woff2', import.meta.url));
  const bold = await readFile(new URL('../apps/ZCode/assets/Vazirmatn-Bold.woff2', import.meta.url));

  assert.equal(STYLE_ID, 'zcode-rtl-fix-v2');
  assert.match(CSS, /font-family:'Vazirmatn'/);
  assert.match(CSS, /font-weight:400/);
  assert.match(CSS, /font-weight:700/);
  assert.ok(CSS.includes(regular.toString('base64')));
  assert.ok(CSS.includes(bold.toString('base64')));
  assert.match(CSS, /unicode-bidi: plaintext/);
  assert.match(CSS, /\[dir\]\{unicode-bidi:isolate!important\}/);
  assert.match(CSS, /\[data-vh-dir="rtl"\]\{direction:rtl!important\}/);
  assert.match(CSS, /\[data-vh-dir="ltr"\]\{direction:ltr!important\}/);
  assert.match(CSS, /:is\(pre,code,kbd,samp,\.monaco-editor,\[class\*="terminal"\]\)/);
  assert.match(INJECT_SOURCE, /characterData: true/);
  assert.doesNotMatch(INJECT_SOURCE, /setAttribute\('dir', 'auto'\)/);
  assert.doesNotThrow(() => new Function(INJECT_SOURCE));

  const browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;direction:ltr}pre,code{font-family:Consolas,monospace}</style></head><body>
      <div data-testid="v4-timeline">
        <h2 id="persian-heading">پلن Codex برای API</h2>
        <p id="persian">سلام، API ۱۲۳ نیم‌فاصله</p>
        <p id="leading-english">API را بررسی کن</p>
        <p id="bullet">• API سلام</p>
        <p id="note">Note: این را اصلاح کن</p>
        <p id="dash">- Fix this خطا</p>
        <p id="english">English API 123</p>
        <p id="app-auto" dir="auto">Note: این را اصلاح کن</p>
        <p id="app-dir" dir="ltr">سلام مسیر</p>
        <p id="stream">Loading…</p>
        <pre id="code"><code>const path = 'C:\\project\\file.ts';</code></pre>
        <p id="english-near-code">English paragraph</p>
        <pre id="code-with-persian"><code>// سلام در کد</code></pre>
      </div>
      <div data-testid="v4-composer-input" contenteditable="true" role="textbox"><p id="composer-line">سلام API</p></div>
      <div class="terminal" id="terminal">$ echo hello</div>
      <iframe id="preview" srcdoc="<p>project preview</p>"></iframe>
    </body></html>`);

    await page.evaluate((source) => { (0, eval)(source); (0, eval)(source); }, INJECT_SOURCE);

    const result = await page.evaluate((styleId) => {
      const get = (selector) => {
        const element = document.querySelector(selector);
        const style = getComputedStyle(element);
        return {
          direction: style.direction,
          unicodeBidi: style.unicodeBidi,
          font: style.fontFamily,
          dir: element.getAttribute('dir'),
          mark: element.getAttribute('data-vh-dir'),
        };
      };
      // Where the first text line starts decides whether a block reads RTL:
      // an RTL block leaves a wide gap on the left, an LTR one on the right.
      const lineGaps = (selector) => {
        const element = document.querySelector(selector);
        const box = element.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(element);
        const rects = [...range.getClientRects()].filter((rect) => rect.width > 2);
        if (!rects.length) return null;
        const left = Math.min(...rects.map((rect) => rect.left));
        const right = Math.max(...rects.map((rect) => rect.right));
        return { leftGap: Math.round(left - box.left), rightGap: Math.round(box.right - right) };
      };
      return {
        styleCount: [...document.querySelectorAll('style')].filter((style) => style.id === styleId).length,
        observerCount: Number(Boolean(window['zcode-rtl-direction-v1'])),
        heading: get('#persian-heading'),
        persian: get('#persian'),
        leadingEnglish: get('#leading-english'),
        bullet: get('#bullet'),
        note: get('#note'),
        dash: get('#dash'),
        english: get('#english'),
        appAuto: get('#app-auto'),
        appDir: get('#app-dir'),
        stream: get('#stream'),
        composer: get('#composer-line'),
        code: get('#code'),
        codeWithPersian: get('#code-with-persian'),
        englishNearCode: get('#english-near-code'),
        terminal: get('#terminal'),
        persianGaps: lineGaps('#persian'),
        leadingEnglishGaps: lineGaps('#leading-english'),
        bulletGaps: lineGaps('#bullet'),
        noteGaps: lineGaps('#note'),
        dashGaps: lineGaps('#dash'),
        englishGaps: lineGaps('#english'),
        previewStyleCount: [...document.querySelector('#preview').contentDocument.querySelectorAll('style')].filter((style) => style.id === styleId).length,
      };
    }, STYLE_ID);

    assert.equal(result.styleCount, 1);
    assert.equal(result.observerCount, 1);
    assert.equal(result.heading.direction, 'rtl');
    assert.equal(result.heading.dir, 'rtl');
    assert.equal(result.persian.direction, 'rtl');
    assert.equal(result.persian.unicodeBidi, 'isolate');
    assert.equal(result.persian.dir, 'rtl');
    assert.match(result.persian.font, /Vazirmatn/);
    assert.ok(result.persianGaps.rightGap < result.persianGaps.leftGap, `persian block starts on the left: ${JSON.stringify(result.persianGaps)}`);

    // A block that opens with English, a label or a bullet still holds Persian, so
    // the whole block reads right-to-left and starts on the right.
    for (const name of ['leadingEnglish', 'bullet', 'note', 'dash']) {
      assert.equal(result[name].dir, 'rtl', `${name} dir`);
      assert.equal(result[name].direction, 'rtl', `${name} direction`);
      assert.equal(result[name].mark, 'rtl', `${name} marker`);
    }
    for (const name of ['leadingEnglishGaps', 'bulletGaps', 'noteGaps', 'dashGaps']) {
      assert.ok(result[name], `${name} produced line boxes`);
      assert.ok(result[name].rightGap < result[name].leftGap, `${name} starts on the left: ${JSON.stringify(result[name])}`);
    }

    assert.equal(result.english.dir, 'ltr');
    assert.equal(result.english.direction, 'ltr');
    assert.ok(result.englishGaps.leftGap < result.englishGaps.rightGap, `english block starts on the right: ${JSON.stringify(result.englishGaps)}`);

    // An app-owned dir="auto" is a request to the browser, not a decision.
    assert.equal(result.appAuto.dir, 'rtl');
    assert.equal(result.appAuto.direction, 'rtl');
    // An app-owned explicit direction stays untouched.
    assert.equal(result.appDir.dir, 'ltr');
    assert.equal(result.appDir.mark, null);

    assert.equal(result.composer.direction, 'rtl');
    assert.equal(result.composer.dir, 'rtl');

    assert.equal(result.code.direction, 'ltr');
    assert.equal(result.code.unicodeBidi, 'isolate');
    assert.doesNotMatch(result.code.font, /Vazirmatn/);
    assert.equal(result.codeWithPersian.direction, 'ltr');
    // Persian inside a code block must not flip the prose next to it.
    assert.equal(result.englishNearCode.dir, 'ltr');

    assert.equal(result.terminal.direction, 'ltr');
    assert.equal(result.terminal.unicodeBidi, 'isolate');
    assert.doesNotMatch(result.terminal.font, /Vazirmatn/);
    assert.equal(result.previewStyleCount, 0);

    // A block that streamed in as English flips once Persian text arrives, and back.
    assert.equal(result.stream.dir, 'ltr');
    await page.locator('#stream').evaluate((node) => { node.textContent = 'پاسخ تدریجی فارسی'; });
    await page.waitForFunction(() => document.querySelector('#stream')?.getAttribute('dir') === 'rtl');
    await page.locator('#stream').evaluate((node) => { node.textContent = 'English answer'; });
    await page.waitForFunction(() => document.querySelector('#stream')?.getAttribute('dir') === 'ltr');
  } finally {
    await browser.close();
  }
});

test('ZCode attaches main renderer windows and leaves embedded previews to their own styles', () => {
  assert.equal(isZCodePageTarget({ type: 'page', url: 'file:///ZCode/index.html' }), true);
  assert.equal(isZCodePageTarget({ type: 'page', url: 'about:blank' }), true);
  assert.equal(isZCodePageTarget({ type: 'iframe', url: 'http://127.0.0.1/preview' }), false);
  assert.equal(isZCodePageTarget({ type: 'worker', url: '' }), false);
  assert.equal(isZCodePageTarget({ type: 'page', url: 'devtools://devtools/bundled/inspector.html' }), false);
});
