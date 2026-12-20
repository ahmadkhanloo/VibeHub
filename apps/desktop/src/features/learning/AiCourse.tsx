import { useState } from 'react';
import { openUrl } from '@tauri-apps/plugin-opener';

import './ai-course.css';
import { Coach } from './Coach';
import { getCoaching } from './coaching';
import {useMemo} from 'react';
import {type CourseText} from './CourseText';

function createAiCourse({msg}:CourseText){
const coaching=getCoaching(msg);

const checkedAt = '2026-12-19';
const zero = 'llm-zero';
const localGuides = [
  [zero,msg('AiCourse_1'),msg('AiCourse_2'),'https://developers.google.com/machine-learning/crash-course/llm/overview'],
].map(([id,title,summary,sourceUrl],order)=>({
  id:id!,title:{fa:title!,en:title!,zh:title!},summary:{fa:summary!,en:summary!,zh:summary!},body:{fa:summary!,en:summary!},sourceUrl:sourceUrl!,checkedAt,order,category:id===zero?'start':'applications',kind:'guide' as const
}));

function Site({url,label}:{url:string;label:string}){
 const [failed,setFailed]=useState(false);
 return <><button type="button" className="vh-link" onClick={()=>void openUrl(url).catch(()=>setFailed(true))}>{label} ↗</button>{failed && <bdi dir="ltr">{url}</bdi>}</>;
}

function Quiz({question,options,answer,why}:{question:string;options:string[];answer:number;why:string}){
 const [pick,set]=useState<number>();
 return <fieldset><legend>{question}</legend>{options.map((option,i)=><button type="button" key={option} aria-pressed={pick===i} onClick={()=>set(i)}>{option}</button>)}
 <div role="status">{pick!==undefined && <p>{pick===answer?msg('AiCourse_5'):msg('AiCourse_6')}{why}</p>}</div></fieldset>
}

const chats=[
 {name:'DeepSeek Chat',url:'https://chat.deepseek.com/',image:'deepseek.com',hint:msg('AiCourse_73')},
 {name:'Z.ai',url:'https://chat.z.ai/',image:'z.ai',hint:msg('AiCourse_74')}
];
function ChatStart(){
 const [index,select]=useState(0);
 const chat=chats[index]!;
 return <>
 <p>{msg('AiCourse_75')}</p>
 {chats.map((c,i)=><button key={c.name} aria-pressed={i===index} onClick={()=>select(i)}>{c.name}</button>)}
 <figure><img loading="lazy" src={'/tutorials/'+chat.image+'.png'} alt={chat.hint}/><figcaption>{chat.hint}</figcaption></figure>
 <Site url={chat.url} label={msg('AiCourse_76')+chat.name}/>
 <p>{msg('AiCourse_77')}</p>
 <h3>{msg('AiCourse_78')}</h3>
 <p>{msg('AiCourse_79')}</p>
 <div className="ai-output" style={{userSelect:'text'}}>{msg('AiCourse_80')}</div>
 <details><summary>{msg('AiCourse_81')}</summary>
 <p>{msg('AiCourse_82')}</p>
 <p>{msg('AiCourse_83')}</p>
 <Quiz question={msg('AiCourse_84')} options={[msg('AiCourse_85'),msg('AiCourse_86')]} answer={1} why={msg('AiCourse_87')}/>
 <p>{msg('AiCourse_88')}</p>
 <p>{msg('AiCourse_89')}</p></details>
 </>
}
function Practice({id,exercise}:{id:string;exercise?:string}){
 const task=coaching[id];
 if(!task)return null;
 const practice=<section className="ai-course" aria-label={msg('AiCourse_90')}><h2>{msg('AiCourse_91')}</h2>{id==='vibe-intro' && <ChatStart/>}<Coach id={id} exercise={exercise}/></section>;
 return id==='vibe-intro'?<details data-testid="extra-chat"><summary className="cursor-pointer font-semibold">{msg('Path_19')}</summary>{practice}</details>:practice;
}

return {Practice, localGuides};
}
export function useAiCourse(text:CourseText){return useMemo(()=>createAiCourse(text),[text])}
