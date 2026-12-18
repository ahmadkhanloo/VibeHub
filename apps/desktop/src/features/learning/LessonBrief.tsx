import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Clock, Flag, ListChecks, LifeBuoy, RotateCcw, Sparkles } from 'lucide-react';
import { lessonMeta } from '@/lib/lesson-meta';
import { lessonGlossary } from '@/lib/lesson-glossary';
import { lessonResult } from '@/lib/lesson-results';
import { usePersistentState } from '@/lib/lesson-state';

// The visible contract of a lesson: what it is for, how long it takes, what the
// student must already have, the finished result, a checklist they tick
// themselves, the vocabulary used below and help that opens in stages. The
// article keeps the prose; this card keeps the parts a beginner needs before
// starting and before marking the lesson done.

export function LessonBrief({ id, fa, position, total, nextTitle }: {
  id: string;
  fa: boolean;
  position: number;
  total: number;
  nextTitle?: string;
}) {
  const meta = lessonMeta(id);
  const terms = lessonGlossary(id);
  const result = lessonResult(id);
  const [checked, setChecked] = usePersistentState<Record<number, boolean>>(`${id}.checklist`, {});
  const [openTerm, setOpenTerm] = useState<string | null>(null);
  if (!meta) return null;
  const checklist = fa ? meta.checklist.fa : meta.checklist.en;
  const hints = fa ? meta.hints.fa : meta.hints.en;
  const help = fa ? meta.help.fa : meta.help.en;
  const done = checklist.filter((_, index) => checked[index]).length;
  const format = (value: number) => new Intl.NumberFormat(fa ? 'fa-IR' : 'en-US').format(value);
  const termLabel = (term: typeof terms[number]) => fa ? term.fa : term.en;

  return <section className="vh-lesson-brief" aria-label={fa ? 'قرارداد درس' : 'Lesson contract'}
    onKeyDown={event => { if (event.key === 'Escape') setOpenTerm(null); }}>
    <header className="vh-lesson-brief-head">
      <p className="vh-lesson-brief-kicker">
        {fa ? `درس ${format(position)}/${format(total)}` : `Lesson ${format(position)}/${format(total)}`}
      </p>
      <h2>{fa ? 'هدف این درس' : 'Goal of this lesson'}</h2>
      <p>{fa ? meta.output.fa : meta.output.en}</p>
    </header>

    <figure className="vh-lesson-result" role="note" aria-label={fa ? 'نمای نتیجهٔ هدف' : 'Target result preview'}>
      {result && <img src={result.src} alt={fa ? result.caption.fa : result.caption.en} />}
      <figcaption>
        <strong>{fa ? 'نمونهٔ نتیجه، پیش از دستورها' : 'Result sample, before the steps'}</strong>
        {result && <span>{fa ? result.caption.fa : result.caption.en}</span>}
        <span>{fa ? meta.deliverable.fa : meta.deliverable.en}</span>
      </figcaption>
    </figure>

    <dl className="vh-lesson-facts">
      <div>
        <dt><Clock size={15} aria-hidden="true" />{fa ? 'زمان' : 'Time'}</dt>
        <dd>{fa ? `${format(meta.minutes)} دقیقه` : `${format(meta.minutes)} minutes`}</dd>
      </div>
      <div>
        <dt><ListChecks size={15} aria-hidden="true" />{fa ? 'پیش‌نیاز' : 'Before you start'}</dt>
        <dd>{fa ? meta.prerequisite.fa : meta.prerequisite.en}</dd>
      </div>
      <div>
        <dt><Flag size={15} aria-hidden="true" />{fa ? 'خروجی' : 'Finished result'}</dt>
        <dd>{fa ? meta.deliverable.fa : meta.deliverable.en}</dd>
      </div>
    </dl>

    {terms.length > 0 && <section className="vh-lesson-glossary" aria-label={fa ? 'واژه‌نامهٔ این درس' : 'Vocabulary in this lesson'}>
      <h3>{fa ? 'واژه‌های این درس' : 'Words in this lesson'}</h3>
      <ul>
        {terms.map(term => <li key={term.id}>
          <button type="button" aria-expanded={openTerm === term.id} aria-controls={`term-${id}-${term.id}`}
            onClick={() => setOpenTerm(openTerm === term.id ? null : term.id)}>
            <bdi>{termLabel(term)}</bdi><span aria-hidden="true">{openTerm === term.id ? '−' : '+'}</span>
          </button>
          {openTerm === term.id && <div id={`term-${id}-${term.id}`} className="vh-term-panel" role="region" aria-label={termLabel(term)}>
            {!fa && <p className="vh-term-say">{term.say}</p>}
            {fa && term.say !== term.fa && <p className="vh-term-say">{fa ? 'تلفظ: ' : 'Say: '}<bdi>{term.say}</bdi></p>}
            <p>{fa ? term.definition.fa : term.definition.en}</p>
            <p className="vh-term-example">{fa ? 'نمونه: ' : 'Example: '}{fa ? term.example.fa : term.example.en}</p>
            <Link className="vh-link" to={'/learning/' + term.lesson}>{fa ? 'درس مرتبط' : 'Related lesson'}</Link>
          </div>}
        </li>)}
      </ul>
    </section>}

    <fieldset className="vh-lesson-checklist">
      <legend>{fa ? 'چک‌لیست پایان درس' : 'Finish checklist'}</legend>
      <p className="vh-lesson-checklist-count" role="status">
        {fa ? `${format(done)} از ${format(checklist.length)} مورد را خودت تأیید کردی.` : `You confirmed ${format(done)} of ${format(checklist.length)}.`}
      </p>
      {checklist.map((item, index) => <label key={item} className="vh-lesson-check">
        <input type="checkbox" checked={!!checked[index]} onChange={() => setChecked({ ...checked, [index]: !checked[index] })} />
        <span aria-hidden="true">{checked[index] ? <CheckCircle2 size={17} /> : <Circle size={17} />}</span>
        <span>{item}</span>
      </label>)}
      {done === checklist.length && <p role="status" className="vh-lesson-check-done">
        {fa ? `آماده‌ای. ${nextTitle ? `درس بعد: ${nextTitle}` : 'این آخرین درس مسیر است.'}` : `Ready. ${nextTitle ? `Next: ${nextTitle}` : 'This is the last lesson in the path.'}`}
      </p>}
      <button type="button" className="vh-lesson-reset" onClick={() => setChecked({})}>
        <RotateCcw size={14} aria-hidden="true" />{fa ? 'پاک کردن چک‌لیست' : 'Clear checklist'}
      </button>
    </fieldset>

    <details className="vh-lesson-help">
      <summary><LifeBuoy size={16} aria-hidden="true" />{fa ? 'گیر کردم' : 'I am stuck'}</summary>
      <ol className="vh-lesson-troubleshoot">
        <li><strong>{fa ? '۱. نشانه' : '1. Symptom'}</strong> {hints[0]}</li>
        <li><strong>{fa ? '۲. بررسی ساده' : '2. Simple check'}</strong> {help[0]}</li>
        <li><strong>{fa ? '۳. اقدام' : '3. Action'}</strong> {hints[1]}</li>
        <li><strong>{fa ? '۴. آزمون مجدد' : '4. Retest'}</strong> {hints[2]}</li>
      </ol>
      <details>
        <summary>{fa ? 'یک قدم نزدیک‌تر' : 'One step closer'}</summary>
        <p>{help[1]}</p>
      </details>
      <details>
        <summary>{fa ? 'نمونهٔ پاسخ' : 'A sample answer'}</summary>
        <p className="vh-lesson-sample">{help[2]}</p>
      </details>
      <p className="vh-lesson-help-note">{fa ? 'نمونه پاسخ را عیناً کپی نکن؛ با پروژهٔ خودت تطبیق بده.' : 'Do not copy the sample as-is; adapt it to your own project.'}</p>
    </details>

    <details className="vh-lesson-advanced">
      <summary><Sparkles size={15} aria-hidden="true" />{fa ? 'اختیاری و پیشرفته' : 'Optional and advanced'}</summary>
      <p>{fa ? 'این بخش برای پایان مسیر ضروری نیست. اگر وقت داشتی، یک تغییر تازه را بدون پاسخ آماده روی همان پروژه امتحان کن.' : 'This part is not required to finish the path. With time left, try one new change on the same project without a ready answer.'}</p>
      <p className="vh-lesson-next">
        <Link className="vh-link" to="/workshop">{fa ? 'یک پروژهٔ سخت‌تر از بستهٔ آفلاین' : 'A harder project from the offline pack'}</Link>
        <span aria-hidden="true"> · </span>
        <Link className="vh-link" to="/learning?view=reference">{fa ? 'یک منبع تخصصی برای ادامه' : 'A reference source to continue'}</Link>
      </p>
    </details>
  </section>;
}
