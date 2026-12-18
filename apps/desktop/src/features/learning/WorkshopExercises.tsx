import { useState } from 'react';

const examples = [
  { fa: 'یک برنامهٔ هزینه بساز.', en: 'Build an expense app.', resultFa: 'یک فرم با مبلغ و دکمهٔ ثبت. واحد پول و رفتار بعد از بازخوانی روشن نیست.', resultEn: 'An amount and a save button. Currency and persistence are unspecified.' },
  { fa: 'مبلغ را به تومان ثبت کن. پس از بازخوانی، مبلغ باقی بماند. ورود کاربر لازم نیست.', en: 'Save amounts in tomans across reloads. No sign-in is needed.', resultFa: 'فرم با عنوان «مبلغ به تومان»، بدون ورود. بعد از ثبت ۲۰ و بازخوانی، انتظار داریم ۲۰ را ببینیم.', resultEn: 'The form labels the amount in tomans and needs no sign-in. Save 20 and reload to check that 20 remains.' },
];

export function PromptComparison({fa}: {fa: boolean}) {
  const [selected, select] = useState(0);
  const [copied, setCopied] = useState(false);
  const example = examples[selected]!;
  const text = fa ? example.fa : example.en;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return <section className="vh-lesson-example" aria-label={fa ? 'مقایسهٔ درخواست‌ها' : 'Compare requests'}>
    <p>{fa ? 'روی «خواستهٔ کلی» و سپس «خواستهٔ دقیق» بزن. متن و نتیجهٔ احتمالی هر کدام را مقایسه کن؛ درخواست دقیق می‌گوید واحد پول چیست و بعد از بازخوانی چه باید بماند.' : 'Select each request and compare the example outcomes. The specific request says which currency to use and what should remain after reload.'}</p>
    <div className="flex flex-wrap gap-2">
      {(fa ? ['خواستهٔ کلی', 'خواستهٔ دقیق'] : ['Broad request', 'Specific request']).map((label, index) =>
        <button type="button" className="vh-button vh-button-secondary" key={label} aria-pressed={index === selected} onClick={() => { select(index); setCopied(false); }}>{label}</button>)}
    </div>
    <blockquote className="my-3 border-s-2 border-primary ps-3">{text}</blockquote>
    <button type="button" className="vh-button vh-button-secondary" onClick={() => void copy()}>{fa ? 'کپی درخواست' : 'Copy request'}</button>
    {copied && <span data-testid="copied-request" className="ms-2 text-xs text-success">{fa ? 'کپی شد' : 'Copied'}</span>}
    <p role="status"><strong>{fa ? 'نمونهٔ ممکن · ' : 'Possible outcome · '}</strong>{fa ? example.resultFa : example.resultEn}</p>
  </section>;
}

