import { useState } from 'react';
import { MarkdownContent } from '@/components/MarkdownContent';
import { PermissionPractice } from './WorkshopExercises';
import { ReviewPractice, TroubleshootPractice } from './ReviewPractice';

export function OpenCodeLesson({
  source,
  fa,
  onError,
}: {
  source: string;
  fa: boolean;
  onError: (error: unknown) => void;
}) {
  return (
    <>
      {source.split(/<!-- practice:(model|tasks|expenses|permissions|review|troubleshoot) -->/).map((part, i) => {
        if (i % 2 === 0) return <MarkdownContent key={i} sectionPrefix={'opencode-' + i} source={part.trim()} onError={onError} />;
        if (part === 'model') return <ModelTour key={i} fa={fa} />;
        if (part === 'tasks') return <TaskDemo key={i} fa={fa} />;
        if (part === 'permissions') return <PermissionPractice key={i} fa={fa} />;
        if (part === 'review') return <ReviewPractice key={i} fa={fa} />;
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
