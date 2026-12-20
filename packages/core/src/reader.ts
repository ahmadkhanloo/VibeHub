import {z} from 'zod';

const id=z.string().regex(/^[a-z][a-z0-9-]{0,69}$/);
const line=z.string().trim().min(1).max(200);
const locale=z.object({
  updated:line,
  chapters:z.array(z.object({title:line,ids:z.array(id).min(1)}).strict()).min(1)
}).strict();
export const readerIndex=z.object({
  engine:z.literal(1), version:z.number().int().positive(),
  locales:z.object({fa:locale,en:locale.optional(),zh:locale.optional()}).strict(),
  aliases:z.record(id,id),credit:z.record(id,z.array(id)),
  revisions:z.record(id,z.number().int().positive()).default({}),
}).strict().superRefine((value,ctx)=>{
  const ids=value.locales.fa.chapters.flatMap(c=>c.ids);
  if(ids.length>300 || new Set(ids).size!==ids.length ||
    Object.entries(value.aliases).some(([a,b])=>ids.includes(a)||!ids.includes(b)) ||
    Object.values(value.locales).some(l=>l && JSON.stringify(l.chapters.map(c=>c.ids))!==JSON.stringify(value.locales.fa.chapters.map(c=>c.ids))))
    ctx.addIssue({code:'custom',message:'Invalid book structure'});
});
export const fileName=z.string().regex(/^(fa|en|zh)\/[a-z][a-z0-9-]{0,69}\.(md|csv|txt|image|json)$/);
export const inventory=z.object({index:readerIndex,hashes:z.record(fileName,z.string().regex(/^[a-f0-9]{64}$/))}).strict();
export type ReaderIndex=z.infer<typeof readerIndex>;
export type Reader={index:ReaderIndex;files:Record<string,string>};
export const budgetLabels=z.array(line).length(16);
export function validateReader(input:Reader):Reader{
  const index=readerIndex.parse(input.index);
  const files=z.record(fileName,z.string().min(1).max(1600000)).parse(input.files);
  if(Object.values(files).reduce((sum,f)=>sum+f.length,0)>16000000)throw Error('Book size');
  for(const [name,data] of Object.entries(files)){
    if(name.endsWith('.image')&&!/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(data.trim()))throw Error(name);
    if(name.endsWith('.md')&&(!/^# .+\n[^\n]+\n\n\S/.test(data)|| /^(?:~~~|\x60{3})(?:bash|powershell|pwsh|ps1|sh|vh-)/mi.test(data)))throw Error(name);
  }
  for(const [lang,loc] of Object.entries(index.locales)){
    for(const key of loc!.chapters.flatMap(c=>c.ids)){
      const body=files[lang+'/'+key+'.md'];
      if(!body)throw Error('Missing lesson '+key);
      for(const row of body.split('\n').filter(l=>l.startsWith('::'))){
        const [type,arg,...rest]=row.slice(2).split('|');
        const asset=files[lang+'/'+arg];
        if(type==='flow'&&arg?.endsWith('.json')&&asset){budgetLabels.parse(JSON.parse(asset));continue}
        if(type==='path'&&arg&&rest.length&&rest.every(Boolean))continue;
        if(type==='file'&&asset&&/\.(csv|txt|json)$/.test(arg!)&&rest[0])continue;
        if(type==='image'&&asset&&arg?.endsWith('.image')&&rest[0])continue;
        if(type==='figure'&&/^[123]$/.test(arg!)&&rest[0])continue;
        if(type==='survey'&&arg)continue;
        throw Error('Invalid lesson component '+key);
      }
    }
  }
  return {index,files};
}
