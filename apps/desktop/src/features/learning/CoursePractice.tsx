import {useState} from 'react';
import {taskExample as template} from './taskExample';
import {sampleText} from './sampleText';
import {useMemo} from 'react';
import {useCourseText,type CourseText} from './CourseText';

function createCoursePractice({msg,lang,pack}:CourseText){

const taskExample=sampleText(template,lang);
const scenarios: Record<string,[string,...[string,string,string][]]> = {
 workspace:[msg('CoursePractice_1'),
 ['Documents','Documents → first-vibe → notes.txt',msg('CoursePractice_2')],
 ['first-vibe','first-vibe → notes.txt',msg('CoursePractice_3')],
 ['Downloads','Downloads → setup.exe',msg('CoursePractice_4')]],
 terminal:[msg('CoursePractice_5'),
 ['Get-Location','C:\\Practice\\first-vibe',msg('CoursePractice_6')],
 ['Get-ChildItem','index.html     notes.txt',msg('CoursePractice_7')],
 ['Get-Content notes.txt',msg('CoursePractice_8'),msg('CoursePractice_9')]],
 stage:[msg('CoursePractice_10'),
 [msg('CoursePractice_11'),'notes.txt    →    ??',msg('CoursePractice_12')],
 ['git add','notes.txt    →    A',msg('CoursePractice_13')],
 ['git commit','main    ●    Add first note',msg('CoursePractice_14')]],
 tests:[msg('CoursePractice_15'),
 [msg('CoursePractice_16'),'1000 − 1200 = −200',msg('CoursePractice_17')],
 [msg('CoursePractice_18'),'1000 + 1200 = 2200',msg('CoursePractice_19')],
 [msg('CoursePractice_20'),'max(0, −200) = 0',msg('CoursePractice_21')]],
 layout:[msg('CoursePractice_22'),
 [msg('CoursePractice_23'),'budget.py\ntest_budget.py',msg('CoursePractice_24')],
 [msg('CoursePractice_25'),'budget_tracker/\n  ├─ __init__.py\n  └─ budget.py\ntests/\n  └─ test_budget.py',msg('CoursePractice_26')]],
 review:[msg('CoursePractice_27'),
 [msg('CoursePractice_28'),'return budget - spending',msg('CoursePractice_29')],
 [msg('CoursePractice_30'),'remaining = budget - spending\nreturn remaining',msg('CoursePractice_31')],
 [msg('CoursePractice_32'),'return abs(budget - spending)',msg('CoursePractice_33')]],
 branch:[msg('CoursePractice_34'),
 ['main','A ─── B ─── C',msg('CoursePractice_35')],
 ['practice/agent-note','A ─── B ─── C   main\n             ╲\n              D   practice/agent-note',msg('CoursePractice_36')],
 [msg('CoursePractice_37'),'main ... practice/agent-note\n+ Reviewed the note',msg('CoursePractice_38')]],
 skill:[msg('CoursePractice_39'),
 [msg('CoursePractice_40'),'budget = 1000    spending = 1200',msg('CoursePractice_41')],
 [msg('CoursePractice_42'),'expected = -200',msg('CoursePractice_43')],
 [msg('CoursePractice_44'),'actual = 0     expected = -200',msg('CoursePractice_45')]],
 provider:[msg('CoursePractice_46'),
 [msg('CoursePractice_47'),'https://gateway.example/v1',msg('CoursePractice_48')],
 [msg('CoursePractice_49'),'model = provider-model-id',msg('CoursePractice_50')],
 [msg('CoursePractice_51'),'EXTERNAL_API_KEY   →   ••••••••',msg('CoursePractice_52')]],
 server:[msg('CoursePractice_53'),
 [msg('CoursePractice_54'),'file:///…/demo/index.html',msg('CoursePractice_55')],
 [msg('CoursePractice_56'),'http://127.0.0.1:3000',msg('CoursePractice_57')],
 [msg('CoursePractice_58'),'Ctrl + C    →    Ctrl + R',msg('CoursePractice_59')]],
 release:[msg('CoursePractice_60'),
 [msg('CoursePractice_61'),'v0.1.0 → commit',msg('CoursePractice_62')],
 [msg('CoursePractice_63'),'budget-0.1.0.zip\n  ├─ README.txt\n  ├─ budget_tracker/\n  └─ tests/',msg('CoursePractice_64')],
 [msg('CoursePractice_65'),'Ran 3 tests\nOK',msg('CoursePractice_66')]]
};
function Form(){
 const [v,set]=useState('');
 const [result,show]=useState('');
 return <form onSubmit={e=>{e.preventDefault();const raw=v.trim().replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776));
 show(!raw?msg('CoursePractice_67'):!/^\d+$/.test(raw)||!Number.isSafeInteger(+raw)?msg('CoursePractice_68'):msg('CoursePractice_69')+(1000-Number(raw)).toLocaleString(lang)+msg('CoursePractice_70'))}}>
 <header>{msg('CoursePractice_71')}</header><label>{msg('CoursePractice_72')}<input type="text" value={v} onChange={e=>{set(e.target.value);show('')}}/></label>
 <button type="submit">{msg('CoursePractice_73')}</button><output aria-live="polite">{result||msg('CoursePractice_74')}</output>
 <figcaption>{msg('CoursePractice_75')}</figcaption></form>
}
function CoursePractice({name}:{name:string}){
 const [step,choose]=useState(0);
 if(name==='form')return <Form/>;
 if(name==='tasks')return <><iframe className="cf-demo" title={msg('CoursePractice_76')} sandbox="allow-scripts allow-forms" srcDoc={taskExample}/><a href={'data:text/html;charset=utf-8,'+encodeURIComponent(taskExample)} download="index.html">{msg('CoursePractice_77')}</a><figcaption>{msg('CoursePractice_78')}</figcaption></>;
 const recipe=scenarios[name];
 if(!recipe)return null;
 const [title,...options]=recipe;
 const selected=options[step]??options[0]!;
 return <><header>{title}</header><div className="cf-choice">{options.map(([label],i)=><button type="button" key={label} aria-pressed={i===step} onClick={()=>choose(i)}>{label}</button>)}</div>
 <output aria-live="polite"><bdi className="cf-sample" dir="ltr">{selected[1]}</bdi>{selected[2]}</output><figcaption>{msg('CoursePractice_79')}</figcaption></>
}
return {CoursePractice};
}
function useLocalized(){const text=useCourseText();return useMemo(()=>createCoursePractice(text),[text])}
export function CoursePractice(props:Parameters<ReturnType<typeof createCoursePractice>["CoursePractice"]>[0]){const View=useLocalized().CoursePractice;return <View {...props}/>}