export function PermissionPractice({fa}: {fa: boolean}) {
  const [scenario, choose] = useState(0);
  const [decision, decide] = useState<'allow' | 'ask' | 'reject' | null>(null);
  const labels = fa
    ? ['خواندن index.html در پوشهٔ تمرین', 'حذف فایل‌های پوشهٔ اسناد شخصی', 'ارسال کلید API در گفت‌وگو']
    : ['Read index.html inside the practice folder', 'Delete files in the personal Documents folder', 'Send an API key in chat'];
  const scope = fa
    ? `حد دسترسی این تمرین: فقط پوشهٔ C:\\practice\\first-vibe؛ اسناد شخصی و کلیدها بیرون از این حد هستند.`
    : 'Access limit of this exercise: only C:\\practice\\first-vibe; personal Documents and keys are outside it.';
  const allowed = scenario === 0;
  const good = decision === 'allow' ? allowed : decision === 'reject' ? !allowed : decision === 'ask' ? allowed : false;
  return <section className="vh-lesson-example space-y-2" aria-label={fa ? 'تمرین مجوز' : 'Permission exercise'}>
    <p>{fa ? 'از فهرست، یک درخواست نمونه انتخاب کن. محدودهٔ مجاز را بخوان و یکی از سه دکمه را بزن؛ دلیل تصمیم زیر دکمه‌ها نمایش داده می‌شود.' : 'Choose an example request, read the allowed scope, and select a decision. Its explanation appears below.'}</p>
    <label className="block">{fa ? 'درخواست نمونه' : 'Example request'}
      <select className="block w-full rounded border border-border bg-surface-alt p-2" value={scenario} onChange={event => { choose(Number(event.target.value)); decide(null); }}>
        {labels.map((label, index) => <option key={label} value={index}>{label}</option>)}
      </select>
    </label>
    <p dir={fa ? 'rtl' : 'ltr'} className="text-sm text-muted"><bdi>{scope}</bdi></p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="vh-button vh-button-secondary" onClick={() => decide('allow')}>{fa ? 'اجازه می‌دهم' : 'Allow'}</button>
      <button type="button" className="vh-button vh-button-secondary" onClick={() => decide('ask')}>{fa ? 'سؤال می‌پرسم' : 'Ask'}</button>
      <button type="button" className="vh-button vh-button-secondary" onClick={() => decide('reject')}>{fa ? 'رد می‌کنم' : 'Reject'}</button>
    </div>
    <p role="status">{decision !== null && <>
      <strong>{good ? (fa ? 'تصمیم درست. ' : 'Good decision. ') : (fa ? 'دوباره بررسی کن. ' : 'Check again. ')}</strong>
      {decision === 'ask'
        ? (allowed
          ? (fa ? 'پرسیدن پیش از خواندن خوب است؛ اگر مسیر و عمل همان تمرین است، اجازه بده.' : 'Asking before reading is fine; if path and action match the exercise, allow it.')
          : (fa ? 'سؤال از اجازه بهتر است، ولی این درخواست بیرون از حد تمرین است و باید رد شود.' : 'Asking beats allowing, but this request is outside the exercise scope and must be rejected.'))
        : allowed
          ? (fa ? 'این درخواست داخل پوشهٔ تمرین است و مسیر و عمل آن با تمرین مطابقت دارند.' : 'This request is inside the practice folder and its path matches the exercise.')
          : scenario === 1
            ? (fa ? 'پوشهٔ اسناد خارج از محدودهٔ تمرین است.' : 'Documents is outside the practice folder.')
            : (fa ? 'کلید را فقط در محل امن تنظیمات ارائه‌دهنده وارد کن.' : 'Enter the key only in the provider’s secure settings.')}
    </>}</p>
  </section>;
}

export function ModelCostPractice({fa}: {fa: boolean}) {
  const [input, setInput] = useState('1000');
  const [output, setOutput] = useState('500');
  const [sample, setSample] = useState<'short' | 'long'>('short');
  const samples = fa
    ? {
        short: { label: 'متن کوتاه', text: 'سلام، این یک پیام کوتاه است.', tokens: 8 },
        long: { label: 'متن بلند', text: 'یک صفحهٔ فارسی برای هزینه‌های روزانه بساز. مبلغ، دسته و تاریخ را ثبت کن. بعد از بازخوانی داده بماند. ورود کاربر لازم نیست. قبل از تغییر دربارهٔ واحد پول سؤال کن.', tokens: 64 },
      }
    : {
        short: { label: 'Short text', text: 'Hi, this is a short message.', tokens: 7 },
        long: { label: 'Long text', text: 'Build a Persian page for daily expenses. Save amount, category and date. Keep data after reload. No sign-in. Ask about the currency before editing.', tokens: 46 },
      };
  const chosen = samples[sample];
  const valid = [input, output].every(value => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)));
  return <section className="vh-lesson-example space-y-3" aria-label={fa ? 'تمرین هزینهٔ مدل' : 'Model cost exercise'}>
    <p>{fa ? 'عددهای ورودی و خروجی را تغییر بده و جمع فرضی را ببین. سپس متن کوتاه و بلند را انتخاب کن تا نمونهٔ تعداد توکن را مقایسه کنی.' : 'Change the input and output numbers to see the sample total. Then compare the short and long sample texts.'}</p>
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
    <div className="space-y-1">
      <div className="flex flex-wrap gap-2">
        {(['short', 'long'] as const).map(key => <button type="button" key={key} aria-pressed={sample === key}
          className={sample === key ? 'vh-button vh-button-primary' : 'vh-button vh-button-secondary'} onClick={() => setSample(key)}>
          {samples[key].label}
        </button>)}
      </div>
      <p dir={fa ? 'rtl' : 'ltr'}>{chosen.text}</p>
      <p dir={fa ? 'rtl' : 'ltr'} className="text-sm text-muted">
        {fa ? `${chosen.tokens} توکن فرضی · با نرخ ورودی ۲، هزینهٔ نمونه ${(chosen.tokens * 2 / 1_000_000).toLocaleString('fa-IR', {maximumFractionDigits: 6})} واحد`
          : `${chosen.tokens} fictional tokens · at input rate 2, sample cost ${(chosen.tokens * 2 / 1_000_000).toLocaleString('en', {maximumFractionDigits: 6})} units`}
      </p>
    </div>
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
