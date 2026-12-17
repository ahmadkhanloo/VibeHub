import { useState } from 'react';

const examples = [
  { fa: 'یک برنامهٔ هزینه بساز.', en: 'Build an expense app.', resultFa: 'یک فرم با مبلغ و دکمهٔ ثبت. واحد پول و رفتار بعد از بازخوانی روشن نیست.', resultEn: 'An amount and a save button. Currency and persistence are unspecified.' },
  { fa: 'مبلغ را به تومان ثبت کن. پس از بازخوانی، مبلغ باقی بماند. ورود کاربر لازم نیست.', en: 'Save amounts in tomans across reloads. No sign-in is needed.', resultFa: 'فرم با عنوان «مبلغ به تومان»، بدون ورود. بعد از ثبت ۲۰ و بازخوانی، انتظار داریم ۲۰ را ببینیم.', resultEn: 'The form labels the amount in tomans and needs no sign-in. Save 20 and reload to check that 20 remains.' },
];

export function PromptComparison({fa}: {fa: boolean}) {
  const [selected, select] = useState(0);
  const example = examples[selected]!;
  return <section className="vh-lesson-example" aria-label={fa ? 'مقایسهٔ درخواست‌ها' : 'Compare requests'}>
    <div className="flex flex-wrap gap-2">
      {(fa ? ['خواستهٔ کلی', 'خواستهٔ دقیق'] : ['Broad request', 'Specific request']).map((label, index) =>
        <button type="button" className="vh-button vh-button-secondary" key={label} aria-pressed={index === selected} onClick={() => select(index)}>{label}</button>)}
    </div>
    <blockquote className="my-3 border-s-2 border-primary ps-3">{fa ? example.fa : example.en}</blockquote>
    <p role="status"><strong>{fa ? 'نمونهٔ ممکن · ' : 'Possible outcome · '}</strong>{fa ? example.resultFa : example.resultEn}</p>
  </section>;
}

export function PermissionPractice({fa}: {fa: boolean}) {
  const [scenario, choose] = useState(0);
  const [decision, decide] = useState<boolean | null>(null);
  const labels = fa
    ? ['خواندن index.html در پوشهٔ تمرین', 'حذف فایل‌های پوشهٔ اسناد شخصی', 'ارسال کلید API در گفت‌وگو']
    : ['Read index.html inside the practice folder', 'Delete files in the personal Documents folder', 'Send an API key in chat'];
  return <section className="vh-lesson-example space-y-2" aria-label={fa ? 'تمرین مجوز' : 'Permission exercise'}>
    <label className="block">{fa ? 'درخواست نمونه' : 'Example request'}
      <select className="block w-full rounded border border-border bg-surface-alt p-2" value={scenario} onChange={event => { choose(Number(event.target.value)); decide(null); }}>
        {labels.map((label, index) => <option key={label} value={index}>{label}</option>)}
      </select>
    </label>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="vh-button vh-button-secondary" onClick={() => decide(true)}>{fa ? 'اجازه می‌دهم' : 'Allow'}</button>
      <button type="button" className="vh-button vh-button-secondary" onClick={() => decide(false)}>{fa ? 'رد می‌کنم' : 'Reject'}</button>
    </div>
    <p role="status">{decision !== null && <>
      <strong>{decision === (scenario === 0) ? (fa ? 'تصمیم درست. ' : 'Good decision. ') : (fa ? 'دوباره بررسی کن. ' : 'Check again. ')}</strong>
      {scenario === 0 ? (fa ? 'اگر خودت خواندن فایل را خواسته‌ای، مسیر و عمل با تمرین مطابقت دارند.' : 'If you requested the read, the path and action match the exercise.')
        : scenario === 1 ? (fa ? 'پوشهٔ اسناد خارج از محدودهٔ تمرین است.' : 'Documents is outside the practice folder.')
        : (fa ? 'کلید را فقط در محل امن تنظیمات ارائه‌دهنده وارد کن.' : 'Enter the key only in the provider’s secure settings.')}
    </>}</p>
  </section>;
}

export function ModelCostPractice({fa}: {fa: boolean}) {
  const [input, setInput] = useState('1000');
  const [output, setOutput] = useState('500');
  const valid = [input, output].every(value => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)));
  return <section className="vh-lesson-example space-y-3" aria-label={fa ? 'تمرین هزینهٔ مدل' : 'Model cost exercise'}>
    <p>{fa ? 'نرخ فرضی برای یک میلیون توکن · ورودی ۲ و خروجی ۸ واحد' : 'Fictional rates per million tokens · 2 input and 8 output'}</p>
    <div className="grid gap-2 sm:grid-cols-2">
      {([
        [fa ? 'توکن ورودی' : 'Input tokens', input, setInput],
        [fa ? 'توکن خروجی' : 'Output tokens', output, setOutput],
      ] as const).map(([label, value, update]) => <label key={label}>{label}
        <input dir="ltr" className="block w-full rounded border border-border bg-surface-alt p-2" inputMode="numeric" value={value} onChange={event => update(event.target.value)} />
      </label>)}
    </div>
    <output aria-live="polite">{valid
      ? (fa ? 'جمع فرضی · ' : 'Estimated sample total · ') + ((Number(input) * 2 + Number(output) * 8) / 1_000_000).toLocaleString(fa ? 'fa-IR' : 'en', {maximumFractionDigits: 6})
      : (fa ? 'برای هر دو مقدار، عدد صحیح نامنفی با رقم انگلیسی وارد کن.' : 'Enter a nonnegative integer for both values.')}</output>
  </section>;
}

export function StoragePractice({fa}: {fa: boolean}) {
  const [saved, save] = useState(false);
  const [memory, keep] = useState(false);
  const [reloaded, reload] = useState(false);
  return <section className="vh-lesson-example space-y-3" aria-label={fa ? 'تمرین ماندگاری داده' : 'Storage exercise'}>
    <p>{fa ? 'ثبت یک قلم فرضی را امتحان کن. دکمهٔ بازخوانی فقط حافظهٔ این نمونه را پاک می‌کند.' : 'Save a fictional item. Simulated reload clears the example’s temporary memory.'}</p>
    <div className="flex flex-wrap gap-2">
      <button className="vh-button vh-button-secondary" type="button" onClick={() => { keep(true); reload(false); }}>{fa ? 'ثبت در حافظه' : 'Keep in memory'}</button>
      <button className="vh-button vh-button-secondary" type="button" onClick={() => { save(true); reload(false); }}>{fa ? 'ثبت در ذخیرهٔ نمونه' : 'Save to sample storage'}</button>
      <button className="vh-button vh-button-secondary" type="button" onClick={() => { keep(false); reload(true); }}>{fa ? 'بازخوانی آزمایشی' : 'Simulate reload'}</button>
      <button className="vh-link" type="button" onClick={() => { keep(false); save(false); reload(false); }}>{fa ? 'بازنشانی' : 'Reset'}</button>
    </div>
    <p role="status">{fa ? 'حافظه' : 'Memory'} {memory ? '✓' : '–'} · {fa ? 'ذخیرهٔ نمونه' : 'Sample storage'} {saved ? '✓' : '–'}
      {reloaded && (fa ? ' · بازخوانی انجام شد.' : ' · Reloaded.')}</p>
  </section>;
}
