import {sampleText} from './sampleText';
import React from 'react'
import {DataLab} from './DataLab'
import stage2 from './samples/one-round.html?raw'
import stage3 from './samples/variable.html?raw'
import {useMemo} from 'react';
import {useCourseText,type CourseText} from './CourseText';

function createSessionPart({msg,lang,pack}:CourseText){

const num=(n:number)=>n.toLocaleString(lang)
function zoom(src:string){
 const d=document.createElement('dialog');d.className='paperZoom'
 const img=new Image();img.src=src;img.alt=msg('SessionPart_1');d.append(img)
 const close=document.createElement('button');close.textContent=msg('SessionPart_2');d.prepend(close);d.onclick=()=>d.close();d.onclose=()=>d.remove();document.body.appendChild(d);d.showModal()
}
const aims=[
[msg('SessionPart_3'),msg('SessionPart_4'),msg('SessionPart_5'),[msg('SessionPart_6'),msg('SessionPart_7'),msg('SessionPart_8')],1,msg('SessionPart_9')],
[msg('SessionPart_10'),msg('SessionPart_11'),msg('SessionPart_12'),[msg('SessionPart_13'),msg('SessionPart_14'),msg('SessionPart_15')],0,msg('SessionPart_16')],
[msg('SessionPart_17'),msg('SessionPart_18'),msg('SessionPart_19'),[msg('SessionPart_20'),msg('SessionPart_21'),msg('SessionPart_22')],2,msg('SessionPart_23')]
] as const;
function Target({i}:{i:number}){
const [title,guide,q,options,correct,feedback]=aims[i]!;
const [full,toggle]=React.useState(false),[pick,choose]=React.useState(-1);
return <section className="goal"><small>{msg('SessionPart_24')}</small><h2>{title}</h2><p>{guide}</p>
<button onClick={()=>toggle(!full)}>{full?msg('SessionPart_25'):msg('SessionPart_26')}</button>
<div className={full?'paper':'paper focus'}><img alt={msg('SessionPart_27')} src="/project/fig1.png" onClick={e=>{zoom(e.currentTarget.src)}}/></div>
<small>{msg('SessionPart_28')}</small>
{!i&&<ol><li>{msg('SessionPart_29')}</li><li>{msg('SessionPart_30')}</li><li>{msg('SessionPart_31')}</li><li>{msg('SessionPart_32')}</li></ol>}
{i===1&&<p>{msg('SessionPart_33')}</p>}
{i===2&&<pre dir="ltr">choice,winner,points,total,status{'\n'}L,L,5,15,valid{'\n'}L,R,0,10,valid{'\n'},L,0,10,timeout</pre>}
{i===2&&<p>{msg('SessionPart_34')}</p>}
<strong>{q}</strong>{options.map((v,k)=><button className="answer" key={v} onClick={()=>choose(k)}>{v}</button>)}
<output aria-live="polite">{pick<0?'':pick===correct?msg('SessionPart_35')+feedback:msg('SessionPart_36')+[msg('SessionPart_37'),msg('SessionPart_38'),msg('SessionPart_39')][i]}</output></section>
}

function Later({i}:{i:number}){
const [selected,select]=React.useState(-1);
const [n,setN]=React.useState(1);
const pic=(j:number)=><figure style={{margin:'18px 0'}}><div className="paper"><img src={'/project/fig'+j+'.png'} alt={j===2?msg('SessionPart_40'):msg('SessionPart_41')} onClick={e=>{zoom(e.currentTarget.src)}}/></div><small>{msg('SessionPart_42')} {num(j)} {msg('SessionPart_43')}</small></figure>;
const [q,options,correct,why]=([
[msg('SessionPart_44'),[msg('SessionPart_45'),msg('SessionPart_46'),msg('SessionPart_47')],0,msg('SessionPart_48')],
[msg('SessionPart_49'),[msg('SessionPart_50'),msg('SessionPart_51'),msg('SessionPart_52')],1,msg('SessionPart_53')],
[msg('SessionPart_54'),[msg('SessionPart_55'),msg('SessionPart_56'),msg('SessionPart_57')],2,msg('SessionPart_58')]
] as const)[i-3]!;
return <section className="goal"><small>{msg('SessionPart_59')}</small>
{i===3&&<><h2>{msg('SessionPart_60')}</h2>{pic(2)}
<p>{msg('SessionPart_61')}</p>
<p>{msg('SessionPart_62')}</p>
<details><summary>{msg('SessionPart_63')}</summary>{msg('SessionPart_64')}</details>
<p>{msg('SessionPart_65')}</p></>}
{i===4&&<><h2>{msg('SessionPart_66')}</h2>
{pic(2)}<p>{msg('SessionPart_67')}</p>
<p>{msg('SessionPart_68')}</p>
<label>{msg('SessionPart_69')} {num(n)} <input type="range" min="1" max="120" value={n} onChange={e=>setN(+e.target.value)}/></label>
<output>{msg('SessionPart_70')} {n<=60?msg('SessionPart_71'):msg('SessionPart_72')} {msg('SessionPart_73')} {n>=31&&n<=70?msg('SessionPart_74'):msg('SessionPart_75')}</output>
<h2>{msg('SessionPart_76')}</h2>{pic(3)}
<p>{msg('SessionPart_77')}</p>
<p>{msg('SessionPart_78')}</p>
<details><summary>{msg('SessionPart_79')}</summary>{msg('SessionPart_80')}</details>
<p>{msg('SessionPart_81')}</p></>}
{i===5&&<><h2>{msg('SessionPart_82')}</h2>{pic(3)}
<p>{msg('SessionPart_83')}</p>
<p>{msg('SessionPart_84')}</p>
<details><summary>{msg('SessionPart_85')}</summary>{msg('SessionPart_86')}</details>
<p>{msg('SessionPart_87')}</p></>}
<strong>{q}</strong>{options.map((v,k)=><button className="answer" key={k} onClick={()=>select(k)}>{v}</button>)}<output aria-live="polite">{selected<0?'':selected===correct?msg('SessionPart_88')+why:msg('SessionPart_89')+why}</output></section>
}


const questions=[msg('SessionPart_90'),msg('SessionPart_91'),msg('SessionPart_92'),msg('SessionPart_93')]
function Notes(){
 const [values,set]=React.useState(()=>questions.map((_,j)=>localStorage.getItem('vh-map-'+j)||''))
 return <>{questions.map((q,j)=><label key={q}>{q}<textarea rows={2} value={values[j]} onChange={e=>{localStorage.setItem('vh-map-'+j,e.target.value);set(values.map((s,k)=>k===j?e.target.value:s))}}/></label>)}<button onClick={()=>download('notes.txt',questions.map((q,j)=>q+'\n'+values[j]).join('\n\n'))}>{msg('SessionPart_94')}</button></>
}
function download(name:string,data:string){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function SessionPart({name}:{name:string}){
 const [part,id]=name.split('-'),n=Number(id)
 if(!Number.isInteger(n)||n<1||n>6)return null
 return <div className="lab" key={name}>{part==='files'?<StageFiles n={n}/>:part==='package'?<a download href="/project/practice.zip">{msg('SessionPart_95')}</a>:part==='target'?(n<=3?<Target i={n-1}/>:<Later i={n-1}/>):part==='notes'?<Notes/>:part==='check'?<details><summary>{msg('SessionPart_96')}</summary>{msg('key_'+n)}</details>:part==='demo'?(n>=5?<DataLab/>:<iframe sandbox="allow-scripts allow-downloads allow-modals" title={msg('SessionPart_97')} srcDoc={sampleText(n===2?stage2:stage3,lang)}/>):null}</div>
}

const samples=import.meta.glob('./samples/*',{query:'?raw',import:'default',eager:true}) as Record<string,string>
function assetURL(file:string){
 const data=samples['./samples/'+file]
 return data?'data:application/octet-stream;charset=utf-8,'+encodeURIComponent(file.endsWith('.html')?sampleText(data,lang):data):'/project/'+file
}
const aids:Record<number,string[]>={
 2:['one-round.html'],3:['fixed.html','variable.html'],4:['check.py','test_check.py'],5:['sample.csv','study120.csv','chart.html'],6:['README.txt']
}
function StageFiles({n}:{n:number}){
 return <details className="support-files"><summary>{msg('SessionPart_98')}</summary>
 <p>{n<4?msg('SessionPart_99'):n===4?msg('SessionPart_100'):n===5?msg('SessionPart_101'):msg('SessionPart_102')}</p>
 {aids[n]?.map(file=><a dir="ltr" key={file} href={assetURL(file)} download={file}>{file}</a>)}</details>
}
return {SessionPart};
}
function useLocalized(){const text=useCourseText();return useMemo(()=>createSessionPart(text),[text])}
export function SessionPart(props:Parameters<ReturnType<typeof createSessionPart>["SessionPart"]>[0]){const View=useLocalized().SessionPart;return <View {...props}/>}
