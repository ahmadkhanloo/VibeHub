import { useId, useRef, useState } from 'react';
import { MarkdownContent } from '@/components/MarkdownContent';
import { PermissionPractice } from './WorkshopExercises';
import { ReviewPractice, TroubleshootPractice } from './ReviewPractice';

const stepHints = [
  ['اگر پوشه را پیدا نمی‌کنی، اول فایل فشرده را استخراج کن و پوشه‌ای را پیدا کن که index.html داخل آن است.', 'If the folder is missing, extract the archive and find the folder containing index.html.'],
  ['اگر پاسخ نمی‌آید، نام مدل انتخاب‌شده و پیام خطای اتصال را بررسی کن.', 'If you get no reply, check the selected model and the connection error.'],
  ['اول یک کار موجود را تیک بزن. شمارنده باید یک واحد کم شود.', 'Check one existing task first. The counter should decrease by one.'],
  ['اگر بیش از یک فایل تغییر کرده، فهرست تغییرات را باز کن و نام هر فایل را با طرح مقایسه کن.', 'If more than one file changed, open the change list and compare the file names with your plan.'],
  ['همان دو عدد را در هر دو نسخه وارد کن تا بتوانی محل اختلاف را پیدا کنی.', 'Enter the same two numbers in both versions to isolate the difference.'],
  ['با کپی سالم شروع کن. فقط یک تغییر بده و یک آزمون که نتیجه‌اش روشن است بنویس.', 'Start with a working copy. Make one change and write one check with a clear expected result.'],
] as const;

