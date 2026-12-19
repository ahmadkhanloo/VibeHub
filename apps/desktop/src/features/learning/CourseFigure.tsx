import {useState} from 'react';
import './course-figure.css';
import {CoursePractice} from './CoursePractice';
import {useMemo} from 'react';
import {useCourseText,type CourseText} from './CourseText';

function createCourseFigure({msg,lang,pack}:CourseText){

const number = (n:number) => n.toLocaleString(lang);
function Shopping(){
  const [picked,setPicked]=useState([false,false]);
  const left=picked.filter(v=>!v).length;
  return <><header>{msg('CourseFigure_1')} <strong aria-live="polite">{left?number(left)+msg('CourseFigure_2'):msg('CourseFigure_3')}</strong></header>
    {[msg('CourseFigure_4'),msg('CourseFigure_5')].map((name,i)=><label key={name}>
      <input type="checkbox" checked={picked[i]} onChange={()=>setPicked(picked.map((v,j)=>j===i?!v:v))}/>
      <span style={{textDecoration:picked[i]?'line-through':'none'}}>{name}</span>
    </label>)}
    <figcaption>{msg('CourseFigure_6')}</figcaption></>
}
function Agent(){
  const [i,select]=useState(0);
  const modes=[msg('CourseFigure_7'),msg('CourseFigure_8'),msg('CourseFigure_9')];
  return <><header>{msg('CourseFigure_10')}</header>
    <div className="cf-choice">{modes.map((m,j)=><button type="button" key={m} aria-pressed={i===j} onClick={()=>select(j)}>{m}</button>)}</div>
    <div className="cf-flow">{[msg('CourseFigure_11'),msg('CourseFigure_12'),msg('CourseFigure_13'),msg('CourseFigure_14')].map((s,j)=><span key={s} data-active={j<=i+1}>{s}</span>)}</div>
    <output aria-live="polite">{[msg('CourseFigure_15'),msg('CourseFigure_16'),msg('CourseFigure_17')][i]}</output>
    <figcaption>{msg('CourseFigure_18')}</figcaption></>
}
function Files(){
 const [active,set]=useState(0);
 return <><header>{msg('CourseFigure_19')} <bdi dir="ltr">Documents / first-vibe</bdi></header>
 <div className="cf-files"><div dir="ltr">{['notes.txt','index.html'].map((v,i)=><button type="button" key={v} aria-pressed={active===i} onClick={()=>set(i)}>└ {v}</button>)}</div>
 <output aria-live="polite"><bdi dir="ltr">first-vibe/{active?'index.html':'notes.txt'}</bdi>
 {active?<><code dir="ltr">{msg('CourseFigure_20')}</code><strong>{msg('CourseFigure_21')}</strong></>:<span>{msg('CourseFigure_22')}</span>}</output></div>
 <figcaption>{msg('CourseFigure_23')}</figcaption></>
}
function Budget(){
 const [spend,set]=useState(250);
 const [fixed,fix]=useState(false);
 const result=spend<0?msg('CourseFigure_24'):number(fixed?1000-spend:Math.max(0,1000-spend));
 return <><header>{msg('CourseFigure_25')}</header><div className="cf-choice">{[250,1000,1200,-1].map(n=><button key={n} type="button" aria-pressed={spend===n} onClick={()=>set(n)}><bdi dir="ltr">{number(n)}</bdi> {msg('CourseFigure_26')}</button>)}</div>
 <output aria-live="polite">{msg('CourseFigure_27')} {fixed?msg('CourseFigure_28'):msg('CourseFigure_29')} ‌ <strong><bdi dir="ltr">{result}</bdi></strong></output>
 <label><input type="checkbox" checked={fixed} onChange={()=>fix(!fixed)}/>{msg('CourseFigure_30')}</label>
    <figcaption>{msg('CourseFigure_31')}</figcaption></>
}
function CourseFigure({name}:{name:string}){
 const content=name==='shopping'?<Shopping/>:name==='agent'?<Agent/>:name==='files'?<Files/>:name==='budget'?<Budget/>:<CoursePractice name={name}/>;
 return content?<figure dir={lang==="fa"?"rtl":"ltr"} className="vh-cf">{content}</figure>:null;
}
return {CourseFigure};
}
function useLocalized(){const text=useCourseText();return useMemo(()=>createCourseFigure(text),[text])}
export function CourseFigure(props:Parameters<ReturnType<typeof createCourseFigure>["CourseFigure"]>[0]){const View=useLocalized().CourseFigure;return <View {...props}/>}
