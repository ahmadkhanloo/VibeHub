import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const criteria = [
  ['خواسته و معیار موفقیت را توضیح می‌دهد', 'Explains the goal and its acceptance check'],
  ['پروژه را باز می‌کند و یک تغییر نشان می‌دهد', 'Opens the project and demonstrates one change'],
  ['نتیجه را با یک ورودی مستقل می‌سنجد', 'Checks the result with an independent input'],
  ['خطای نمونه را تشخیص می‌دهد و نسخهٔ سالم را بازیابی می‌کند', 'Diagnoses the sample failure and restores a working copy'],
  ['نسخهٔ سالم و راهنمای اجرا را بدون دادهٔ خصوصی تحویل می‌دهد', 'Hands off a working copy and run instructions without private data'],
] as const;

export function PeerReview() {
  const { i18n } = useTranslation('workshop');
  const fa = i18n.resolvedLanguage?.startsWith('fa');
  const [scores, setScores] = useState<Partial<Record<number, number>>>({});
  const total = Object.values(scores).reduce<number>((sum, score) => sum + (score ?? 0), 0);
  const reviewed = Object.keys(scores).length;
  const finished = reviewed === criteria.length;
  const independent = total >= 8 && scores[4] === 2;
  const result = finished
    ? independent ? (fa ? 'معیار تحویل مستقل برآورده شد.' : 'The independent handoff criterion was met.')
      : (fa ? 'تمرین و بازبینی دوباره لازم است.' : 'Repeat the exercise and review.')
    : (fa ? 'هر پنج مورد را بررسی کن.' : 'Review all five criteria.');

  return <details className="mt-3 rounded border border-border p-3">
    <summary className="cursor-pointer font-semibold">{fa ? 'ارزیابی پایان کارگاه' : 'End-of-workshop review'}</summary>
    <p className="my-2 text-sm text-muted">{fa ? 'هم‌کلاسی یا مدرس پس از دیدن اجرا، هر مورد را ارزیابی کند.' : 'Have a peer or facilitator rate each item after the learner demonstrates it.'}</p>
    <ol className="divide-y divide-border">
      {criteria.map(([persian, english], index) => <li key={english} className="py-2">
        <label className="flex flex-wrap items-center justify-between gap-2">
          <span>{fa ? persian : english}</span>
          <select className="rounded border border-border bg-surface-alt p-2" value={scores[index] ?? ''} onChange={event => {
            const value = event.target.value;
            setScores(previous => {
              const next = {...previous};
              if (value === '') delete next[index];
              else next[index] = Number(value);
              return next;
            });
          }}>
            <option value="">{fa ? 'بررسی نشده' : 'Not reviewed'}</option>
            <option value="0">{fa ? 'انجام نشد' : 'Not demonstrated'}</option>
            <option value="1">{fa ? 'با کمک' : 'With help'}</option>
            <option value="2">{fa ? 'مستقل' : 'Independently'}</option>
          </select>
        </label>
      </li>)}
    </ol>
    <p className="mt-3" role="status">{finished && <><bdi>{total}/10</bdi>{' · '}</>}{result}</p>
  </details>;
}
