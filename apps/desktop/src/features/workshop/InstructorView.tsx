import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

const agenda = [
  ['۱۵ دقیقه', '15 min', 'آمادگی', 'Readiness', 'desktop-agent-basics', 'هنرجو پوشهٔ تمرین را باز کند و دیدن فایل درست را تأیید کند.', 'Have the learner open the practice folder and point out the correct file.'],
  ['۳۰ دقیقه', '30 min', 'ساخت و تغییر', 'Build and revise', 'first-project', 'دو کار اضافه کند و فقط یکی را تیک بزند.', 'Have the learner add two items and check off only one.'],
  ['۲۰ دقیقه', '20 min', 'خطا و بازیابی', 'Diagnose and recover', 'debugging-with-agent', 'ورودی ۱۰ و ۲۰ را روی نسخهٔ خراب و سالم مقایسه کند.', 'Compare inputs 10 and 20 in the broken and working versions.'],
  ['۱۵ دقیقه', '15 min', 'تحویل به همتا', 'Peer handoff', 'release-basics', 'همتا از روی راهنما فایل را باز کند و آزمون را تکرار کند.', 'A peer opens the file from the instructions and repeats the check.'],
] as const;

export function InstructorView({ onExit }: { onExit: () => void }) {
  const { i18n } = useTranslation('workshop');
  const fa = i18n.resolvedLanguage?.startsWith('fa');
  const [size, setSize] = useState(100);
  return <section className="space-y-5" aria-labelledby="instructor-title" style={{ fontSize: `${size}%` }}>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 id="instructor-title" className="font-bold" style={{ fontSize: '1.4em' }}>{fa ? 'نمای مدرس' : 'Instructor view'}</h1>
      <button type="button" className="vh-button vh-button-secondary" onClick={onExit}>{fa ? 'بازگشت به کارگاه' : 'Back to workshop'}</button>
    </header>
    <label className="flex flex-wrap items-center gap-2">
      {fa ? 'اندازهٔ نوشته' : 'Text size'}
      <select value={size} onChange={event => setSize(Number(event.target.value))} className="rounded border border-border bg-surface-alt p-2">
        {[100, 125, 150, 200].map(value => <option value={value} key={value}>{value}%</option>)}
      </select>
    </label>
    <p>{fa ? 'مرور ۸۰ دقیقه‌ای برای اجرای آزمایشی. برای کلاس اصلی، برنامهٔ شش‌ساعته در صفحهٔ کارگاه است.' : 'An 80-minute rehearsal. The six-hour class schedule is on the workshop page.'}</p>
    <p className="text-sm text-muted">{fa ? 'این نما فقط دادهٔ ساختگی دارد و نام یا اطلاعات هنرجویان را ذخیره نمی‌کند.' : 'This view contains fictional sample data only and stores no student names or personal information.'}</p>
    <ol className="space-y-3">
      {agenda.map(([timeFa, timeEn, titleFa, titleEn, slug, taskFa, taskEn]) => <li key={slug} className="vh-card break-words">
        <h2 className="font-bold"><Link className="vh-link" to={'/learning/' + slug}>{fa ? titleFa : titleEn}</Link> · {fa ? timeFa : timeEn}</h2>
        <p>{fa ? taskFa : taskEn}</p>
      </li>)}
    </ol>
    <details className="vh-card">
      <summary className="cursor-pointer">{fa ? 'کلید پاسخ برای مدرس' : 'Facilitator answer key'}</summary>
      <p>{fa ? 'شمارنده باید یک کار باقی‌مانده نشان دهد. نسخهٔ خراب هزینه 01020 و نسخهٔ سالم 30 نشان می‌دهد. تحویل زمانی قابل قبول است که همتا بتواند فایل را مستقل باز کند.' : 'The task count is one remaining. The broken expense example returns 01020 and the working example returns 30. A peer should be able to open the handoff independently.'}</p>
    </details>
  </section>;
}
