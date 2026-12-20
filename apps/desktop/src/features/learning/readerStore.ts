import {readerIndex,inventory,validateReader,type Reader,type CoursePack} from '@core';
import {useMemo,useSyncExternalStore} from 'react';
import index from '../../../../../content/learning/book/index.json';
import type {ContentLanguage} from '@/lib/content-language';

const raw=import.meta.glob<string>('../../../../../content/learning/book/*/*.{md,csv,txt,json,image}',{query:'?raw',import:'default',eager:true});
const bundled=validateReader({index:readerIndex.parse(index),files:Object.fromEntries(
  Object.entries(raw).map(([name,value])=>[name.split('/').slice(-2).join('/'),value.replace(/\r\n/g,'\n')])
)});
const root='https://ahmadkhanloo.github.io/VibeHub/feed/learning/book/';
let current=bundled;
const listeners=new Set<()=>void>();
function subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn)}}
function activate(book:Reader){
  if(book.index.version<=current.index.version)return;
  current=book;
  listeners.forEach(fn=>fn());
}

// Keep the previous complete edition. Never expose a partially fetched chapter.
async function snapshots(write?:Reader){
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('vibehub.reader',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('books');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  try{
    return await new Promise<Reader[]>((resolve,reject)=>{
      const tx=db.transaction('books',write?'readwrite':'readonly');
      const store=tx.objectStore('books');
      const old=store.getAll();
      if(write){
        store.put(current,1);
        store.put(write,0);
      }
      tx.oncomplete=()=>resolve(old.result);
      tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close()}
}
const ready=snapshots().then(books=>{
  for(const entry of books){
    try{activate(validateReader(entry))}catch{/* incomplete or incompatible cache */}
  }
}).catch(()=>{/* Offline bundle also works without persistent storage. */});
async function digest(text:string){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
async function fetchText(path:string){
  const r=await fetch(root+path,{cache:'no-cache',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(path==='manifest.json'&&r.status===404)return '';
  if(!r.ok)throw Error('Book HTTP '+r.status);
  const text=await r.text();
  if(text.length>1600000)throw Error('Book file size');
  return text.replace(/\r\n/g,'\n');
}
async function download(){
  await ready;
  const manifest=await fetchText('manifest.json');
  if(!manifest)return;
  const {index,hashes}=inventory.parse(JSON.parse(manifest));
  if(index.version<=current.index.version)return;
  const queue=Object.entries(hashes);
  if(queue.length>1000)throw Error('Book files');
  const files:Record<string,string>={};
  let size=0;
  async function worker(){
    while(queue.length){
      const [key,hash]=queue.pop()!;
      const local=current.files[key];
      const data=local&&await digest(local)===hash?local:await fetchText(key);
      size+=data.length;
      if(size>16000000||await digest(data)!==hash)throw Error('Invalid book file '+key);
      files[key]=data;
    }
  }
  await Promise.all(Array.from({length:4},worker));
  const next=validateReader({index,files});
  await snapshots(next);
  activate(next);
}
let pending:Promise<void>|undefined;
export function refreshReader(){
  return pending??=download().finally(()=>{pending=undefined});
}
export function useReader(lang:ContentLanguage){
  const book=useSyncExternalStore(subscribe,()=>current);
  return useMemo(()=>{
    // Studio authors can preview course.json in a separate development tab.
    if(import.meta.env.DEV && sessionStorage.getItem('vh.studio.source')==='course.json')return null;
    const locale=book.index.locales[lang];
    if(!locale)return null;
    const field=(s:string)=>({fa:s,en:s,zh:s});
    const pages=new Map<string,{title:string;summary:string;body:string;position:number}>();
    let number=0;
    const levels:CoursePack['levels']=locale.chapters.map(({title,ids},i)=>({
      id:'chapter-'+(i+1),title:field(title),lessons:ids.map(id=>{
        const [heading,summary,...rest]=book.files[lang+'/'+id+'.md']!.split('\n');
        const body=rest.join('\n').trim();
        const position=id==='ai-introduction'?0:id.startsWith('cards-session-')?i+1:++number;
        pages.set(id,{title:heading!.slice(2),summary:summary!,body,position});
        return {id,title:field(heading!.slice(2)),body:field(body),blocks:[]};
      })
    }));
    return {...book,locale,lang,pages,levels,total:number};
  },[lang,book]);
}
export type Edition=NonNullable<ReturnType<typeof useReader>>;
