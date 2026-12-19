import { useState } from 'react';
import { Link } from 'react-router-dom';
import {useMemo} from 'react';
import {useCourseText,type CourseText} from './CourseText';

function createModelChoice({msg,lang,pack}:CourseText){

const families=pack.families.map(([title,names],family)=>[title,names.map((name,i)=>{
  const key=family*8+i*2+1;
  return [name,msg('ModelChoice_'+key),msg('ModelChoice_'+(key+1))] as const;
})] as const);
function Families(){
  return <section aria-label={msg('ModelChoice_17')}>
    <h3>{msg('ModelChoice_18')}</h3>
    <div className="ai-flow"><span>{msg('ModelChoice_19')}</span>←<span>{msg('ModelChoice_20')}</span>←<span>{msg('ModelChoice_21')}</span>←<span>{msg('ModelChoice_22')}</span></div>
    <p>{msg('ModelChoice_23')}</p>
    {families.map(([title,rows])=><div key={title}>
      <h4><bdi>{title}</bdi></h4>
      <dl className="family-list">{rows.map(([name,role,sample])=><div key={name}>
        <dt><bdi>{name}</bdi></dt><dd><strong>{role}</strong> · {sample}</dd>
      </div>)}</dl>
    </div>)}
    <p>{msg('ModelChoice_24')}</p>
    <h4>{msg('ModelChoice_25')}</h4>
    <div className="ai-flow"><span>{msg('ModelChoice_26')}</span>←<span>{msg('ModelChoice_27')}</span>←<span>{msg('ModelChoice_28')}</span></div>
    <p>{msg('ModelChoice_29')}</p>
    <p>{msg('ModelChoice_30')}</p>
  </section>;
}

const levels = [
  ['Instant',msg('ModelChoice_31'),msg('ModelChoice_32')],
  ['Light / Low',msg('ModelChoice_33'),msg('ModelChoice_34')],
  ['Medium',msg('ModelChoice_35'),msg('ModelChoice_36')],
  ['High',msg('ModelChoice_37'),msg('ModelChoice_38')],
  ['Extra High',msg('ModelChoice_39'),msg('ModelChoice_40')],
  ['Max',msg('ModelChoice_41'),msg('ModelChoice_42')]
] as const;

const scenarios = pack.scenarios.map(s=>({...s,q:msg(s.q),why:msg(s.why)}));
const groups = [
  [msg('ModelChoice_51'),[msg('ModelChoice_52'),msg('ModelChoice_53'),msg('ModelChoice_54')]],
  [msg('ModelChoice_55'),levels.map(l=>l[0])],
  [msg('ModelChoice_56'),[msg('ModelChoice_57'),msg('ModelChoice_58')]],
  [msg('ModelChoice_59'),[msg('ModelChoice_60'),msg('ModelChoice_61'),msg('ModelChoice_62')]]
] as const;

function Simulator(){
  const [index,choose]=useState(0);
  const [picks,set]=useState<number[]>([]);
  const [show,reveal]=useState(false);
  const s=scenarios[index]!;
  const [model,effort,tool,evidence]=picks;
  return <section aria-label={msg('ModelChoice_63')}>
    <h3>{msg('ModelChoice_64')}</h3>
    <p>{msg('ModelChoice_65')}</p>
    {scenarios.map((item,i)=><button key={item.q} aria-pressed={i===index} onClick={()=>{choose(i);set([]);reveal(false)}}>{msg('ModelChoice_66')} {i+1}</button>)}
    <p className="ai-output">{s.q}</p>
    {groups.map(([label,choices],i)=><fieldset key={label}><legend>{label}</legend>
      {choices.map((option,j)=><button key={option} aria-pressed={picks[i]===j} onClick={()=>{
        const next=picks.slice();next[i]=j;set(next);reveal(false);
      }}>{option}</button>)}
    </fieldset>)}
    <button disabled={!groups.every((_,i)=>picks[i]!==undefined)} onClick={()=>reveal(true)}>{msg('ModelChoice_67')}</button>
    <div role="status">{show && effort!==undefined && <div className="ai-output">
      <p>{model===s.model?msg('ModelChoice_68'):msg('ModelChoice_69')+groups[0][1][s.model]}</p>
      <p>{effort<s.min?msg('ModelChoice_70'):effort>s.max?msg('ModelChoice_71'):msg('ModelChoice_72')} {msg('ModelChoice_73')} <bdi>{levels[s.min]![0]}</bdi> {msg('ModelChoice_74')} <bdi>{levels[s.max]![0]}</bdi></p>
      <p>{tool===s.tool?msg('ModelChoice_75'):msg('ModelChoice_76')+groups[2][1][s.tool]}</p>
      <p>{evidence===s.evidence?msg('ModelChoice_77'):msg('ModelChoice_78')+groups[3][1][s.evidence]}</p>
      <p>{s.why}</p>
    </div>}</div>
  </section>;
}

const tips:Record<string,[string,string[],string]> = {
 'desktop-agent-basics':[msg('ModelChoice_79'),['/models',msg('ModelChoice_80'),'Variant',msg('ModelChoice_81')],msg('ModelChoice_82')],
 'testing-basics':[msg('ModelChoice_83'),[msg('ModelChoice_84'),msg('ModelChoice_85'),msg('ModelChoice_86'),msg('ModelChoice_87')],msg('ModelChoice_88')],
 'external-model-api':[msg('ModelChoice_89'),[msg('ModelChoice_90'),msg('ModelChoice_91'),msg('ModelChoice_92'),msg('ModelChoice_93')],msg('ModelChoice_94')],
 'release-basics':[msg('ModelChoice_95'),[msg('ModelChoice_96'),msg('ModelChoice_97'),msg('ModelChoice_98')],msg('ModelChoice_99')]
};

function ModelChoice({id}:{id:string}){
  if(id==='agent-model-basics')return <>
    <h3>{msg('ModelChoice_100')}</h3>
    <p>{msg('ModelChoice_101')}</p>
    <dl className="family-list">{levels.map(([level,role,sample])=><div key={level}><dt><bdi>{level}</bdi></dt><dd>{role} · {sample}</dd></div>)}</dl>
    <p>{msg('ModelChoice_102')}</p>
    <Families/>
    <Link className="vh-link" to="/learning/model-atlas?view=reference">{msg('ModelChoice_103')}</Link>
    <Simulator/>
  </>;
  const tip=tips[id];
  return tip?<section><h3>{tip[0]}</h3><ol className="coach-flow">{tip[1].map(x=><li key={x}><bdi>{x}</bdi></li>)}</ol><p>{tip[2]}</p></section>:null;
}
return {Families, ModelChoice};
}
function useLocalized(){const text=useCourseText();return useMemo(()=>createModelChoice(text),[text])}
export function Families(){const View=useLocalized().Families;return <View />}
export function ModelChoice(props:Parameters<ReturnType<typeof createModelChoice>["ModelChoice"]>[0]){const View=useLocalized().ModelChoice;return <View {...props}/>}
