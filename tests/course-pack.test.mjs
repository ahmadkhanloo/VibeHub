import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {courseSchema,translationGaps} from '../packages/core/src/course.ts';
const pack=JSON.parse(readFileSync('content/learning/course.json','utf8'));
test('shared course and coaching coverage',()=>{
 const lessons=courseSchema.parse(pack).levels.flatMap(level=>level.lessons);
 assert.ok(lessons.length>=24);
 assert.ok(lessons.filter(l=>l.blocks.some(b=>b.type==='prompt-coach')).length>=23);
});
for(const [name,mutate] of Object.entries({
 duplicate:l=>l.push(l[0]),
 untranslated:l=>delete l[0].title.zh,
 mixed:l=>l[0].body.en='فارسی',
 executable:l=>l[0].blocks.push({type:'script'}),
 answer:l=>l[0].blocks.push({type:'quiz',text:l[0].title,choices:[l[0].title,l[0].body],answer:10}),
 image:l=>l[0].blocks.push({type:'image',src:'https://example.org/a.png',text:l[0].title})
}))test('reject '+name,()=>{
 const copy=structuredClone(pack);
 mutate(copy.levels[0].lessons);
 assert.equal(courseSchema.safeParse(copy).success,false);
});

test('detect stale translations after reordering',()=>{
 const draft=structuredClone(pack);
 draft.levels.reverse();
 assert.deepEqual(translationGaps(pack,draft),[]);
 draft.levels.at(-1).lessons[0].body.fa+=' متن';
 assert.match(translationGaps(pack,draft)[0],/llm-zero.body/);
});
test('reject invalid simulation intervals and lost media',()=>{
 const copy=structuredClone(pack);
 copy.scenarios[0].min=5;
 assert.equal(courseSchema.safeParse(copy).success,false);
 copy.scenarios=pack.scenarios;
 const lesson=copy.levels.flatMap(l=>l.lessons).find(l=>l.workshop?.en.includes('!['));
 lesson.workshop.en=lesson.workshop.en.replace(/!\[.*?\]\([^)]+\)/,'');
 assert.equal(courseSchema.safeParse(copy).success,false);
});

test('workshop sources match the Persian catalog and retain all three languages',()=>{
 const catalog=JSON.parse(readFileSync('content/learning/index.json','utf8')).articles;
 const lessons=pack.levels.flatMap(level=>level.lessons);
 const workshops=lessons.filter(l=>l.workshop);
 assert.ok(workshops.length>=17);
 for(const lesson of workshops){
   const source=catalog.find(a=>a.id===lesson.id);
   if(!source)continue;
   const fa=readFileSync(source.contentPath+'/fa.md','utf8').replaceAll('\r\n','\n').trim();
   assert.equal(lesson.workshop.fa.trim()===fa,true,lesson.id);
   for(const lang of ['en','zh']){
     assert.equal(lesson.workshop[lang].split('\n').length,fa.split('\n').length,lesson.id+' '+lang);
   }
 }
});
