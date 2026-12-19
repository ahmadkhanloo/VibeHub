import {useState} from 'react';
import {taskExample} from './taskExample';

const scenarios: Record<string,[string,...[string,string,string][]]> = {
 workspace:['شبیه‌سازی · کدام پوشه را باز کرده‌ای؟',
 ['Documents','Documents → first-vibe → notes.txt','یک سطح بالاتر ایستاده‌ای. برای تمرین فقط first-vibe را باز کن.'],
 ['first-vibe','first-vibe → notes.txt','درست است. نام کار دوم را با متن فایل روی دیسک تطبیق بده.'],
 ['Downloads','Downloads → setup.exe','اینجا فایل نصب است. برای پیدا کردن یادداشت به Documents برگرد.']],
 terminal:['پیش‌بینی کن هر فرمان چه چیزی نشان می‌دهد',
 ['Get-Location','C:\\Practice\\first-vibe','این نشانی نمونه است. نام پوشهٔ پایانی را با رایانهٔ خودت مقایسه کن.'],
 ['Get-ChildItem','index.html     notes.txt','این دو فایل باید کنار هم باشند. اگر فقط نام first-vibe را می‌بینی، هنوز واردش نشده‌ای.'],
 ['Get-Content notes.txt','کارهای من · خرید نان · تماس با دوست','متن فایل را می‌خواند. اگر نام کارها را تغییر داده‌ای، نتیجهٔ تو هم فرق دارد.']],
 stage:['از روی دیسک تا ثبت در تاریخچه',
 ['ذخیره','notes.txt    →    ??','فایل روی دیسک هست، ولی Git هنوز آن را دنبال نمی‌کند.'],
 ['git add','notes.txt    →    A','نسخهٔ فعلی برای ثبت انتخاب شده است. اگر دوباره ویرایشش کنی باید تغییر جدید را هم انتخاب کنی.'],
 ['git commit','main    ●    Add first note','اکنون ثبت محلی داری. تا وقتی چیزی عوض نشده، وضعیت باید پاک باشد.']],
 tests:['کدام تغییر آزمون کسری بودجه را می‌شکند؟',
 ['تفریق','1000 − 1200 = −200','درست است. علامت منفی کسری بودجه را نشان می‌دهد.'],
 ['جمع','1000 + 1200 = 2200','آزمون عدد متفاوتی می‌بیند. عمل حسابی را بررسی کن.'],
 ['حذف عدد منفی','max(0, −200) = 0','برنامه بدون خطای اجرایی تمام می‌شود ولی کسری را پنهان می‌کند.']],
 layout:['فایل آزمون تابع را از کجا پیدا می‌کند؟',
 ['قبل از انتقال','budget.py\ntest_budget.py','در یک پوشه‌اند. خط وارد کردن تابع با from budget شروع می‌شود.'],
 ['بعد از انتقال','budget_tracker/\n  ├─ __init__.py\n  └─ budget.py\ntests/\n  └─ test_budget.py','اکنون مسیر تابع budget_tracker.budget است. فرمان آزمون را از پوشهٔ بالای هر دو اجرا کن.']],
 review:['بازبینی تغییر پیشنهادی برای ماندهٔ بودجه',
 ['نسخهٔ قبلی','return budget - spending','برای ۱۰۰۰ و ۱۲۰۰ نتیجه منفی ۲۰۰ است.'],
 ['نام‌گذاری','remaining = budget - spending\nreturn remaining','نتیجه حفظ می‌شود. آیا نام تازه در این تابع کوتاه به فهم کمک می‌کند؟'],
 ['تغییر پنهان','return abs(budget - spending)','رد کن. abs علامت منفی را حذف می‌کند و کسری را به ماندهٔ مثبت تبدیل می‌کند.']],
 branch:['یک یادداشت در دو شاخه',
 ['main','A ─── B ─── C','سه ثبت محلی درس ۸. شاخهٔ تازه از آخرین ثبت شروع می‌شود.'],
 ['practice/agent-note','A ─── B ─── C   main\n             ╲\n              D   practice/agent-note','فقط شاخهٔ تمرینی ثبت D را دارد. پیش از ادغام آن را بررسی کن.'],
 ['مقایسه','main ... practice/agent-note\n+ Reviewed the note','تغییر پیشنهادی یک خط است. ارسال شاخه به‌تنهایی آن را وارد main نمی‌کند.']],
 skill:['نمونهٔ اجرای راهنمای بازبینی',
 ['ورودی','budget = 1000    spending = 1200','راهنما ابتدا می‌پرسد کسری باید نشان داده شود یا نه.'],
 ['انتظار','expected = -200','قاعدهٔ درس ۹ را قبل از دیدن جواب ثبت می‌کنی.'],
 ['گزارش','actual = 0     expected = -200','اختلاف را همراه ورودی گزارش کن. بدون درخواست صاحب پروژه هیچ فایلی را تغییر نده.']],
 provider:['پیام ارسال نشد. از کجا شروع کنیم؟',
 ['نشانی','https://gateway.example/v1','این نشانی نمایشی است. نشانی واقعی و نوع اتصال را از ارائه‌دهنده بگیر.'],
 ['شناسهٔ مدل','model = provider-model-id','این فقط یک جای‌خالی است. اگر مدل پیدا نمی‌شود، شناسه و دسترسی حسابت را بررسی کن.'],
 ['اعتبارنامه','EXTERNAL_API_KEY   →   ••••••••','نام متغیر را می‌توان نوشت. مقدار واقعی کلید را در گفت‌وگو، تصویر یا فایل پروژه نگذار.']],
 server:['مرورگر از کجا صفحه را می‌گیرد؟',
 ['باز کردن فایل','file:///…/demo/index.html','مرورگر فایل را می‌خواند. برای این روش لازم نیست سرور روشن باشد.'],
 ['سرور روشن','http://127.0.0.1:3000','مرورگر از برنامهٔ محلی روی درگاه ۳۰۰۰ صفحه را درخواست می‌کند.'],
 ['پس از توقف','Ctrl + C    →    Ctrl + R','پس از توقف، درخواست تازه به سرور پاسخ نمی‌گیرد. فایل هنوز روی دیسک است.']],
 release:['از کد ثبت‌شده تا بستهٔ تحویل',
 ['نسخه','v0.1.0 → commit','برچسب به ثبت مشخصی اشاره می‌کند. ویرایش ذخیره‌شده ولی ثبت‌نشده داخل آن نیست.'],
 ['بسته','budget-0.1.0.zip\n  ├─ README.txt\n  ├─ budget_tracker/\n  └─ tests/','پوشهٔ تاریخچه و فایل‌های شخصی لازم نیستند. فایل‌های انتخاب‌شده را بررسی کن.'],
 ['آزمون مستقل','Ran 3 tests\nOK','این انتظار برای کسی است که تمرین سوم درس ۱۰ را انجام داده است. صفر آزمون، تأیید برنامه نیست.']]
};
function Form(){
 const [v,set]=useState('');
 const [result,show]=useState('');
 return <form onSubmit={e=>{e.preventDefault();const raw=v.trim().replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776));
 show(!raw?'کادر هزینه را پر کن.':!/^\d+$/.test(raw)||!Number.isSafeInteger(+raw)?'هزینه باید عدد صحیح و نامنفی باشد.':'مانده: '+(1000-Number(raw)).toLocaleString('fa-IR')+' تومان')}}>
 <header>بودجهٔ روزانه · ۱۰۰۰ تومان</header><label>هزینه به تومان<input type="text" value={v} onChange={e=>{set(e.target.value);show('')}}/></label>
 <button type="submit">محاسبه</button><output aria-live="polite">{result||'برای شروع ۲۵۰ را امتحان کن.'}</output>
 <figcaption>عدد ۱۲۰۰، مقدار منفی و کادر خالی را هم امتحان کن. پس از خطا، لازم نیست از نو بنویسی.</figcaption></form>
}
export function CoursePractice({name}:{name:string}){
 const [step,choose]=useState(0);
 if(name==='form')return <Form/>;
 if(name==='tasks')return <><iframe className="cf-demo" title="تمرین زندهٔ کارهای من" sandbox="allow-scripts allow-forms" srcDoc={taskExample}/><a href={'data:text/html;charset=utf-8,'+encodeURIComponent(taskExample)} download="index.html">دریافت نمونهٔ کامل index.html</a><figcaption>این نمونه داخل همین صفحه اجرا می‌شود. با بازخوانی، فهرست پاک می‌شود.</figcaption></>;
 const recipe=scenarios[name];
 if(!recipe)return null;
 const [title,...options]=recipe;
 const selected=options[step]??options[0]!;
 return <><header>{title}</header><div className="cf-choice">{options.map(([label],i)=><button type="button" key={label} aria-pressed={i===step} onClick={()=>choose(i)}>{label}</button>)}</div>
 <output aria-live="polite"><bdi className="cf-sample" dir="ltr">{selected[1]}</bdi>{selected[2]}</output><figcaption>نمونهٔ تعاملی · انتخاب‌ها فقط این شکل را تغییر می‌دهند.</figcaption></>
}
