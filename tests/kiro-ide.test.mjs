import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCatalog} from '../packages/catalog/src/index.ts';
import {APP_IDS} from '../packages/core/src/index.ts';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('Kiro IDE is a catalog app with bilingual CLI instructions',async()=>{
 const app=JSON.parse(await read('content/apps/kiro-ide.json'));
 assert.equal(loadCatalog({apps:[app],providers:[],offers:[]}).apps[0].kind,'desktop_ide');
 assert.ok(APP_IDS.includes('kiro-ide'));
 for(const lang of ['fa','en']) {
  assert.match(await read(`docs/tutorials/kiro-ide/${lang}.md`),/kiro-cli/);
  assert.match(await read(`docs/tutorials/antigravity-ide/${lang}.md`),/agy/);
 }
});
