import { useState } from 'react';
import { Button, Card } from '@/components/ui';
import { useTranslation } from 'react-i18next';

type Preview = 'tasks' | 'calculator' | 'flashcards' | 'invoice';
const examples: Preview[] = ['tasks', 'calculator', 'flashcards', 'invoice'];

export function ProjectPreview() {
  const { t } = useTranslation('workshop');
  const [selected, select] = useState<Preview>('tasks');
  return <section aria-labelledby="project-preview-heading">
    <Card className="space-y-3 p-5">
      <h2 className="font-semibold" id="project-preview-heading">{t('preview.title')}</h2>
      <label className="block">
        {t('preview.choose')}
        <select className="ms-2 rounded border border-border bg-surface-alt p-2" value={selected}
          onChange={event => {
            const project = examples.find(example => example === event.target.value);
            if (project) select(project);
          }}>
          {examples.map(example => <option key={example} value={example}>{t('preview.' + example)}</option>)}
        </select>
      </label>
      {selected === 'tasks' && <TaskPreview />}
      {selected === 'flashcards' && <CardPreview />}
      {(selected === 'calculator' || selected === 'invoice') && <NumberPreview key={selected} invoice={selected === 'invoice'} />}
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
