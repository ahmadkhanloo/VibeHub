import {useState} from 'react';
import './course-figure.css';
import {CoursePractice} from './CoursePractice';

const number = (n:number) => n.toLocaleString('fa-IR');
function Shopping(){
  const [picked,setPicked]=useState([false,false]);
  const left=picked.filter(v=>!v).length;
  return <><header>فهرست خرید <strong aria-live="polite">{left?number(left)+' خرید مانده':'خرید تمام شد'}</strong></header>
    {['شیر','نان'].map((name,i)=><label key={name}>
      <input type="checkbox" checked={picked[i]} onChange={()=>setPicked(picked.map((v,j)=>j===i?!v:v))}/>
      <span style={{textDecoration:picked[i]?'line-through':'none'}}>{name}</span>
    </label>)}
    <figcaption>شکل ۱ · تغییر یک ردیف را هم در متن و هم در شمارنده دنبال کن.</figcaption></>
}
function Agent(){
  const [i,select]=useState(0);
  const modes=['فقط گفت‌وگو','اجازهٔ خواندن','اجازهٔ ویرایش'];
  return <><header>«شمارنده را اصلاح کن»</header>
    <div className="cf-choice">{modes.map((m,j)=><button type="button" key={m} aria-pressed={i===j} onClick={()=>select(j)}>{m}</button>)}</div>
    <div className="cf-flow">{['پیام','مدل','خواندن','نوشتن'].map((s,j)=><span key={s} data-active={j<=i+1}>{s}</span>)}</div>
    <output aria-live="polite">{['پیشنهاد مدل: تعداد ردیف‌های بدون تیک را بشمار. هنوز هیچ فایلی دیده نشده است.','عامل فایل را خوانده و دیده که همهٔ ردیف‌ها شمرده می‌شوند. فایل همان نسخهٔ قبلی است.','در این مثال، عامل شمارش را تغییر داده است. تفاوت فایل را ببین و با انتخاب شیر، عدد ۱ را امتحان کن.'][i]}</output>
    <figcaption>شکل ۲ · مسیر پررنگ مرحله‌های انجام‌شده در این شبیه‌سازی را نشان می‌دهد.</figcaption></>
}
function Files(){
 const [active,set]=useState(0);
 return <><header>پوشهٔ تمرینی <bdi dir="ltr">Documents / first-vibe</bdi></header>
 <div className="cf-files"><div dir="ltr">{['notes.txt','index.html'].map((v,i)=><button type="button" key={v} aria-pressed={active===i} onClick={()=>set(i)}>└ {v}</button>)}</div>
 <output aria-live="polite"><bdi dir="ltr">first-vibe/{active?'index.html':'notes.txt'}</bdi>
 {active?<><code dir="ltr">{'<h1>کارهای من</h1>'}</code><strong>کارهای من</strong></>:<span>با تیک زدن خرید نان، تماس با دوست باقی بماند.</span>}</output></div>
 <figcaption>شکل ۳ · یکی خواستهٔ تو را نگه می‌دارد، دیگری صفحه‌ای است که مرورگر نمایش می‌دهد.</figcaption></>
}
function Budget(){
 const [spend,set]=useState(250);
 const [fixed,fix]=useState(false);
 const result=spend<0?'خطای ورودی':number(fixed?1000-spend:Math.max(0,1000-spend));
 return <><header>بودجهٔ ثابت · ۱۰۰۰ تومان</header><div className="cf-choice">{[250,1000,1200,-1].map(n=><button key={n} type="button" aria-pressed={spend===n} onClick={()=>set(n)}><bdi dir="ltr">{number(n)}</bdi> تومان</button>)}</div>
 <output aria-live="polite">پاسخ {fixed?'اصلاح‌شده':'اولیه'} ‌ <strong><bdi dir="ltr">{result}</bdi></strong></output>
 <label><input type="checkbox" checked={fixed} onChange={()=>fix(!fixed)}/> نتیجه را پس از اصلاح قاعده ببین</label>
    <figcaption>شکل ۹ · هزینه را تغییر بده. کدام ورودی تفاوت نسخه‌ها را آشکار می‌کند؟</figcaption></>
}
export function CourseFigure({name}:{name:string}){
 const content=name==='shopping'?<Shopping/>:name==='agent'?<Agent/>:name==='files'?<Files/>:name==='budget'?<Budget/>:<CoursePractice name={name}/>;
 return content?<figure dir="rtl" className="vh-cf">{content}</figure>:null;
}
