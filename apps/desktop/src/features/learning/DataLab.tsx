import {useState} from 'react'
import sample from './samples/sample.csv?raw'
import study from './samples/study120.csv?raw'
import {useMemo} from 'react';
import {useCourseText,type CourseText} from './CourseText';

function createDataLab({msg,lang,pack}:CourseText){
const csvURL=(csv:string)=>'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)
const labels=[msg('DataLab_1'),msg('DataLab_2'),msg('DataLab_3'),msg('DataLab_4'),msg('DataLab_5'),msg('DataLab_6'),msg('DataLab_7'),msg('DataLab_8')]
function analyze(text:string){
 const [head,...lines]=text.trim().split(/\r?\n/),cols=head!.split(',')
 if(!lines.length||!['session','trial','gaze','choice','winner','rt_ms','status','source'].every(c=>cols.includes(c))||new Set(cols).size!==cols.length)throw Error(msg('DataLab_9'))
 const split=['cardP','gazeP','left','right'].every(c=>cols.includes(c))
 const bins=Array.from({length:10},()=>({k:0,n:0}))
 function add(j:number,test:boolean){const b=bins[j]!;b.n++;if(test)b.k++}
 let session='',source='',rt=0,hidden=0
 const audit:string[]=[]
 lines.forEach((s,i)=>{
 const values=s.split(','),r=Object.fromEntries(cols.map((c,j)=>[c,values[j]!])) as Record<string,string>,n=i+1
 if(!i){session=r.session!;source=r.source!}
 const bad=()=>{throw Error(msg('DataLab_10')+(i+2)+msg('DataLab_11'))}
 if(values.length!==cols.length||!session||session!==r.session||source!==r.source||!['practice','synthetic'].includes(source)||r.trial!==String(n)||![r.gaze,r.winner].every(x=>x==='L'||x==='R'))bad()
 if(r.hidden==='true')hidden++
 if(r.status==='timeout'&&!r.choice&&!r.rt_ms)return
 if(r.status!=='valid'||!['L','R'].includes(r.choice!)||!/^\d+$/.test(r.rt_ms!)||Number(r.rt_ms)>=6000)bad()
 const follow=r.choice===r.gaze;rt+=Number(r.rt_ms);add(8,follow);add(9,r.choice===r.winner)
 if(!split)return
 if(n>120||!['blue,green','green,blue'].includes(r.left+','+r.right)||![r.gazeP,r.cardP].every(x=>x?.trim()&&Number(x)>=0&&Number(x)<=1))bad()
 const vol=n>=31&&n<=70,high=Number(r.gazeP)>.5,blue=(r.choice==='L'?r.left:r.right)==='blue'
 if(Number(r.cardP)!==.5)add(n<=60?0:2,blue===(Number(r.cardP)>.5))
 if(Number(r.gazeP)!==.5){
 add(vol?3:1,follow===high);add(4+(vol?2:0)+(high?0:1),follow)
 if(audit.length<3||[31,41,61,71].includes(n))audit.push([n,r.choice,r.gaze,r.gazeP,+follow,+(follow===high)].join('    '))
 }
 })
 return {bins,split,audit,source,hidden,total:lines.length,rt}
}
function DataLab(){
 const [result,set]=useState<ReturnType<typeof analyze>|null>(()=>analyze(sample)),[name,title]=useState('sample.csv'),[error,fail]=useState('')
 function load(text:string,file:string){title(file);try{set(analyze(text));fail('')}catch(e){set(null);fail((e as Error).message)}}
 const valid=result?.bins[8]?.n||0
 function exportTable(){
 const rows=labels.map((l,i)=>{const {n,k}=result!.bins[i]!;return [i<4?2:3,l,k,n,n?(100*k/n).toFixed(1):''].join(',')})
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufefffigure,condition,count,valid,percent\n'+rows.join('\n')],{type:'text/csv;charset=utf-8'}));a.download='figure-summary.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 function bar(i:number){const {n,k}=result!.bins[i]!,pct=n?(100*k/n).toFixed(1):''
 return <div key={i} data-count={k+'/'+n}><p>{labels[i]??(i===8?msg('DataLab_12'):msg('DataLab_13'))} • {n?k+msg('DataLab_14')+n+' ('+pct+msg('DataLab_15'):msg('DataLab_16')}</p>{n>0&&<div className="bar"><div style={{width:pct+'%',background:i>=4?'#167e70':i%2?'#9c40b6':'#265cc0'}}/></div>}</div>}
 return <section className="datalab">
 <h3>{msg('DataLab_17')}</h3><p>{msg('DataLab_18')}</p>
 <input aria-label={msg('DataLab_19')} type="file" accept=".csv" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(f)load(await f.text(),f.name)}}/>
 <button onClick={()=>load(sample,'sample.csv')}>{msg('DataLab_20')}</button><button onClick={()=>load(study,'study120.csv')}>{msg('DataLab_21')}</button>
 <p><a download="sample.csv" href={csvURL(sample)}>{msg('DataLab_22')}</a> · <a download="study120.csv" href={csvURL(study)}>{msg('DataLab_23')}</a></p>
 <strong>{name}</strong>{error&&<p role="alert">{error}</p>}
 {result&&<><p>{result.source==='practice'?msg('DataLab_24'):msg('DataLab_25')} {msg('DataLab_26')} {result.total} {msg('DataLab_27')} {valid} {msg('DataLab_28')} {result.total-valid} {msg('DataLab_29')} {result.hidden}</p>
 <p>{valid?msg('DataLab_30')+(result.rt/valid).toFixed(1)+msg('DataLab_31'):msg('DataLab_32')}</p>
 <small>{msg('DataLab_33')}</small>
 {bar(8)}{bar(9)}
 {result.split?<><h3>{msg('DataLab_34')}</h3><p>{msg('DataLab_35')}</p>{[0,1,2,3].map(bar)}
 <h3>{msg('DataLab_36')}</h3>{[4,5,6,7].map(bar)}
 <details><summary>{msg('DataLab_37')}</summary><pre dir="ltr">trial choice gaze gazeP follow betterGaze{'\n'}{result.audit.join('\n')}</pre></details>
 <button onClick={exportTable}>{msg('DataLab_38')}</button></>:<p>{msg('DataLab_39')}</p>}
 <button onClick={()=>window.print()}>{msg('DataLab_40')}</button></>}
 </section>
}
return {DataLab};
}
function useLocalized(){const text=useCourseText();return useMemo(()=>createDataLab(text),[text])}
export function DataLab(){const View=useLocalized().DataLab;return <View />}
