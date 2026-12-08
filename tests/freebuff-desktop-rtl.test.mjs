import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';

const desktopUrl = new URL('../content/apps/freebuff-desktop.json', import.meta.url);

test('Freebuff Desktop has a desktop catalog identity', async () => {
  const desktop = JSON.parse(await readFile(desktopUrl, 'utf8'));
  assert.equal(desktop.id, 'freebuff-desktop');
  assert.equal(desktop.name, 'Freebuff Desktop');
  assert.equal(desktop.kind, 'desktop_agent');
  assert.deepEqual(desktop.platforms, ['windows', 'linux', 'macos']);
});

test('without renderer evidence, Desktop stays RTL-unavailable and gets no guessed adapter', async () => {
  const desktop = JSON.parse(await readFile(desktopUrl, 'utf8'));
  assert.equal(desktop.capabilities.rtl, 'unsupported');
  await assert.rejects(access(new URL('../apps/FreebuffDesktop', import.meta.url)));
});
