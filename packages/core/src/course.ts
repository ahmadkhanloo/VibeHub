import { z } from 'zod';

const line = z.string().trim().min(1).max(16000);
const translated = z.object({
  fa: line, en: line.regex(/^[^\u0600-\u06ff\u4e00-\u9fff]*$/),
  zh: line.regex(/^[^\u0600-\u06ff]*$/),
}).strict();
const message=z.object({fa:z.string().min(1).max(16000),en:z.string().max(16000).regex(/^[^\u0600-\u06ff\u4e00-\u9fff]+$/),zh:z.string().max(16000).regex(/^[^\u0600-\u06ff]+$/)}).strict();
const id = z.string().regex(/^[a-z][a-z0-9-]{0,79}$/);
const resource = z.string().url().max(512).regex(/^https:\/\//).optional();
const block = z.discriminatedUnion('type', [
  z.object({type:z.enum(['quiz','scenario']), text:translated, choices:z.array(translated).min(2).max(10), answer:z.number().int().nonnegative(), feedback:translated}).strict(),
  z.object({type:z.enum(['stepper','checklist','flowchart','interactive-diagram']),text:translated, items:z.array(translated).min(1).max(50)}).strict(),
  z.object({type:z.enum(['comparison','before-after','flashcard','glossary']),text:translated,detail:translated}).strict(),
  z.object({type:z.enum(['markdown','prompt-coach']),text:translated}).strict(),
  z.object({type:z.enum(['image','annotated-image']),text:translated,src:z.string().max(500000).regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/), notes:z.array(translated).optional()}).strict(),
  z.object({type:z.literal('table'),text:translated,rows:z.array(z.array(translated).length(3)).min(2).max(50)}).strict(),
  z.object({type:z.literal('calculator'),text:translated,rate:z.number().positive()}).strict(),
]);
export const courseSchema=z.object({
  engine:z.literal(1),version:z.number().int().positive(),
  tools:z.array(z.object({
    id,docs:resource,download:resource,name:translated,task:translated,input:translated,output:translated,
    optional:z.boolean(),lessons:z.array(id).min(1)
  }).strict()).max(200).default([]),
  messages:z.record(z.string().regex(/^[a-zA-Z]+_[0-9]+$/),message),
  scenarios:z.array(z.object({
    q:id.or(z.string().regex(/^[A-Za-z]+_\d+$/)), why:z.string().min(1),
    model:z.number().int().min(0).max(2),tool:z.number().int().min(0).max(1),
    evidence:z.number().int().min(0).max(2), min:z.number().int().min(0).max(5),max:z.number().int().min(0).max(5)
  }).strict()).min(1).max(100),
  icons:z.record(z.string().max(80),z.string().max(500000).regex(/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/)),
  families:z.array(z.tuple([line,z.array(line).length(4)])).length(2),
  models:z.array(z.array(z.string().min(1).max(160)).length(9)).min(1).max(200),
  levels:z.array(z.object({id,title:translated,lessons:z.array(z.object({
    heading:translated.optional(),
    includes:z.array(id).max(20).optional(),
    related:z.array(id).max(20).optional(),
    practice:z.object({steps:z.array(translated).min(2).max(12),check:translated}).strict().optional(),
    id, workshop:translated.optional(), title:translated.optional(), body:translated.optional(), blocks:z.array(block).max(100)
  }).strict()).min(1)}).strict()).min(1)
}).strict().superRefine((pack,ctx)=>{
  const ids=new Set<string>();
  const fail=(message:string)=>ctx.addIssue({code:'custom',message});
  for(const [group,count] of Object.entries({AiCourse:157,Coach:118,ModelChoice:103,coaching:182,SessionPart:102,Sketch:105,DataLab:40,key:6,CourseFigure:31,CoursePractice:79})){
    for(let i=1;i<=count;i++)if(!pack.messages[group+'_'+i])fail('Missing '+group+'_'+i);
  }
  // Publication compares the new feed with packs from before tool exercises.
  if(pack.version>=8 || pack.tools.length){
    if(!pack.tools.length)fail('Missing tools');
    for(let i=0;i<47;i++)if(!pack.messages['Lab_'+i])fail('Missing Lab_'+i);
  }
  const lessons=new Set(pack.levels.flatMap(level=>level.lessons.map(l=>l.id)));
  if(pack.version>=9){
    for(let i=0;i<17;i++)if(!pack.messages['Path_'+i])fail('Missing Path_'+i);
    const folded=new Set<string>();
    const all=pack.levels.flatMap(level=>level.lessons);
    for(const entry of all){
      for(const key of entry.includes??[]){
        if(folded.has(key)||key==='llm-zero'||key.startsWith('cards-session-'))fail('Invalid topic '+key);
        folded.add(key);
      }
    }
    for(const entry of all){
      if(folded.has(entry.id)&&entry.includes?.length)fail('Nested topics '+entry.id);
      for(const key of entry.related??[])if(!lessons.has(key)||folded.has(key)||key.startsWith('cards-session-'))fail('Invalid related lesson '+key);
    }
  }
  const tools=new Set<string>();
  for(const tool of pack.tools){
    if(tools.has(tool.id)||tool.lessons.some(key=>!lessons.has(key)))fail('Invalid tool '+tool.id);
    tools.add(tool.id);
  }
  for(const s of pack.scenarios){
    if(s.min>s.max || !Object.hasOwn(pack.messages,s.q) || !Object.hasOwn(pack.messages,s.why))fail('Invalid simulation '+s.q);
  }
  for(const row of pack.models){
    if(!Object.hasOwn(pack.icons,row[0]!))fail('Missing logo '+row[0]);
    if(!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._:-]+$/.test(row[3]!))fail('Invalid model identifier');
    for(const field of row)if(field.startsWith('@')&&!pack.messages[field.slice(1)])fail('Missing '+field);
  }
  for(const level of pack.levels){
    for(const entry of [level,...level.lessons]){
      if(ids.has(entry.id))fail('Duplicate '+entry.id);
      ids.add(entry.id);
    }
    for(const lesson of level.lessons){
      for(const source of [lesson.workshop,lesson.body]){
        if(!source)continue;
        const structure=(s:string)=>JSON.stringify([s.match(/^#{1,6} /gm),s.match(/\]\([^)]+\)/g),s.match(/~~~vh-[a-z]+\s+[^\n]+/g)]);
        for(const target of [source.en,source.zh])if(structure(source.fa)!==structure(target))fail('Translation structure '+lesson.id);
      }
      if(!!lesson.title!==!!lesson.body)fail('Incomplete lesson '+lesson.id);
      for(const b of lesson.blocks)if('answer' in b && b.answer>=b.choices.length)fail('Invalid answer '+lesson.id);
    }
  }
  if(pack.levels[0]?.lessons[0]?.id!=='llm-zero')fail('Missing introductory lesson');
});
export type CoursePack=z.infer<typeof courseSchema>;

// Compare stable IDs even if an editor rearranged lessons or chapters.
export function translationGaps(base:CoursePack,next:CoursePack){
  const gaps:string[]=[];
  function compare(old:unknown,value:unknown,path:string){
    if(!value||!old||typeof value!=='object'||typeof old!=='object')return;
    if(Array.isArray(value)&&Array.isArray(old)){
      value.forEach((item,i)=>{
        const id=item?.id;
        compare(id?old.find(x=>x.id===id):old[i],item,path+'.'+(id??i));
      });
      return;
    }
    const before=old as Record<string,unknown>,after=value as Record<string,unknown>;
    if(typeof after.fa==='string'&&typeof before.fa==='string'){
      if(after.fa!==before.fa&&(after.en===before.en||after.zh===before.zh))gaps.push(path);
      return;
    }
    for(const [key,item] of Object.entries(after))compare(before[key],item,path+'.'+key);
  }
  compare(base,next,'course');
  return gaps;
}
