import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {validateReader,inventory} from '../packages/core/src/reader.ts';

const root='content/learning/book/';
const read=name=>readFileSync(root+name,'utf8').replace(/\r\n/g,'\n');
const index=JSON.parse(read('index.json'));
const files=Object.fromEntries(Object.keys(index.locales).flatMap(lang=>
  readdirSync(root+lang).map(name=>[lang+'/'+name,read(lang+'/'+name)])));

test('six project sessions close chapters in the current lesson order',()=>{
  const {index:{locales:{fa}}}=validateReader({index,files});
  assert.equal(fa.chapters.length,6);
  assert.deepEqual(fa.chapters.flatMap(c=>c.ids).filter(id=>!id.startsWith('cards-session-')),[
    'ai-introduction','programming-basics','first-project','cli-basics','desktop-agent-basics','files-and-data',
    'python-project-layout','design-basics','testing-basics','clean-code',
    'git-first-commit','git-agent-github','skill-basics','scientific-visualization','config-deploy','release-basics'
  ]);
  fa.chapters.forEach((c,i)=>assert.equal(c.ids.at(-1),'cards-session-'+(i+1)));
  const sequence=fa.chapters.flatMap(c=>c.ids);
  const workshop = sequence.indexOf('cards-session-5');
  assert.deepEqual(sequence.slice(workshop-2,workshop+3),
    ['skill-basics','scientific-visualization','cards-session-5','config-deploy','release-basics']);
  assert.doesNotMatch(files['fa/desktop-agent-basics.md'],/شروع با VibeHub/);
  assert.equal(index.aliases['files-and-projects'],'desktop-agent-basics');
});

test('reject incomplete, unsafe and incompatible updates',()=>{
  const key='fa/desktop-agent-basics.md';
  for(const suffix of ['::file|missing.txt|file','::unknown|x','~~~bash\necho test\n~~~'])
    assert.throws(()=>validateReader({index,files:{...files,[key]:files[key]+'\n'+suffix}}));
  assert.throws(()=>validateReader({index,files:{...files,[key]:files[key]+'\n::flow|budget.json','fa/budget.json':'[]'}}));
  assert.throws(()=>validateReader({index:{...index,engine:2},files}));
  assert.throws(()=>inventory.parse({index,hashes:{'../file.md':'a'.repeat(64)}}));
});
test('both gaze schedules share the 120 published trial indices',()=>{
  const [, ...rows]=files['fa/inputs.csv'].trim().split('\n');
  assert.equal(rows.length,120);
  rows.forEach((line,i)=>{
    const [trial,card,a,b,blue,green]=line.split(',').map(Number);
    assert.equal(trial,i+1);
    assert.ok([card,a,b].every(v=>v===0||v===1));
    assert.ok(blue>0&&green>0);
  });
});
