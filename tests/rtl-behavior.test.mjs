import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { buildCss, INJECT_JS } from '../apps/Qoder/style.mjs';

const zcode = await readFile(new URL('../apps/ZCode/injector.mjs', import.meta.url), 'utf8');
const harness = await readFile(new URL('../apps/DeepSeekHarness/injector.mjs', import.meta.url), 'utf8');
const directionHelper = await readFile(new URL('../apps/rtl-direction.mjs', import.meta.url), 'utf8');
const home = await readFile(new URL('../apps/desktop/src/features/home/Home.tsx', import.meta.url), 'utf8');

test('RTL styles align headings by their text direction and center table content', () => {
  const css = buildCss({ font: false });
  assert.match(css, /:is\(h1,h2,h3,h4,h5,h6\):dir\(rtl\)[^{]*\{[^}]*text-align:\s*right/i);
  assert.match(css, /:is\(td,th\)[^{]*\{[^}]*text-align:\s*center/i);
  assert.match(css, /:is\(td,th\) :is\(h1,h2,h3,h4,h5,h6\):dir\(rtl\)[^{]*\{[^}]*text-align:\s*center/i);
  assert.match(zcode, /DIRECTION_ALIGNMENT_CSS/);
  assert.match(harness, /DIRECTION_ALIGNMENT_CSS/);
});

test('each injector resolves an explicit direction and re-resolves on streamed text', () => {
  assert.doesNotThrow(() => new Function(INJECT_JS));
  // dir="auto" is never written: a descendant using plaintext bidi stops the
  // browser resolving it, which silently leaves Persian blocks left-aligned.
  assert.doesNotMatch(INJECT_JS, /setAttribute\(['"]dir['"],\s*['"]auto['"]\)/);
  assert.match(INJECT_JS, /setAttribute\('dir', next\)/);
  assert.match(INJECT_JS, /setAttribute\(VH_DIR_MARK, next\)/);
  assert.match(INJECT_JS, /characterData: true/);
  assert.match(zcode, /buildDirectionObserverScript/);
  assert.match(harness, /buildDirectionObserverScript/);
  assert.match(directionHelper, /new MutationObserver/);
  // Any RTL letter anywhere makes the block RTL, not just the first strong one.
  assert.match(directionHelper, /VH_DIR_RTL\.test\(node\.data\)\) return 'rtl'/);
});

test('launch controls and shared context apply the shared fail-closed policy', async () => {
  const controls = await readFile(new URL('../apps/desktop/src/components/LaunchControls.tsx', import.meta.url), 'utf8');
  const context = await readFile(new URL('../apps/desktop/src/app/tool-context.tsx', import.meta.url), 'utf8');
  const card = await readFile(new URL('../apps/desktop/src/components/InstalledAppCard.tsx', import.meta.url), 'utf8');
  assert.match(home, /<InstalledAppCard\b/);
  assert.match(card, /<LaunchControls\b/);
  assert.match(controls, /launchBlocked/);
  assert.match(controls, /disabled=\{focusRunning \? busy \|\| focusing : normalBlocked\}/);
  assert.match(controls, /const focusRunning = state\?\.phase === 'running' && !repeatCli/);
  assert.match(context, /ipc\.launchState/);
  assert.match(context, /launchBlocked/);
});


test('Antigravity bundles Vazirmatn for chat content', async () => {
  const { CSS_TEXT } = await import('../apps/Antigravity/style.mjs');
  assert.match(CSS_TEXT, /font-family:\s*'Vazirmatn'/);
  await readFile(new URL('../apps/Antigravity/assets/Vazirmatn-Regular.woff2', import.meta.url));
  await readFile(new URL('../apps/Antigravity/assets/Vazirmatn-Bold.woff2', import.meta.url));
});

test('ZCode supplies local Persian font files', async () => {
  assert.match(zcode, /Vazirmatn-Regular\.woff2/);
  assert.match(zcode, /font-family:\s*'Vazirmatn'/);
  await readFile(new URL('../apps/ZCode/assets/Vazirmatn-Regular.woff2', import.meta.url));
  await readFile(new URL('../apps/ZCode/assets/Vazirmatn-Bold.woff2', import.meta.url));
});
