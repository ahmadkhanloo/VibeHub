import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from '@playwright/test';
import { CSS_TEXT, INJECT_JS, STYLE_ID } from '../apps/Qoder/style.mjs';

test('Qoder resolves message surfaces explicitly, keeps code LTR and re-resolves streamed text', async () => {
  assert.equal(STYLE_ID, 'qoder-rtl-fix-v5');
  assert.match(CSS_TEXT, /\[dir\]\{unicode-bidi:isolate!important\}/);
  assert.match(CSS_TEXT, /\[data-vh-dir="rtl"\]\{direction:rtl!important\}/);
  assert.match(CSS_TEXT, /\[data-vh-dir="ltr"\]\{direction:ltr!important\}/);
  // Every guarded surface keeps its own direction instead of inheriting a resolved one.
  assert.match(CSS_TEXT, /direction:ltr!important;unicode-bidi:isolate!important/);
  assert.match(INJECT_JS, /characterData: true/);
  assert.doesNotMatch(INJECT_JS, /setAttribute\('dir', 'auto'\)/);
  assert.doesNotThrow(() => new Function(INJECT_JS));

  const browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
      body{font:16px Arial,sans-serif;direction:ltr}
      pre,code{font-family:Consolas,monospace}
    </style></head><body>
      <div class="message-x" id="container">
        <p id="lead">API را بررسی کن</p>
        <p id="bullet">• API سلام</p>
        <p id="note">Note: این را اصلاح کن</p>
        <p id="en">English API 123</p>
        <h2 id="heading">پلن Codex</h2>
        <pre id="pre"><code id="code">// سلام در کد</code></pre>
      </div>
      <div class="markdown-y" id="leaf">متن فارسی در ظرف بدون بلاک</div>
      <div class="loop-rich-editor" contenteditable="true" role="textbox" id="composer">سلام API</div>
      <div class="monaco-editor"><p id="editor">کد ویرایشگر</p></div>
    </body></html>`);

    await page.evaluate((source) => { (0, eval)(source); (0, eval)(source); }, INJECT_JS);

    const result = await page.evaluate((styleId) => {
      const get = (selector) => {
        const element = document.querySelector(selector);
        const style = getComputedStyle(element);
        return {
          direction: style.direction,
          unicodeBidi: style.unicodeBidi,
          textAlign: style.textAlign,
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
        styleCount: document.querySelectorAll(`#${styleId}`).length,
        observerCount: Number(Boolean(window['qoder-rtl-direction-v1'])),
        container: get('#container'),
        lead: get('#lead'),
        bullet: get('#bullet'),
        note: get('#note'),
        en: get('#en'),
        heading: get('#heading'),
        pre: get('#pre'),
        code: get('#code'),
        leaf: get('#leaf'),
        composer: get('#composer'),
        editor: get('#editor'),
        leadGaps: lineGaps('#lead'),
        bulletGaps: lineGaps('#bullet'),
        noteGaps: lineGaps('#note'),
        enGaps: lineGaps('#en'),
      };
    }, STYLE_ID);

    assert.equal(result.styleCount, 1);
    assert.equal(result.observerCount, 1);

    // A container that holds block children stays unresolved, so each paragraph
    // keeps its own direction and the code inside it is never handed RTL.
    assert.equal(result.container.dir, null);
    assert.equal(result.container.mark, null);

    for (const name of ['lead', 'bullet', 'note']) {
      assert.equal(result[name].dir, 'rtl', `${name} dir`);
      assert.equal(result[name].direction, 'rtl', `${name} direction`);
      assert.equal(result[name].mark, 'rtl', `${name} marker`);
      assert.equal(result[name].unicodeBidi, 'isolate', `${name} bidi`);
    }
    for (const name of ['leadGaps', 'bulletGaps', 'noteGaps']) {
      assert.ok(result[name], `${name} produced line boxes`);
      assert.ok(result[name].rightGap < result[name].leftGap, `${name} starts on the left: ${JSON.stringify(result[name])}`);
    }

    assert.equal(result.en.dir, 'ltr');
    assert.equal(result.en.direction, 'ltr');
    assert.ok(result.enGaps.leftGap < result.enGaps.rightGap, `english block starts on the right: ${JSON.stringify(result.enGaps)}`);

    assert.equal(result.heading.dir, 'rtl');
    assert.equal(result.heading.textAlign, 'right');

    // A leaf container with no block children is resolved on its own.
    assert.equal(result.leaf.dir, 'rtl');
    assert.equal(result.leaf.direction, 'rtl');

    assert.equal(result.composer.dir, 'rtl');
    assert.equal(result.composer.direction, 'rtl');

    assert.equal(result.pre.direction, 'ltr');
    assert.equal(result.code.direction, 'ltr');
    assert.equal(result.code.unicodeBidi, 'isolate');
    assert.equal(result.code.dir, null);
    assert.equal(result.editor.direction, 'ltr');
    assert.equal(result.editor.dir, null);

    // An English block that streams in Persian flips, and back.
    await page.locator('#en').evaluate((node) => { node.textContent = 'Fix this خطا'; });
    await page.waitForFunction(() => document.querySelector('#en')?.getAttribute('dir') === 'rtl');
    await page.locator('#en').evaluate((node) => { node.textContent = 'English API 123'; });
    await page.waitForFunction(() => document.querySelector('#en')?.getAttribute('dir') === 'ltr');
  } finally {
    await browser.close();
  }
});
