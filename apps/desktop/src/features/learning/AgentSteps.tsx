import {useState} from 'react';
import type {CoursePack} from '@core';
import type {CourseText} from './CourseText';

type Practice=NonNullable<CoursePack['levels'][number]['lessons'][number]['practice']>;

export function AgentSteps({practice,course,chatOnly=false}:{chatOnly?:boolean;practice:Practice;course:CourseText}){
  const [notice,setNotice]=useState<{step:number;ok:boolean}>();
  const label=(index:number)=>course.msg('Path_'+index);
  return <section className="my-6 space-y-4 rounded-xl border border-border p-4" data-testid="agent-steps">
    <h2>{label(chatOnly?17:5)}</h2>
    <p>{label(chatOnly?18:6)}</p>
    {practice.steps.map((step,i)=>{
      const prompt=step[course.lang]+(chatOnly?'':' '+label(i===0?15:16));
      return <div key={i} className="space-y-2 border-t border-border pt-3">
        <h3>{label(13)} {new Intl.NumberFormat(course.lang).format(i+1)}</h3>
        <p className="select-text" dir={course.lang==='fa'?'rtl':'ltr'}>{prompt}</p>
        <button type="button" className="vh-button vh-button-secondary" onClick={async()=>{
          try{await navigator.clipboard.writeText(prompt);setNotice({step:i,ok:true})}
          catch{setNotice({step:i,ok:false})}
        }}>{label(7)}</button>
        {notice?.step===i && <span className="mx-2" role="status">{label(notice.ok?8:9)}</span>}
      </div>
    })}
    <h3>{label(10)}</h3>
    <p>{practice.check[course.lang]}</p>
  </section>;
}
