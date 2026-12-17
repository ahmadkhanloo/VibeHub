import { useState } from 'react';

const changes = [
  { file: 'index.html', before: '<h1>Tasks</h1>', after: '<h1>Today’s tasks</h1>', expected: true },
  { file: 'index.html', before: '<button>Add task</button>', after: '', expected: false },
  { file: 'notes.txt', before: 'Weekly task list', after: '', expected: false },
];

export function ReviewPractice({fa}: {fa: boolean}) {
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const complete = changes.every((change, index) => answers[index] === change.expected);
  return <section className="vh-lesson-example space-y-3" aria-label={fa ? 'تمرین بررسی تغییرات' : 'Review changes exercise'}>
    <p>{fa ? 'فقط خواسته‌ای عنوان صفحه عوض شود و «Today’s tasks» را نشان بدهد. هر پیشنهاد را بررسی کن.' : 'You requested only a page title change to “Today’s tasks.” Review each suggested edit.'}</p>
    {changes.map(({file, before, after, expected}, index) => (
      <fieldset key={index} className="min-w-0 rounded-lg border border-border p-3">
        <legend className="px-2"><bdi dir="ltr">{file}</bdi> · {index + 1}</legend>
        <pre dir="ltr" className="my-2 overflow-x-auto rounded bg-surface-alt p-2 text-left"><code>{'- ' + before}{after && '\n+ ' + after}</code></pre>
        <div className="flex flex-wrap gap-2">
          {[true, false].map(answer => <button type="button" className="vh-button vh-button-secondary" key={String(answer)} aria-pressed={answers[index] === answer}
            onClick={() => setAnswers(previous => ({...previous, [index]: answer}))}>
            {answer ? (fa ? 'پذیرش' : 'Accept') : (fa ? 'رد' : 'Reject')}
          </button>)}
        </div>
        {answers[index] !== undefined && <p role="status">{answers[index] === expected
          ? (fa ? 'درست است. ' : 'Correct. ')
          : (fa ? 'دوباره مقایسه کن. ' : 'Compare again. ')}
          {expected ? (fa ? 'فقط عنوان عوض شده است.' : 'Only the title changes.')
            : (fa ? 'این حذف در خواستهٔ تو نبود.' : 'This deletion was outside your request.')}</p>}
      </fieldset>
    ))}
    {complete && <p role="status" className="text-success">{fa ? 'حالا نسخهٔ تمرینی را دوباره اجرا کن و افزودن یک کار را امتحان کن.' : 'Now run the practice version and verify that adding a task still works.'}</p>}
    <button type="button" className="vh-link" onClick={() => setAnswers({})}>{fa ? 'بازنشانی' : 'Reset'}</button>
  </section>;
}

export function TroubleshootPractice({fa}: {fa: boolean}) {
  const [selected, select] = useState(0);
  const symptoms = fa
    ? ['OpenCode پیدا نمی‌شود', 'مدل پاسخ نمی‌دهد', 'فایل را پیدا نمی‌کنم', 'صفحه باز می‌شود ولی دکمه کار نمی‌کند']
    : ['OpenCode is missing', 'The model does not reply', 'I cannot find the file', 'The page opens but the button fails'];
  const checks = fa
    ? ['خود OpenCode را از منوی شروع باز کن. اگر اجرا شد، شناسایی برنامه را در وایب‌هاب دوباره انجام بده.',
       'در همان پوشه یک پیام کوتاه بدون ویرایش بفرست. نام مدل، اتصال و سهمیهٔ ارائه‌دهنده را بررسی کن.',
       'نام پوشهٔ بالای پنجره را با Explorer تطبیق بده. نمایش پسوندها را روشن کن و نام کامل را بخوان.',
       'صفحه را تازه کن و همان کلیک را تکرار کن. در Console مرورگر اولین خطا را پیدا کن و نتیجهٔ واقعی و مورد انتظار را بنویس.']
    : ['Launch OpenCode from Start. If it runs, scan for it again in VibeHub.',
       'Send a short read-only message. Check the selected model, connectivity, and provider quota.',
       'Match the open folder to Explorer. Show filename extensions and read the full filename.',
       'Refresh and repeat the same click. Find the first browser Console error and describe the actual and expected results.'];
  return <section className="vh-lesson-example space-y-2" aria-label={fa ? 'راهنمای رفع مشکل' : 'Troubleshooting guide'}>
    <label className="block">{fa ? 'چه چیزی می‌بینی؟' : 'What do you see?'}
      <select className="block w-full rounded border border-border bg-surface-alt p-2" value={selected} onChange={event => select(Number(event.target.value))}>
        {symptoms.map((symptom, index) => <option key={symptom} value={index}>{symptom}</option>)}
      </select>
    </label>
    <p role="status">{checks[selected]}</p>
  </section>;
}
