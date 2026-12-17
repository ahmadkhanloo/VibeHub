import { useState } from 'react';
import { Button, Card } from '@/components/ui';
import { useTranslation } from 'react-i18next';

type Preview = 'tasks' | 'calculator' | 'flashcards' | 'invoice';
const bundledPreviews = [["expenses","مدیریت هزینه","Expenses"],["behavior-task", "تکلیف رفتاری نمونه", "Behavior task"], ["contacts", "مدیریت مشتری فرضی", "Contacts"], ["csv-json", "تبدیل CSV به JSON", "Csv json"], ["habits", "پیگیری عادت", "Habits"], ["independent-project", "پروژهٔ آزاد", "Independent project"], ["memory", "بازی حافظه", "Memory"], ["quiz", "آزمون سه‌سؤالی", "Quiz"], ["reaction", "بازی واکنش", "Reaction"], ["rename-preview", "پیش‌نمایش تغییر نام", "Rename preview"], ["research-form", "پرسش‌نامهٔ فرضی", "Research form"], ["resume", "رزومهٔ شخصی", "Resume"], ["spreadsheet", "داشبورد دادهٔ اکسل", "Spreadsheet"], ["study-planner", "برنامهٔ مطالعه", "Study planner"]] as const;

const previewPages = import.meta.glob('./project-previews/*.html', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;

const examples: Preview[] = ['tasks', 'calculator', 'flashcards', 'invoice'];

export function ProjectPreview() {
  const { t, i18n } = useTranslation('workshop');
  const [selected, select] = useState<string>('tasks');
  return <section aria-labelledby="project-preview-heading">
    <Card className="space-y-3 p-5">
      <h2 className="font-semibold" id="project-preview-heading">{t('preview.title')}</h2>
      <label className="block">
        {t('preview.choose')}
        <select className="ms-2 rounded border border-border bg-surface-alt p-2" value={selected}
          onChange={event => select(event.target.value)}>
          {examples.map(example => <option key={example} value={example}>{t('preview.' + example)}</option>)}
          {bundledPreviews.map(([slug, fa, en]) => <option key={slug} value={slug}>{i18n.language.startsWith('fa') ? fa : en}</option>)}

        </select>
      </label>
      {selected === 'tasks' && <TaskPreview />}
      {selected === 'flashcards' && <CardPreview />}
      {(selected === 'calculator' || selected === 'invoice') && <NumberPreview key={selected} invoice={selected === 'invoice'} />}
      {bundledPreviews.some(([slug]) => slug === selected) && <iframe
        key={selected} title={t('preview.title')} sandbox="allow-scripts"
        className="h-96 w-full rounded border border-border bg-white"
        srcDoc={previewPages[`./project-previews/${selected}.html`]} />}
      <a className="vh-link" download href="/tutorials/workshop-starter-pack.zip">{t('readiness.pack')}</a>
    </Card>
  </section>;
}

function TaskPreview() {
  const { t } = useTranslation('workshop');
  const [checked, setChecked] = useState(false);
  return <div className="space-y-2">
    <label className="flex items-center gap-2"><input type="checkbox" checked={checked} onChange={event => setChecked(event.target.checked)} />{t('preview.sampleTask')}</label>
    <output>{t('preview.remaining', { count: checked ? 0 : 1 })}</output>
  </div>;
}

function CardPreview() {
  const { t } = useTranslation('workshop');
  const [revealed, reveal] = useState(false);
  return <div className="space-y-2">
    <p>{t('preview.question')}</p>
    <Button size="sm" aria-expanded={revealed} onClick={() => reveal(!revealed)}>{t(revealed ? 'preview.hide' : 'preview.answer')}</Button>
    {revealed && <p role="status"><code dir="ltr">.html</code></p>}
  </div>;
}

function NumberPreview({ invoice }: { invoice: boolean }) {
  const { t } = useTranslation('workshop');
  const [first, setFirst] = useState('12');
  const [second, setSecond] = useState('3');
  const a = Number(first);
  const b = Number(second);
  const result = invoice ? a * b : a + b;
  const valid = first.trim() !== '' && second.trim() !== '' && Number.isFinite(result) &&
    (!invoice || (a > 0 && b >= 0 && Number.isSafeInteger(a) && Number.isSafeInteger(b) && Number.isSafeInteger(result)));
  return <div className="grid gap-2 sm:grid-cols-2">
    <label>{t(invoice ? 'preview.quantity' : 'preview.first')}<input className="block w-full rounded border border-border bg-surface-alt p-2" type="number" dir="ltr" value={first} onChange={event => setFirst(event.target.value)} /></label>
    <label>{t(invoice ? 'preview.price' : 'preview.second')}<input className="block w-full rounded border border-border bg-surface-alt p-2" type="number" dir="ltr" value={second} onChange={event => setSecond(event.target.value)} /></label>
    <output className="sm:col-span-2">{valid ? t('preview.total', { value: result }) : t('preview.invalid')}</output>
  </div>;
}
