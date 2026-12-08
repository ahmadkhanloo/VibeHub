import assert from 'node:assert/strict';
import test from 'node:test';
import { CSS_TEXT, injectSource } from '../apps/Cursor/style.mjs';
import { isCursorPageTarget } from '../apps/Cursor/cdp-targets.mjs';

test('Cursor RTL scopes chat direction and protects code/editor surfaces', () => {
  assert.match(CSS_TEXT, /unicode-bidi:\s*isolate/);
  assert.match(CSS_TEXT, /\.monaco-editor/);
  assert.match(CSS_TEXT, /\.xterm/);
  assert.doesNotMatch(CSS_TEXT, /\.monaco-editor\s*\{/);
  assert.match(injectSource(), /setAttribute\('dir', direction\)/);
  assert.doesNotMatch(injectSource(), /dir\\?=\\?['"]auto/);
});

test('Cursor target guard accepts only its Electron workbench page', () => {
  assert.equal(isCursorPageTarget({ type: 'page', url: 'vscode-file://vscode-app/c:/Cursor/resources/app/out/vs/workbench/workbench.html' }), true);
  assert.equal(isCursorPageTarget({ type: 'page', url: 'file:///c:/Cursor/resources/app/out/vs/workbench/workbench.html' }), true);
  assert.equal(isCursorPageTarget({ type: 'page', url: 'https://cursor.com/' }), false);
  assert.equal(isCursorPageTarget({ type: 'iframe', url: 'vscode-file://vscode-app/c:/Cursor/resources/app/out/vs/workbench/workbench.html' }), false);
});
