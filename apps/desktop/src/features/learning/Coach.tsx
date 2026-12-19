import { useState } from 'react';
import { ModelChoice } from './ModelChoice';
import { getCoaching } from './coaching';
import {useMemo} from 'react';
import {useCourseText,type CourseText} from './CourseText';

function createCoach({msg,lang,pack}:CourseText){
const coaching=getCoaching(msg);

function Decisions() {
  const cases = [
    [msg('Coach_1'), 0, msg('Coach_2')],
    [msg('Coach_3'), 1, msg('Coach_4')],
    [msg('Coach_5'), 2, msg('Coach_6')]
  ] as const;
  const [answers, set] = useState<Record<number,number>>({});
  return <section><h3>{msg('Coach_7')}</h3>
    {cases.map(([question, answer, why], i) => <fieldset key={question}>
      <legend>{question}</legend>
      {[msg('Coach_8'),msg('Coach_9'),msg('Coach_10')].map((option,j) =>
        <button key={option} aria-pressed={answers[i]===j} onClick={()=>set({...answers,[i]:j})}>{option}</button>)}
      <div role="status">{answers[i] !== undefined && (answers[i]===answer?msg('Coach_11'):msg('Coach_12'))+why}</div>
    </fieldset>)}
  </section>;
}

function Brief() {
  const choices = [
    [msg('Coach_13'),msg('Coach_14'),msg('Coach_15')],
    [msg('Coach_16'),msg('Coach_17'),msg('Coach_18')],
    [msg('Coach_19'),msg('Coach_20'),msg('Coach_21')]
  ] as const;
  const [parts,set] = useState([0,0,0]);
  return <section><h3>{msg('Coach_22')}</h3>
    <p>{msg('Coach_23')}</p>
    {choices.map(([label,...options],i)=><fieldset key={label}><legend>{label}</legend>
      {options.map((option,j)=><button key={option} aria-pressed={parts[i]===j} onClick={()=>set(parts.map((n,k)=>i===k?j:n))}>{option}</button>)}
    </fieldset>)}
    <div role="status" className="ai-output">{choices.map((row,i)=>row[parts[i]!+1]).join(' · ')}
      <p>{parts.every(Boolean)?msg('Coach_24'): msg('Coach_25')+choices[parts.indexOf(0)]![0]+msg('Coach_26')}</p>
    </div>
  </section>;
}

const layers = [msg('Coach_27'),msg('Coach_28'),msg('Coach_29'),msg('Coach_30')];
const failures = [
  msg('Coach_31'),
  msg('Coach_32'),
  msg('Coach_33'),
  msg('Coach_34'),
  msg('Coach_35')
];
function Trace({detective}:{detective:boolean}) {
  const [fault,setFault] = useState(detective?2:4);
  const [guess,setGuess] = useState<number>();
  const [step,setStep] = useState(0);
  const reset = (index:number)=>{setStep(0);setGuess(undefined);setFault(index)};
  return <section>
    <h3>{detective?msg('Coach_36'):msg('Coach_37')}</h3>
    <p>{msg('Coach_38')}</p>
    {detective?<p className="ai-output">{failures[fault]} {msg('Coach_39')}</p>:
      <label>{msg('Coach_40')}<select value={fault} onChange={e=>reset(Number(e.target.value))}>
        {[...layers,msg('Coach_41')].map((name,i)=><option key={name} value={i}>{name}</option>)}
      </select></label>}
    <div className="ai-flow">{layers.map((l,i)=>detective?
      <button key={l} aria-pressed={guess===i} onClick={()=>setGuess(i)}>{l}</button>:
      <span key={l}>{i+1} · {l} {step>i ? (fault===i?msg('Coach_42'):'✓'):''}</span>)}</div>
    {detective?<><p role="status">{guess!==undefined && (guess===fault?msg('Coach_43'):msg('Coach_44'))+[msg('Coach_45'),msg('Coach_46'),msg('Coach_47'),msg('Coach_48')][fault]}</p>
      <button onClick={()=>reset((fault+1)%4)}>{msg('Coach_49')}</button></>:
      <><p role="status">{step>fault || step===4 ? failures[fault] : [msg('Coach_50'),msg('Coach_51'),msg('Coach_52'),msg('Coach_53')][step]}</p>
        <button disabled={step>fault || step===4} onClick={()=>setStep(step+1)}>{step===0?msg('Coach_54'):msg('Coach_55')}</button>
        <button onClick={()=>reset(4)}>{msg('Coach_56')}</button></>}
  </section>;
}

function Bottleneck(){
  const [speed,setSpeed]=useState(10);
  const [review,setReview]=useState(3);
  const hours=[2,1,10/speed,review,3];
  const total=hours.reduce((a,b)=>a+b,0);
  return <section><h3>{msg('Coach_57')}</h3>
    <p>{msg('Coach_58')}</p>
    <label>{msg('Coach_59')} {speed} {msg('Coach_60')}<input type="range" min="1" max="10" value={speed} onChange={e=>setSpeed(+e.target.value)}/></label>
    <label>{msg('Coach_61')} {review} {msg('Coach_62')}<input type="range" min="1" max="12" value={review} onChange={e=>setReview(+e.target.value)}/></label>
    {[msg('Coach_63'),msg('Coach_64'),msg('Coach_65'),msg('Coach_66'),msg('Coach_67')].map((name,i)=><div className="coach-bar" key={name}>{name}<meter min="0" max="12" value={hours[i]}/>{hours[i]!.toFixed(1)}</div>)}
    <p role="status">{msg('Coach_68')} {total.toFixed(1)} {msg('Coach_69')} {total>18?msg('Coach_70'):total===18?msg('Coach_71'):(18/total).toFixed(2)+msg('Coach_72')} {msg('Coach_73')}</p>
  </section>;
}

function Extra({id}:{id:string}){
  switch(id){
    case 'agent-model-basics':return <Decisions/>;
    case 'cards-session-1':return <Brief/>;
    case 'python-project-layout':return <Trace detective={false}/>;
    case 'testing-basics':return <Trace detective/>;
    case 'release-basics':return <Bottleneck/>;
    case 'design-basics':return <figure><div className="coach-demo">{[msg('Coach_74'),msg('Coach_75'),msg('Coach_76'),msg('Coach_77')].map(x=><span key={x}>{x}</span>)}</div><figcaption>{msg('Coach_78')}</figcaption></figure>;
    case 'git-agent-github':return <figure><div className="ai-flow"><span>{msg('Coach_79')}</span>←<div><div>{msg('Coach_80')}</div><hr/><div>{msg('Coach_81')}</div></div>←<span>{msg('Coach_82')}</span></div><figcaption>{msg('Coach_83')}</figcaption></figure>;
    case 'external-model-api':return <figure>
      <h3>{msg('Coach_84')}</h3>
      <div className="ai-flow"><code dir="ltr">{'{"score":10}'}</code>←<code dir="ltr">result.reward</code>←<span>{msg('Coach_85')}</span></div>
      <div className="ai-flow"><code dir="ltr">{'{"reward":10,"score":10}'}</code>←<code dir="ltr">result.reward</code>←<span>{msg('Coach_86')}</span></div>
      <figcaption>{msg('Coach_87')}</figcaption>
    </figure>;
    case 'config-deploy':return <details>
      <summary>{msg('Coach_88')}</summary>
      <div className="ai-flow"><span>index.html</span>←<span>{msg('Coach_89')}</span>←<span>{msg('Coach_90')}</span>←<span>{msg('Coach_91')}</span></div>
      <p>{msg('Coach_92')}</p>
      <p>{msg('Coach_93')}</p>
      <p>{msg('Coach_94')}</p>
    </details>;
    default:return null;
  }
}

function Coach({id,exercise}:{id:string;exercise?:string}){
  const [agent,setAgent]=useState(['desktop-agent-basics','git-first-commit','clean-code','git-agent-github'].includes(id));
  const [status,setStatus]=useState('');
  const [context,setContext]=useState('');
  const lesson=coaching[id];
  if(!lesson)return null;
  const [title,steps,why,fallback,proof]=lesson;
  const task=exercise??fallback;
  const prompt=[
    msg('Coach_95')+title+msg('Coach_96'),
    msg('Coach_97')+task,
    ...(id==='agent-model-basics'?[msg('Coach_98')]:[]),
    ...(context.trim()?[msg('Coach_99')+context.trim()]:[]),
    msg('Coach_100')+steps.join(lang==='fa'?' ← ':' → '),
    msg('Coach_101')+proof,
    agent?msg('Coach_102'):msg('Coach_103'),
    msg('Coach_104'),
    msg('Coach_105'),
    msg('Coach_106')
  ].join('\n\n');
  return <div className="coach">
    <h3>{title}</h3>
    <ol className="coach-flow">{steps.map(s=><li key={s}>{s}</li>)}</ol>
    <p>{why}</p>
    <ModelChoice id={id}/>
    <Extra id={id}/>
    <h3>{msg('Coach_107')}</h3><p>{task}</p>
    <p><strong>{msg('Coach_108')}</strong>{proof}</p>
    <fieldset><legend>{msg('Coach_109')}</legend>
      {[msg('Coach_110'),msg('Coach_111')].map((label,i)=><button key={label} type="button" aria-pressed={agent===!!i} onClick={()=>{setAgent(!!i);setStatus('')}}>{label}</button>)}
      <p>{msg('Coach_112')}</p>
      <label>{msg('Coach_113')}<input type="text" maxLength={500} placeholder={msg('Coach_114')} value={context} onChange={e=>{setContext(e.target.value);setStatus('')}}/>
      </label>
      <textarea dir={lang==="fa"?"rtl":"ltr"} lang={lang} readOnly rows={7} aria-label={msg('Coach_115')} value={prompt} onFocus={e=>e.currentTarget.select()}/>
      <button type="button" onClick={async()=>{
        try{await navigator.clipboard.writeText(prompt);setStatus(msg('Coach_116'))}
        catch{setStatus(msg('Coach_117'))}
      }}>{msg('Coach_118')}</button>
      <span role="status">{status}</span>
    </fieldset>
  </div>;
}
return {Coach};
}
function useLocalized(){const text=useCourseText();return useMemo(()=>createCoach(text),[text])}
export function Coach(props:Parameters<ReturnType<typeof createCoach>["Coach"]>[0]){const View=useLocalized().Coach;return <View {...props}/>}