export function OpenCodeLesson({
  source,
  fa,
  onError,
}: {
  source: string;
  fa: boolean;
  onError: (error: unknown) => void;
}) {
  const [active, select] = useState(0);
  const id = useId();
  const progress = useRef<HTMLDivElement>(null);
  // Only numbered H2 headings are steps. Nested troubleshooting headings stay in their step.
  const parts = source.split(/(?=^## [۱-۹1-9][.،] )/m);
  const steps = parts.slice(1).map((text, index) => ({
    title: (text.split('\n', 1)[0] ?? '').replace(/^## [۱-۹1-9][.،] /, ''),
    body: index === 0 ? (parts[0] ?? '') + text : text,
  }));
  if (!steps.length) return <LessonBody source={source} fa={fa} onError={onError} />;
  const current = Math.min(active, steps.length - 1);
  const number = new Intl.NumberFormat(fa ? 'fa-IR' : 'en-US');
  const move = (index: number) => {
    select(index);
    progress.current?.focus();
  };
  return (
    <div className="vh-course-layout">
      <nav aria-label={fa ? 'گام‌های درس OpenCode' : 'OpenCode lesson steps'}>
        <ol className="vh-course-steps">
          {steps.map(({ title }, index) => (
            <li key={title}>
              <button type="button" aria-current={index === current ? 'step' : undefined}
                aria-controls={`${id}-${index}`} onClick={() => move(index)}>
                <span aria-hidden="true">{number.format(index + 1)}</span>{title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className="vh-course-stage">
        <div ref={progress} tabIndex={-1} aria-live="polite" className="text-sm font-semibold text-primary">
          {fa ? 'گام ' : 'Step '}{number.format(current + 1)}{fa ? ' از ' : ' of '}{number.format(steps.length)}
        </div>
        {steps.map(({ body, title }, index) => (
          <section key={title} id={`${id}-${index}`} aria-label={title} hidden={current !== index}>
            <LessonBody source={body} fa={fa} onError={onError} prefix={'step-' + index} />
            {stepHints[index] && <details className="my-3 rounded-lg border border-border bg-surface-alt p-3">
              <summary className="cursor-pointer font-semibold">{fa ? 'گیر کردم' : 'I’m stuck'}</summary>
              <p className="mt-2">{stepHints[index][fa ? 0 : 1]}</p>
            </details>}
          </section>
        ))}
        <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4">
          <button type="button" className="vh-button vh-button-secondary" disabled={current === 0}
            onClick={() => move(current - 1)}>{fa ? 'گام قبلی' : 'Previous step'}</button>
          <button type="button" className="vh-button vh-button-primary" disabled={current === steps.length - 1}
            onClick={() => move(current + 1)}>{fa ? 'گام بعدی' : 'Next step'}</button>
        </div>
      </div>
    </div>
  );
}

function LessonBody({ source, fa, onError, prefix = 'lesson' }: Parameters<typeof OpenCodeLesson>[0] & { prefix?: string }) {
  return (
    <>
      {source.split(/<!-- practice:(model|tasks|expenses|permissions|review|troubleshoot|plan-build) -->/).map((part, i) => {
        if (i % 2 === 0) return <MarkdownContent key={i} sectionPrefix={`${prefix}-opencode-${i}`} source={part.trim()} onError={onError} />;
        if (part === 'model') return <ModelTour key={i} fa={fa} />;
        if (part === 'tasks') return <TaskDemo key={i} fa={fa} />;
        if (part === 'permissions') return <PermissionPractice key={i} fa={fa} />;
        if (part === 'review') return <ReviewPractice key={i} fa={fa} />;
        if (part === 'plan-build') return <PlanBuild key={i} fa={fa} />;
        if (part === 'troubleshoot') return <TroubleshootPractice key={i} fa={fa} />;
        return (
          <div key={i} className="my-4 space-y-2">
            <ExpenseDemo fa={fa} />
            <a className="vh-link" href="/tutorials/expense-lab.zip" download>
              {fa
                ? 'دانلود فایل‌های تمرین هزینه‌ها (نسخهٔ خراب fa2 و پاسخ fa3)'
                : 'Download the expense exercise (broken en2 and solution en3)'}
            </a>
          </div>
        );
      })}
    </>
  );
}

type DemoProps = { fa: boolean };

function PlanBuild({ fa }: DemoProps) {
  const [build, select] = useState(false);
  return <section className="vh-lesson-example space-y-3" aria-label={fa ? 'تمرین طرح و ساخت' : 'Plan and build exercise'}>
    <p>{fa ? 'درخواست نمونه: تعداد کارهای باقی‌مانده را نشان بده.' : 'Sample request: show the number of remaining tasks.'}</p>
    <div className="flex flex-wrap gap-2" dir="ltr">
      {[false, true].map(mode => <button key={String(mode)} type="button" aria-pressed={mode === build}
        className={mode === build ? 'vh-button vh-button-primary' : 'vh-button vh-button-secondary'}
        onClick={() => select(mode)}>{mode ? 'Build' : 'Plan'}</button>)}
    </div>
    <p role="status">{build
      ? fa ? 'نتیجهٔ شبیه‌سازی: پیش‌نمایش شمارنده تغییر کرد. حالا با تیک‌زدن یک کار، نتیجه را بررسی کن.' : 'Simulated result: the preview changed. Check a task to verify the result.'
      : fa ? 'طرح پیشنهادی: index.html را بررسی کن و شمارنده را بعد از هر تیک تازه کن. پیش‌نمایش هنوز تغییری نکرده است.' : 'Proposed plan: inspect index.html and update the count after each check. The preview is unchanged.'}</p>
    {build && <TaskDemo fa={fa} />}
  </section>;
}

function ModelTour({ fa }: DemoProps) {
  const [part, select] = useState(0);
  const labels = fa ? ['انتخاب مدل', 'نوشتن پیام', 'ارسال'] : ['Model', 'Message', 'Send'];
  const hints = fa
    ? [
        'پایین سمت چپ روی نام مدل بزن. نام مدل تو ممکن است فرق کند.',
        'در کادر بالایی درخواستت را بنویس. برای تمرین از متن پایین استفاده کن.',
        'بعد از بررسی متن، فلش سمت راست را بزن.',
      ]
    : [
        'Click the model name at bottom left. Yours may differ.',
        'Type in the upper field. Try the sample below.',
        'Review the text, then click the arrow on the right.',
      ];
  return (
    <div className="space-y-2">
      <div dir="ltr" className="relative overflow-hidden rounded-lg">
        <img className="w-full" src="/tutorials/screenshots/opencode-desktop.webp" alt="OpenCode Desktop" />
        <span
          className="absolute rounded border-2 border-amber-400 bg-amber-400/10"
          style={
            [
              { left: '7%', top: '81%', width: '18%', height: '16%' },
              { left: '4%', top: '64%', width: '87%', height: '16%' },
              { left: '92%', top: '80%', width: '5%', height: '17%' },
            ][part]
          }
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {labels.map((label, i) => (
          <button
            key={label}
            aria-pressed={part === i}
            className={part === i ? 'vh-button vh-button-primary' : 'vh-button vh-button-secondary'}
            onClick={() => select(i)}
          >
            {i + 1} · {label}
          </button>
        ))}
      </div>
      <p aria-live="polite">{hints[part]}</p>
    </div>
  );
}

function TaskDemo({ fa }: DemoProps) {
  const [tasks, set] = useState([
    { name: fa ? 'خرید کتاب' : 'Buy a book', done: false },
    { name: fa ? 'مرور درس' : 'Review lesson', done: false },
  ]);
  const [name, edit] = useState('');
  return (
    <div className="my-4 rounded-lg border border-border bg-surface-alt p-4 space-y-2">
      <strong aria-live="polite">
        {fa ? 'نمونهٔ تعاملی · باقی‌مانده ' : 'Try it · Remaining '}
        {tasks.filter((t) => !t.done).length}
      </strong>
      {tasks.map((task, i) => (
        <label key={i} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={task.done}
            onChange={() => set(tasks.map((t, j) => (i === j ? { ...t, done: !t.done } : t)))}
          />
          <span className={task.done ? 'line-through' : ''}>{task.name}</span>
        </label>
      ))}
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) {
            set([...tasks, { name: name.trim(), done: false }]);
            edit('');
          }
        }}
      >
        <input
          aria-label={fa ? 'کار جدید' : 'New task'}
          placeholder={fa ? 'کار جدید' : 'New task'}
          className="rounded border border-border bg-transparent px-2"
          value={name}
          onChange={(e) => edit(e.target.value)}
        />
        <button className="vh-button vh-button-secondary" disabled={!name.trim()}>
          {fa ? 'افزودن' : 'Add'}
        </button>
      </form>
    </div>
  );
}

function ExpenseDemo({ fa }: DemoProps) {
  const [values, set] = useState(['10', '20']);
  const [fixed, fix] = useState(false);
  return (
    <div className="my-4 rounded-lg border border-border bg-surface-alt p-4 space-y-3">
      <strong>{fa ? 'دو مبلغ را عوض کن و نتیجه را مقایسه کن' : 'Change the amounts and compare'}</strong>
      <div dir="ltr" className="flex flex-wrap items-center gap-2">
        {values.map((v, i) => (
          <label key={i}>
            {i === 1 ? ' + ' : ''}
            <input
              className="w-24 rounded border border-border bg-transparent p-2"
              aria-label={(fa ? 'مبلغ ' : 'Amount ') + (i + 1)}
              type="number"
              min="0"
              value={v}
              onChange={(e) => set(values.map((x, j) => (i === j ? e.target.value : x)))}
            />
          </label>
        ))}
        <output className="font-bold text-primary">
          ={' '}
          {values.some((v) => !v || Number(v) < 0)
            ? '…'
            : fixed
              ? values.reduce((sum, v) => sum + Number(v), 0)
              : '0' + values.join('')}
        </output>
      </div>
      <button className="vh-button vh-button-secondary" onClick={() => fix(!fixed)}>
        {fixed ? (fa ? 'بازگشت به خطا' : 'Show bug') : fa ? 'اعمال اصلاح' : 'Apply fix'}
      </button>
      <p>
        {fixed
          ? fa
            ? 'ابتدا هر ورودی به عدد تبدیل شد. حالا جمع را با مبلغ‌های دیگر بررسی کن.'
            : 'Inputs are now numbers. Try another pair.'
          : fa
            ? 'برنامه رقم‌ها را مثل متن کنار صفر گذاشته است. انتظار داشتی چه عددی ببینی؟'
            : 'The program appends text to zero. What did you expect?'}
      </p>
    </div>
  );
}
