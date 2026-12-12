import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { chromium } from '@playwright/test';
import { CSS, INJECT_SOURCE, STYLE_ID } from '../apps/DeepSeekHarness/injector.mjs';
import { isDeepSeekHarnessPageTarget } from '../apps/DeepSeekHarness/cdp-targets.mjs';

test('DeepSeek Harness shipped injector keeps Persian blocks right-aligned and code LTR', async () => {
  const regular = await readFile(new URL('../apps/DeepSeekHarness/assets/Vazirmatn-Regular.woff2', import.meta.url));
  const bold = await readFile(new URL('../apps/DeepSeekHarness/assets/Vazirmatn-Bold.woff2', import.meta.url));

  assert.equal(STYLE_ID, 'deepseek-harness-rtl-fix-v2');
  assert.match(CSS, /font-family:'Vazirmatn'/);
  assert.match(CSS, /font-weight:400/);
  assert.match(CSS, /font-weight:700/);
  assert.ok(CSS.includes(regular.toString('base64')));
  assert.ok(CSS.includes(bold.toString('base64')));
  assert.match(CSS, /unicode-bidi: plaintext/);
  assert.match(CSS, /\[dir\]\{unicode-bidi:isolate!important\}/);
  assert.match(CSS, /\[data-vh-dir="rtl"\]\{direction:rtl!important\}/);
  assert.match(CSS, /\[data-vh-dir="ltr"\]\{direction:ltr!important\}/);
  assert.match(INJECT_SOURCE, /characterData: true/);
  assert.doesNotMatch(INJECT_SOURCE, /setAttribute\('dir', 'auto'\)/);
  assert.doesNotThrow(() => new Function(INJECT_SOURCE));

  const browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
      body{font:16px Arial,sans-serif;direction:ltr}
      pre,code,.terminal{font-family:Consolas,monospace}
    </style></head><body>
      <div class="_markdown_1ypvv_5" id="message">
        <h2 id="persian-heading">پلن Codex برای API</h2>
        <p id="mixed">سلام API 123 نیم‌فاصله</p>
        <p id="leading-english">API را بررسی کن</p>
        <p id="bullet">• API سلام</p>
        <p id="note">Note: این را اصلاح کن</p>
        <p id="dash">- Fix this خطا</p>
        <p id="english">English API 123</p>
        <p id="app-auto" dir="auto">Note: این را اصلاح کن</p>
        <p id="app-dir" dir="ltr">سلام مسیر</p>
        <p id="numbered">۱- مرحله اول فهرست</p>
        <ul id="persian-list"><li id="list-item">مرحلهٔ دوم</li></ul>
        <table><tr><td id="table-cell">سلول API</td></tr></table>
        <blockquote><p id="quote">نقل‌قول فارسی</p></blockquote>
        <p id="link"><a href="https://example.invalid">لینک API</a></p>
        <pre id="code"><code>const path = 'C:\\project\\file.ts';</code></pre>
        <p id="english-near-code">English paragraph</p>
        <pre id="code-with-persian"><code>// سلام در کد</code></pre>
        <div class="terminal" id="terminal">$ echo hello</div>
      </div>
      <div id="persian-node">
        <div class="_userRow_x" id="user-row">
          <div class="_userStack_x">
            <div class="_bubble_44yfq_1" id="persian-prompt"><span class="_root_x"><span data-slot="conversation.user.text.node"><span class="_plainRun_fbulu_6" id="persian-prompt-run">برای همه اپ‌ها این را برطرف کن</span></span></span></div>
          </div>
        </div>
      </div>
      <div id="english-node">
        <div class="_userRow_y" id="user-row-english">
          <div class="_userStack_y">
            <div class="_bubble_44yfq_1" id="english-prompt"><span class="_root_y"><span data-slot="conversation.user.text.node"><span class="_plainRun_fbulu_6" id="english-prompt-run">Fix this for every app please</span></span></span></div>
          </div>
        </div>
      </div>
      <div data-composer-input="true" contenteditable="true" role="textbox" id="composer">سلام API</div>
      <div id="outside">outside English</div>
      <div class="_markdown_1ypvv_5" id="dynamic"><p id="stream">Loading…</p></div>
    </body></html>`);

    await page.evaluate((source) => { (0, eval)(source); (0, eval)(source); }, INJECT_SOURCE);

    const result = await page.evaluate((styleId) => {
      const get = (selector) => {
        const element = document.querySelector(selector);
        const style = getComputedStyle(element);
        return {
          direction: style.direction,
          unicodeBidi: style.unicodeBidi,
          textAlign: style.textAlign,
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
        observerCount: Number(Boolean(window['deepseek-harness-rtl-direction-v1'])),
        heading: get('#persian-heading'),
        mixed: get('#mixed'),
        leadingEnglish: get('#leading-english'),
        bullet: get('#bullet'),
        note: get('#note'),
        dash: get('#dash'),
        english: get('#english'),
        appAuto: get('#app-auto'),
        appDir: get('#app-dir'),
        numbered: get('#numbered'),
        list: get('#list-item'),
        table: get('#table-cell'),
        quote: get('#quote'),
        link: get('#link'),
        code: get('#code'),
        englishNearCode: get('#english-near-code'),
        codeWithPersian: get('#code-with-persian'),
        terminal: get('#terminal'),
        composer: get('#composer'),
        outside: get('#outside'),
        stream: get('#stream'),
        prompt: get('#persian-prompt'),
        promptGaps: lineGaps('#persian-prompt'),
        englishPrompt: get('#english-prompt'),
        englishPromptGaps: lineGaps('#english-prompt'),
        leadingEnglishGaps: lineGaps('#leading-english'),
        bulletGaps: lineGaps('#bullet'),
        noteGaps: lineGaps('#note'),
        dashGaps: lineGaps('#dash'),
        englishGaps: lineGaps('#english'),
      };
    }, STYLE_ID);

    assert.equal(result.styleCount, 1);
    assert.equal(result.observerCount, 1);
    assert.equal(result.heading.direction, 'rtl');
    assert.equal(result.heading.dir, 'rtl');
    assert.equal(result.mixed.direction, 'rtl');
    assert.equal(result.mixed.unicodeBidi, 'isolate');
    assert.equal(result.mixed.dir, 'rtl');
    assert.match(result.mixed.font, /Vazirmatn/);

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

    // An app-owned dir="auto" is a request to the browser, not a decision.
    assert.equal(result.appAuto.dir, 'rtl');
    assert.equal(result.appAuto.direction, 'rtl');
    // An app-owned explicit direction stays untouched.
    assert.equal(result.appDir.dir, 'ltr');
    assert.equal(result.appDir.mark, null);

    assert.equal(result.english.dir, 'ltr');
    assert.equal(result.english.direction, 'ltr');
    assert.ok(result.englishGaps, 'english block produced line boxes');
    assert.ok(result.englishGaps.leftGap < result.englishGaps.rightGap, `english block starts on the right: ${JSON.stringify(result.englishGaps)}`);

    // A line that starts with a Persian digit keeps its RTL paragraph direction.
    assert.equal(result.numbered.direction, 'rtl');
    // List items carry the paragraph direction, which is what places the marker.
    assert.equal(result.list.dir, 'rtl');
    assert.equal(result.list.direction, 'rtl');
    assert.equal(result.table.textAlign, 'center');
    assert.equal(result.quote.direction, 'rtl');
    assert.equal(result.link.direction, 'rtl');
    assert.equal(result.composer.direction, 'rtl');
    assert.equal(result.composer.dir, 'rtl');
    assert.match(result.composer.font, /Vazirmatn/);

    assert.equal(result.code.direction, 'ltr');
    assert.equal(result.code.unicodeBidi, 'isolate');
    assert.match(result.code.font, /monospace/i);
    assert.equal(result.codeWithPersian.direction, 'ltr');
    // Persian inside a code block must not flip the prose next to it.
    assert.equal(result.englishNearCode.dir, 'ltr');
    assert.equal(result.terminal.direction, 'ltr');
    assert.equal(result.terminal.unicodeBidi, 'isolate');
    assert.doesNotMatch(result.terminal.font, /Vazirmatn/);
    assert.equal(result.outside.direction, 'ltr');
    assert.match(result.outside.font, /Arial/);

    // The prompt bubble owns the paragraph direction, so Persian hugs the right.
    assert.equal(result.prompt.dir, 'rtl');
    assert.equal(result.prompt.direction, 'rtl');
    assert.ok(result.promptGaps, 'persian prompt produced line boxes');
    assert.ok(result.promptGaps.rightGap < result.promptGaps.leftGap, `persian prompt starts on the left: ${JSON.stringify(result.promptGaps)}`);
    assert.equal(result.englishPrompt.dir, 'ltr');
    assert.ok(result.englishPromptGaps, 'english prompt produced line boxes');
    assert.ok(result.englishPromptGaps.leftGap < result.englishPromptGaps.rightGap, `english prompt starts on the right: ${JSON.stringify(result.englishPromptGaps)}`);

    // A block that streamed in as English flips once Persian text arrives.
    assert.equal(result.stream.dir, 'ltr');
    await page.locator('#stream').evaluate((node) => { node.textContent = 'پاسخ تدریجی فارسی'; });
    await page.waitForFunction(() => document.querySelector('#stream')?.getAttribute('dir') === 'rtl');
    await page.locator('#stream').evaluate((node) => { node.textContent = 'English answer'; });
    await page.waitForFunction(() => document.querySelector('#stream')?.getAttribute('dir') === 'ltr');

    // A node added after injection is resolved as it appears.
    await page.locator('#dynamic').evaluate((node) => {
      const paragraph = document.createElement('p');
      paragraph.id = 'streamed';
      paragraph.textContent = '• API پاسخ تدریجی';
      node.append(paragraph);
    });
    await page.waitForFunction(() => document.querySelector('#streamed')?.getAttribute('dir') === 'rtl');
  } finally {
    await browser.close();
  }
});

test('DeepSeek Harness attaches only app renderer pages', () => {
  assert.equal(isDeepSeekHarnessPageTarget({ type: 'page', url: 'dsh-app://app/' }), true);
  assert.equal(isDeepSeekHarnessPageTarget({ type: 'page', url: 'dsh-app://app/workspace?tab=1' }), true);
  assert.equal(isDeepSeekHarnessPageTarget({ type: 'page', url: 'about:blank' }), false);
  assert.equal(isDeepSeekHarnessPageTarget({ type: 'page', url: 'https://example.invalid/' }), false);
  assert.equal(isDeepSeekHarnessPageTarget({ type: 'iframe', url: 'dsh-app://app/preview' }), false);
  assert.equal(isDeepSeekHarnessPageTarget({ type: 'worker', url: 'dsh-app://app/worker' }), false);
});
