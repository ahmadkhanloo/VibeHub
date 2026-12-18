import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { Card } from '@/components/ui';
import theme from '../../../../../content/workshop-projects/theme.css?raw';
import regular from '@/assets/fonts/Vazirmatn-Regular.woff2?inline';
import bold from '@/assets/fonts/Vazirmatn-Bold.woff2?inline';

const pages = import.meta.glob('./project-previews/*.html', {
  eager: true, query: '?raw', import: 'default',
}) as Record<string, string>;

const names = {
  tasks: ['فهرست کارها', 'Task list'],
  calculator: ['ماشین‌حساب', 'Calculator'],
  expenses: ['مدیریت هزینه', 'Expenses'],
  'study-planner': ['برنامهٔ مطالعه', 'Study planner'],
  habits: ['پیگیری عادت', 'Habit tracker'],
  memory: ['بازی حافظه', 'Memory game'],
  reaction: ['بازی واکنش', 'Reaction game'],
  resume: ['رزومهٔ شخصی', 'Sample résumé'],
  flashcards: ['فلش‌کارت', 'Flashcards'],
  quiz: ['آزمون سه‌سؤالی', 'Quiz'],
  'research-form': ['پرسش‌نامه', 'Sample questionnaire'],
  spreadsheet: ['داشبورد داده', 'Spreadsheet dashboard'],
  'rename-preview': ['پیش‌نمایش تغییر نام', 'Rename preview'],
  'csv-json': ['تبدیل CSV به JSON', 'CSV to JSON'],
  invoice: ['فاکتور', 'Sample invoice'],
  contacts: ['مدیریت مشتری', 'Sample contacts'],
  'behavior-task': ['تکلیف رفتاری', 'Sample behavior task'],
  'independent-project': ['پروژهٔ آزاد', 'Independent project'],
} as const;

const notes = {
  tasks: ['برای تمرین افزودن کار، تیک زدن و بازگشت تغییر در همین پیش‌نمایش.', 'Practice adding a task, ticking it and undoing the change in this preview.'],
  calculator: ['برای تمرین جمع، تفریق و پیام تقسیم بر صفر.', 'Practice addition, subtraction and the divide-by-zero message.'],
  expenses: ['مبلغ را به تومان وارد کن و جمع را ببین. ماندگاری بعد از بازخوانی را در نسخهٔ دانلودی امتحان کن.', 'Enter a toman amount and see the total. Test persistence after reloading the downloaded sample.'],
  'study-planner': ['برای تمرین ثبت بازهٔ مطالعه و مقایسهٔ زمان شروع و پایان.', 'Practice saving a study slot and comparing start and end times.'],
  habits: ['برای تمرین علامت‌زدن روز و دیدن فهرست روزهای ثبت‌شده.', 'Practice marking a day and viewing the recorded days.'],
  memory: ['بازی حافظه برای تمرین جفت‌کردن کارت‌ها و شمردن حرکت‌ها.', 'A memory game to practice matching cards and counting moves.'],
  reaction: ['بازی واکنش برای تمرین انتظار و اندازه‌گیری زمان کلیک.', 'A reaction game to practice waiting and measuring click time.'],
  resume: ['نمونهٔ رزومه برای تمرین بخش‌های قابل باز و بسته و خوانایی.', 'A sample résumé to practice collapsible sections and readability.'],
  flashcards: ['برای تمرین پرسش، پنهان‌بودن پاسخ و نمایش پاسخ.', 'Practice a question, hidden answer and revealing the answer.'],
  quiz: ['برای تمرین سه سؤال و محاسبهٔ نمرهٔ نمونه.', 'Practice three questions and calculating a sample score.'],
  'research-form': ['نمونهٔ پرسش‌نامه با دادهٔ ساختگی برای تمرین فرم و خروجی.', 'A sample questionnaire with fictional data to practice forms and output.'],
  spreadsheet: ['داشبورد داده برای تمرین جمع ردیف‌ها و پیدا کردن خطای محاسبه.', 'A data dashboard to practice summing rows and finding a calculation bug.'],
  'rename-preview': ['برای تمرین پیش‌نمایش تغییر نام فایل و پیدا کردن نام تکراری.', 'Practice previewing file renames and finding duplicate names.'],
  'csv-json': ['برای تمرین تبدیل متن CSV به JSON بدون تغییر فایل اصلی.', 'Practice converting CSV text to JSON without changing the original file.'],
  invoice: ['برای تمرین جمع مبلغ و مقدار در نمونهٔ فاکتور.', 'Practice multiplying amount and quantity in a sample invoice.'],
  contacts: ['برای تمرین جست‌وجو در فهرست مشتریان نمونه.', 'Practice searching a sample contact list.'],
  'behavior-task': ['برای تمرین ثبت یک پاسخ رفتاری ساختگی.', 'Practice recording one fictional behavior response.'],
  'independent-project': ['برای تمرین تعریف هدف و اندازه‌گیری یک پروژهٔ آزاد.', 'Practice defining a goal and measure for an independent project.'],
} as const;

const styles = theme.replace('Vazirmatn-Regular.woff2', regular).replace('Vazirmatn-Bold.woff2', bold);

export function ProjectPreview() {
  const { t, i18n } = useTranslation('workshop');
  const [params] = useSearchParams();
  const [selected, select] = useState(() => {
    const wanted = params.get('preview');
    return wanted && pages[`./project-previews/${wanted}.html`] ? wanted : '';
  });
  useEffect(() => {
    const wanted = params.get('preview');
    if (wanted && pages[`./project-previews/${wanted}.html`]) select(wanted);
  }, [params]);
  const fa = i18n.resolvedLanguage?.startsWith('fa');
  const source = pages[`./project-previews/${selected}.html`];
  const note = selected ? notes[selected as keyof typeof notes] : null;
  return <section aria-labelledby="project-preview-heading">
    <Card className="space-y-3 p-5">
      <h2 className="font-semibold" id="project-preview-heading">{fa ? 'نمونه‌های تعاملی کارگاه' : 'Interactive workshop examples'}</h2>
      <label className="block">
        <span className="block">{fa ? 'یک پروژه را برای امتحان انتخاب کن' : 'Choose a project to try'}</span>
        <select value={selected} onChange={event => select(event.target.value)} className="mt-1 max-w-full rounded border border-border bg-surface-alt p-2">
          <option value="">{fa ? 'انتخاب پروژه' : 'Select a project'}</option>
          {Object.entries(names).map(([slug, labels]) => <option key={slug} value={slug}>{labels[fa ? 0 : 1]}</option>)}
        </select>
      </label>
      {note && <p className="text-sm text-muted">{fa ? note[0] : note[1]}</p>}
      {source && <iframe key={selected} sandbox="allow-scripts allow-forms" title={names[selected as keyof typeof names][fa ? 0 : 1]}
        className="h-[34rem] w-full rounded-xl border border-border bg-white"
        srcDoc={source.replace('<!-- workshop-theme -->', `<style>${styles}</style>`)} />}
      <a className="vh-link" download href="/tutorials/workshop-starter-pack.zip">{t('readiness.pack')}</a>
    </Card>
  </section>;
}
