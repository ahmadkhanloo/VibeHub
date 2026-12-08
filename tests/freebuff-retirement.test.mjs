import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCatalog} from '../packages/catalog/src/index.ts';
import {readFile} from 'node:fs/promises';
test('old feeds cannot reintroduce the retired Freebuff CLI', async()=>{
 const app=JSON.parse(await readFile(new URL('../content/apps/freebuff-desktop.json',import.meta.url),'utf8'));
 app.id='freebuff'; app.kind='cli_agent';
 assert.equal(loadCatalog({apps:[app],providers:[],offers:[]}).apps.length,0);
});
