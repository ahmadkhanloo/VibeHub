import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadCatalog, filterApps } from '../packages/catalog/src/index.ts';
import { APP_IDS } from '../packages/core/src/index.ts';
const read = p => readFile(new URL('../' + p, import.meta.url), 'utf8');
test('KiroCrew CLI and Kilo Desktop are discoverable with setup guides', async () => {
  const records = await Promise.all(['kirocrew','kilo-desktop'].map(id => read(`content/apps/${id}.json`).then(JSON.parse)));
  const catalog = loadCatalog({apps:records,providers:[],offers:[]});
  assert.deepEqual(filterApps(catalog, {guiCli:'cli'}).map(x=>x.id), ['kirocrew']);
  assert.deepEqual(filterApps(catalog, {guiCli:'gui'}).map(x=>x.id), ['kilo-desktop']);
  for (const id of ['kirocrew','kilo-desktop']) {
    assert.ok(APP_IDS.includes(id));
    for (const lang of ['fa','en']) assert.match(await read(`docs/tutorials/${id}/${lang}.md`), /https:\/\//);
  }
  for (const lang of ['fa','en']) assert.match(await read(`docs/tutorials/kirocrew/${lang}.md`), /kirocrew\.cmd.*token/);
});
