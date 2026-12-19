import {useState} from 'react'
import sample from './samples/sample.csv?raw'
import study from './samples/study120.csv?raw'
const csvURL=(csv:string)=>'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)
const labels=['ثابت · رنگ','ثابت · نگاه','متغیر · رنگ','متغیر · نگاه','ثابت · اعتبار بالا','ثابت · اعتبار پایین','متغیر · اعتبار بالا','متغیر · اعتبار پایین']
function analyze(text:string){
 const [head,...lines]=text.trim().split(/\r?\n/),cols=head!.split(',')
 if(!lines.length||!['session','trial','gaze','choice','winner','rt_ms','status','source'].every(c=>cols.includes(c))||new Set(cols).size!==cols.length)throw Error('نام ستون‌ها یا تعداد ردیف‌ها درست نیست.')
 const split=['cardP','gazeP','left','right'].every(c=>cols.includes(c))
 const bins=Array.from({length:10},()=>({k:0,n:0}))
 function add(j:number,test:boolean){const b=bins[j]!;b.n++;if(test)b.k++}
 let session='',source='',rt=0,hidden=0
 const audit:string[]=[]
 lines.forEach((s,i)=>{
 const values=s.split(','),r=Object.fromEntries(cols.map((c,j)=>[c,values[j]!])) as Record<string,string>,n=i+1
 if(!i){session=r.session!;source=r.source!}
 const bad=()=>{throw Error('سطر '+(i+2)+' را بررسی کن. شماره، جهت‌ها، وضعیت، زمان یا احتمال ناسازگار است.')}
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
export function DataLab(){
 const [result,set]=useState<ReturnType<typeof analyze>|null>(()=>analyze(sample)),[name,title]=useState('sample.csv'),[error,fail]=useState('')
 function load(text:string,file:string){title(file);try{set(analyze(text));fail('')}catch(e){set(null);fail((e as Error).message)}}
 const valid=result?.bins[8]?.n||0
 function exportTable(){
 const rows=labels.map((l,i)=>{const {n,k}=result!.bins[i]!;return [i<4?2:3,l,k,n,n?(100*k/n).toFixed(1):''].join(',')})
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufefffigure,condition,count,valid,percent\n'+rows.join('\n')],{type:'text/csv;charset=utf-8'}));a.download='figure-summary.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 function bar(i:number){const {n,k}=result!.bins[i]!,pct=n?(100*k/n).toFixed(1):''
 return <div key={i} data-count={k+'/'+n}><p>{labels[i]??(i===8?'پیروی':'برد')} • {n?k+' از '+n+' ('+pct+'٪)':'داده ندارد'}</p>{n>0&&<div className="bar"><div style={{width:pct+'%',background:i>=4?'#167e70':i%2?'#9c40b6':'#265cc0'}}/></div>}</div>}
 return <section className="datalab">
 <h3>تحلیل یک اجرای آزمایش</h3><p>فایل CSV همین کارگاه را انتخاب کن. پردازش روی دستگاه انجام می‌شود.</p>
 <input aria-label="فایل CSV" type="file" accept=".csv" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(f)load(await f.text(),f.name)}}/>
 <button onClick={()=>load(sample,'sample.csv')}>پنج ردیف تمرینی</button><button onClick={()=>load(study,'study120.csv')}>نمونهٔ ۱۲۰ دور</button>
 <p><a download="sample.csv" href={csvURL(sample)}>دریافت مثال پنج‌ردیفی</a> · <a download="study120.csv" href={csvURL(study)}>دریافت فایل ۱۲۰ دور</a></p>
 <strong>{name}</strong>{error&&<p role="alert">{error}</p>}
 {result&&<><p>{result.source==='practice'?'اجرای تمرینی':'دادهٔ ساختگی'} · کل {result.total} · معتبر {valid} · بی‌پاسخ {result.total-valid} · خروج از صفحه {result.hidden}</p>
 <p>{valid?'میانگین زمان پاسخ '+(result.rt/valid).toFixed(1)+' میلی‌ثانیه':'نرخ قابل محاسبه نیست.'}</p>
 <small>مقیاس مشترک صفر تا صد درصد • پاسخ‌های معتبر هنگام خروج از صفحه هم شمرده شده‌اند.</small>
 {bar(8)}{bar(9)}
 {result.split?<><h3>۲ • انتخاب محتمل‌تر</h3><p>آبی برای رنگ و بنفش برای نگاه است. احتمال دقیقاً نیم از تفکیک همان نشانه کنار می‌رود.</p>{[0,1,2,3].map(bar)}
 <h3>۳ • پیروی از جهت نگاه</h3>{[4,5,6,7].map(bar)}
 <details><summary>ردیابی چند دور معتبر • ۱ یعنی بله</summary><pre dir="ltr">trial choice gaze gazeP follow betterGaze{'\n'}{result.audit.join('\n')}</pre></details>
 <button onClick={exportTable}>دریافت جدول دو نمودار</button></>:<p>برای تفکیک شرایط، احتمال و جای رنگ‌ها لازم است. نمونهٔ ۱۲۰ دور را بزن.</p>}
 <button onClick={()=>window.print()}>چاپ یا ذخیرهٔ PDF</button></>}
 </section>
}
