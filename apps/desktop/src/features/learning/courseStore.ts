import {courseSchema,type CoursePack} from '@core';
import data from '../../../../../content/learning/course.json';
import {refreshReader} from './readerStore';
export const bundled=courseSchema.parse(data);
const key='vh.course.1';
export function parsePack(raw:string){
  if(raw.length>2000000)throw Error('Course size');
  const pack=courseSchema.parse(JSON.parse(raw));
  if(pack.version<9)throw Error('Legacy course layout');
  for(const tool of bundled.tools)if(!pack.tools.some(t=>t.id===tool.id))throw Error(tool.id);
  const lessons=pack.levels.flatMap(l=>l.lessons);
  const base=bundled.levels.flatMap(l=>l.lessons);
  for(const old of base){
    const current=lessons.find(l=>l.id===old.id);
    if(old.practice&&!current?.practice)throw Error('Missing practice '+old.id);
    for(const key of old.includes??[])if(!lessons.some(l=>l.includes?.includes(key)))throw Error('Missing topic '+key);
  }
  for(const old of base)if(!lessons.some(l=>l.id===old.id && (!old.body||l.body) && (!old.workshop||l.workshop)))throw Error(old.id);
  for(const l of lessons)if(!l.body&&!base.some(b=>b.id===l.id))throw Error(l.id);
  return pack;
}
export function localCourse(){
  for(const suffix of ['', '.previous']){
    try{
      const cached=parsePack(localStorage.getItem(key+suffix)??'');
      if(cached.version>=bundled.version)return cached;
    }catch{/* Try the last working package. */}
  }
  return bundled;
}
export const courseChanged='vh-course-changed';
let pending:Promise<CoursePack>|undefined;
let checkedAt=0;
export function syncCourse(background=false){
  if(pending)return pending;
  if(background && Date.now()-checkedAt<15*60000)return Promise.resolve(localCourse());
  pending=Promise.all([download(),refreshReader()]).then(([pack])=>{checkedAt=Date.now();return pack}).finally(()=>{pending=undefined});
  return pending;
}
async function download(){
  const response=await fetch('https://ahmadkhanloo.github.io/VibeHub/feed/learning/course.json',{cache:'no-cache',signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!response.ok)throw Error('Course HTTP '+response.status);
  const raw=await response.text();
  if(raw.length>2000000)throw Error('Course size');
  const current=localCourse();
  const version=JSON.parse(raw)?.version;
  if(Number.isInteger(version)&&version<=current.version)return current;
  const pack=parsePack(raw);
  localStorage.setItem(key+'.previous',JSON.stringify(current));
  localStorage.setItem(key,JSON.stringify(pack));
  window.dispatchEvent(new Event(courseChanged));
  return pack;
}
