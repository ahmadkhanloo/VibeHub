import { useState } from 'react';
import { Link } from 'react-router-dom';
import { openUrl } from '@tauri-apps/plugin-opener';

import whale from '../../assets/apps/deepseek.png';
import gpt from '../../assets/apps/chatgpt.svg';
import claude from '../../assets/apps/claude.png';
import './ai-course.css';
import { Families } from './ModelChoice';
import { Coach } from './Coach';
import { getCoaching } from './coaching';
import {useMemo} from 'react';
import {type CourseText} from './CourseText';

function createAiCourse({msg,lang,pack}:CourseText){
const coaching=getCoaching(msg);

const checkedAt = '2026-12-19';
const zero = 'llm-zero';
const atlas = '/learning/model-atlas?view=reference';
const localGuides = [
  [zero,msg('AiCourse_1'),msg('AiCourse_2'),'https://developers.google.com/machine-learning/crash-course/llm/overview'],
  ['model-atlas',msg('AiCourse_3'),msg('AiCourse_4'),'https://api-docs.deepseek.com/quick_start/pricing']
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

const endings = [[msg('AiCourse_7'),msg('AiCourse_8'),msg('AiCourse_9')],[msg('AiCourse_10'),msg('AiCourse_11'),msg('AiCourse_12')]];
function Predictor(){
 const [branch,choose]=useState(0);
 const [step,advance]=useState(0);
 return <section>
 <h3>{msg('AiCourse_13')}</h3>
 <p>{msg('AiCourse_14')}</p>
 <div className="ai-output" aria-live="polite">{msg('AiCourse_15')} <strong>{endings[branch]!.slice(0,step).join(' ')}</strong>{step<3?' …':''}</div>
 {step===0 ? endings.map(([word],i)=><button key={word} onClick={()=>{choose(i);advance(1)}}>{word}</button>) : step<3 ? <button onClick={()=>advance(step+1)}>{msg('AiCourse_16')}</button>: <p>{msg('AiCourse_17')}</p>}
 <button onClick={()=>advance(0)}>{msg('AiCourse_18')}</button>
 <small>{msg('AiCourse_19')}</small>
 </section>
}

function Zero({skipped,completed,onSkip}:{skipped:boolean;completed:boolean;onSkip:()=>void}){
 return <div className="ai-course" dir={lang==="fa"?"rtl":"ltr"}>
 {!completed && (skipped?<Link to="/learning/vibe-intro">{msg('AiCourse_20')}</Link>:<button onClick={onSkip}>{msg('AiCourse_21')}</button>)}
 <h2>{msg('AiCourse_22')}</h2>
 <div className="ai-cards" role="img" aria-label={msg('AiCourse_23')}><span>◇</span><span>◇</span><span>◇</span></div>
 <p>{msg('AiCourse_24')}</p>
 <h2>{msg('AiCourse_25')}</h2>
 <p>{msg('AiCourse_26')}</p>
 <div className="ai-flow"><span>{msg('AiCourse_27')}</span>←<span>{msg('AiCourse_28')}</span>←<span>{msg('AiCourse_29')}</span></div>
 <p>{msg('AiCourse_30')}</p>
 <h2>{msg('AiCourse_31')} <bdi dir="ltr">(Next Token Prediction)</bdi></h2>
 <p>{msg('AiCourse_32')} <bdi>cl100k_base</bdi> {msg('AiCourse_33')} <bdi dir="ltr">Hello, world!</bdi> {msg('AiCourse_34')}</p>
 <div className="ai-flow" dir="ltr">{['Hello',',',' world','!'].map(t=><span key={t} style={{whiteSpace:'pre'}}>{t}</span>)}</div>
 <Predictor/>
 <h3>{msg('AiCourse_35')}</h3>
 <div className="ai-flow"><span>{msg('AiCourse_36')}</span><span>{msg('AiCourse_37')}</span><span>{msg('AiCourse_38')}</span></div>
 <p>{msg('AiCourse_39')}</p>
 <h2>{msg('AiCourse_40')}</h2>
 <p>{msg('AiCourse_41')}</p>
 <ul><li><b>{msg('AiCourse_42')}</b> {msg('AiCourse_43')}</li><li><b>{msg('AiCourse_44')}</b> {msg('AiCourse_45')}</li><li><b>{msg('AiCourse_46')}</b> {msg('AiCourse_47')}</li></ul>
 <h2>{msg('AiCourse_48')}</h2>
 <p>{msg('AiCourse_49')}</p>
 {[[whale,msg('AiCourse_50'),'DeepSeek V4','DeepSeek Chat'],[gpt,msg('AiCourse_51'),'GPT','ChatGPT']].map(([icon,name,model,chat])=><div className="ai-flow" key={name}><img width="32" height="32" alt={name} src={icon}/><span>{name}</span>←<span>{model}</span>←<span>{chat}</span></div>)}
 <Link className="vh-link" to={atlas}>{msg('AiCourse_52')}</Link>
 <Quiz question={msg('AiCourse_53')} options={['ChatGPT','OpenAI']} answer={1} why={msg('AiCourse_54')}/>
 <h3>{msg('AiCourse_55')}</h3>
 <div className="ai-output"><b>{msg('AiCourse_56')}</b> · GLM<p><b>{msg('AiCourse_57')}</b> {msg('AiCourse_58')}</p><p><b>{msg('AiCourse_59')}</b> {msg('AiCourse_60')}</p></div>
 <p>{msg('AiCourse_61')}</p>
 <h2>{msg('AiCourse_62')}</h2>
 <Quiz question={msg('AiCourse_63')} options={[msg('AiCourse_64'),msg('AiCourse_65')]} answer={1} why={msg('AiCourse_66')}/>
 <Quiz question={msg('AiCourse_67')} options={['DeepSeek Chat','GLM']} answer={0} why={msg('AiCourse_68')}/>
 <Quiz question={msg('AiCourse_69')} options={[msg('AiCourse_70'),msg('AiCourse_71')]} answer={1} why={msg('AiCourse_72')}/>
 </div>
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
 return task?<section className="ai-course" aria-label={msg('AiCourse_90')}><h2>{msg('AiCourse_91')}</h2>{id==='vibe-intro' && <ChatStart/>}<Coach id={id} exercise={exercise}/></section>:null;
}

const models=pack.models.map(row=>row.map(v=>v.startsWith('@')?msg(v.slice(1)):v) as [string,string,string,string,string,string,string,string,string]);
const icons=pack.icons;
const alternatives:Record<string,[string,string]> = {
 Google:[msg('AiCourse_123'),'google/gemini-2.5-flash-lite'],
 DeepSeek:[msg('AiCourse_124'),'deepseek/deepseek-v4-pro'],
 Meta:[msg('AiCourse_125'),'meta-llama/llama-3.1-8b-instruct'],
 Alibaba:[msg('AiCourse_126'),'qwen/qwen3-32b'],
 'Moonshot AI':[msg('AiCourse_127'),'moonshotai/kimi-k2-thinking'],
 'Z.ai':[msg('AiCourse_128'),'z-ai/glm-4.5-air'],
 MiniMax:[msg('AiCourse_129'),'minimax/minimax-m2'],
 xAI:[msg('AiCourse_130'),'x-ai/grok-4.1-fast']
};
function ModelGuide(){
 return <div dir={lang==="fa"?"rtl":"ltr"} className="ai-course">
 <p>{msg('AiCourse_131')}</p>
 <Families/>
 <Site url="https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt" label={msg('AiCourse_132')}/>
 <Site url="https://platform.claude.com/docs/en/models/overview" label={msg('AiCourse_133')}/>
 <Site url="https://www.anthropic.com/legal/supported-regions" label={msg('AiCourse_134')}/>
 <Site url="https://support.claude.com/en/articles/11647753-understanding-usage-and-length-limits" label={msg('AiCourse_135')}/>
 <Site url="https://opencode.ai/docs/models/" label={msg('AiCourse_136')}/>
 <h3>{msg('AiCourse_137')}</h3>
 <p>{msg('AiCourse_138')}</p>
 <div tabIndex={0} role="region" aria-label={msg('AiCourse_139')} style={{overflowX:'auto'}}>
 <table><thead><tr><th>{msg('AiCourse_140')}</th><th>{msg('AiCourse_141')}</th><th>{msg('AiCourse_142')}</th><th>{msg('AiCourse_143')}</th></tr></thead>
 <tbody>{models.map(([,,model,,size,price,input])=><tr key={model}><td><bdi>{model}</bdi></td><td>{input}</td><td dir="ltr">{size}</td><td dir="ltr">{price}</td></tr>)}</tbody></table></div>
 <h3>{msg('AiCourse_144')}</h3>
 <p>{msg('AiCourse_145')}</p>
 <Site url="https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus" label={msg('AiCourse_146')}/>
 <Site url="https://www.anthropic.com/pricing" label={msg('AiCourse_147')}/>
 <h3>{msg('AiCourse_148')}</h3>
 <p>{msg('AiCourse_149')}</p>
 {models.map(([company,country,model,slug,,,input,access,tip])=><details key={slug}>
 <summary>{icons[company] && <img width="28" height="28" className="rounded bg-white p-1" alt={company} src={icons[company]}/>}<bdi>{company}</bdi> · {country} · <bdi>{model}</bdi></summary>
 {alternatives[company] && <><p>{alternatives[company][0]}</p><Site url={'https://openrouter.ai/'+alternatives[company][1]} label={msg('AiCourse_150')}/></>}
 <p>{tip}</p><p>{msg('AiCourse_151')} {access} {msg('AiCourse_152')} {input}</p>
 <p>{msg('AiCourse_153')} {['OpenAI','Anthropic','Google','xAI'].includes(company)?msg('AiCourse_154'):msg('AiCourse_155')}</p>
 <Site url={'https://openrouter.ai/'+slug} label={msg('AiCourse_156')}/>
 </details>)}
 <Link className="vh-link" to="/learning/llm-zero">{msg('AiCourse_157')}</Link>
 </div>
}
return {Zero, Practice, ModelGuide, localGuides};
}
export function useAiCourse(text:CourseText){return useMemo(()=>createAiCourse(text),[text])}
