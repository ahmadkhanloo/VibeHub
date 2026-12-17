import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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

const styles = theme.replace('Vazirmatn-Regular.woff2', regular).replace('Vazirmatn-Bold.woff2', bold);

export function ProjectPreview() {
  const { t, i18n } = useTranslation('workshop');
  const [selected, select] = useState('');
  const fa = i18n.resolvedLanguage?.startsWith('fa');
  const source = pages[`./project-previews/${selected}.html`];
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
      {source && <iframe key={selected} sandbox="allow-scripts" title={names[selected as keyof typeof names][fa ? 0 : 1]}
        className="h-[34rem] w-full rounded-xl border border-border bg-white"
        srcDoc={source.replace('<!-- workshop-theme -->', `<style>${styles}</style>`)} />}
      <a className="vh-link" download href="/tutorials/workshop-starter-pack.zip">{t('readiness.pack')}</a>
    </Card>
  </section>;
}
