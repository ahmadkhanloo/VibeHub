import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, FlaskConical, GraduationCap, Briefcase, Workflow } from 'lucide-react';
import { useLessonProgress } from '@/lib/progress';

// Two things the guided steps cannot give: a challenge with no ready answer and
// a next step for each of the four workshop tracks. Both stay local and never
// call a model or a service.

const tracks = [
  {
    id: 'research', icon: FlaskConical, fa: 'پژوهش', en: 'Research',
    projectFa: 'پرسش‌نامهٔ پژوهشی', projectEn: 'Research form',
    nextFa: 'درس تحلیل داده و منبع', nextEn: 'Data and source lesson', next: 'external-model-api',
  },
  {
    id: 'education', icon: GraduationCap, fa: 'آموزش', en: 'Education',
    projectFa: 'آزمون آنلاین', projectEn: 'Online quiz',
    nextFa: 'درس آزمون و بازخورد', nextEn: 'Testing and feedback lesson', next: 'testing-basics',
  },
  {
    id: 'business', icon: Briefcase, fa: 'کسب‌وکار', en: 'Business',
    projectFa: 'سفارش و فاکتور', projectEn: 'Order and invoice',
    nextFa: 'درس تحویل و انتشار', nextEn: 'Release and handover lesson', next: 'release-basics',
  },
  {
    id: 'automation', icon: Workflow, fa: 'اتوماسیون', en: 'Automation',
    projectFa: 'تغییر نام گروهی', projectEn: 'Batch rename',
    nextFa: 'درس اسکیل و اتصال محدود', nextEn: 'Skill and scoped connection lesson', next: 'skill-basics',
  },
] as const;

export function WorkshopExtras({ fa }: { fa: boolean }) {
  const { done, mark } = useLessonProgress();
  const [problem, setProblem] = useState('');
  const [check, setCheck] = useState('');
  const [peer, setPeer] = useState('');
  const ready = problem.trim() && check.trim();
  return <div className="space-y-4">
    <section className="vh-card space-y-3 p-5" aria-labelledby="workshop-gallery">
      <h2 id="workshop-gallery" className="font-semibold">{fa ? 'گالری مقصدها' : 'Destination gallery'}</h2>
      <p className="text-sm text-muted">{fa
        ? 'سه مقصد نمونه با کاربرد روشن: یک صفحهٔ آماده، راهنمای ابزار محلی و یک بازی.'
        : 'Three sample destinations with a clear use: a ready page, a local tool guide and a game.'}</p>
      <ul className="grid gap-3 sm:grid-cols-3">
        {[
          {
            key: 'page',
            titleFa: 'نمونهٔ صفحه', titleEn: 'Sample page',
            descFa: 'صفحهٔ ماشین‌حساب برای تمرین جمع و پیام تقسیم بر صفر.',
            descEn: 'A calculator page to practice addition and the divide-by-zero message.',
            href: '/tutorials/project-calculator.html',
          },
          {
            key: 'tool',
            titleFa: 'ابزار محلی', titleEn: 'Local tool',
            descFa: 'راهنمای ابزارهای محلی با نمونهٔ ورودی و خروجی برای هر ابزار.',
            descEn: 'A guide to local tools with a sample input and output for each.',
            href: '/learning?view=reference',
          },
          {
            key: 'game',
            titleFa: 'بازی حافظه', titleEn: 'Memory game',
            descFa: 'بازی حافظه برای تمرین جفت‌کردن کارت‌ها و شمردن حرکت‌ها.',
            descEn: 'A memory game to practice matching cards and counting moves.',
            href: '/workshop?preview=memory',
          },
        ].map(item => <li key={item.key} className="rounded-lg border border-border p-3">
          <h3 className="font-semibold">{fa ? item.titleFa : item.titleEn}</h3>
          <p className="mt-1 text-sm leading-7 text-muted">{fa ? item.descFa : item.descEn}</p>
          {item.href.startsWith('/workshop')
            ? <Link aria-label={`${fa ? 'باز کردن ' : 'Open '}${fa ? item.titleFa : item.titleEn}`} className="vh-link text-sm" to={item.href}>{fa ? 'باز کردن' : 'Open'}</Link>
            : <a aria-label={`${fa ? 'باز کردن ' : 'Open '}${fa ? item.titleFa : item.titleEn}`} className="vh-link text-sm" href={item.href}>{fa ? 'باز کردن' : 'Open'}</a>}
        </li>)}
      </ul>
    </section>

    <section className="vh-card space-y-3 p-5" aria-labelledby="workshop-challenge">
      <h2 id="workshop-challenge" className="flex items-center gap-2 font-semibold">
        <Compass size={18} aria-hidden="true" />{fa ? 'چالش مستقل، بدون پاسخ آماده' : 'Independent challenge, no ready answer'}
      </h2>
      <p className="text-sm leading-7 text-muted">{fa
        ? 'یک تغییر تازه روی پروژهٔ خودت تعریف کن. هیچ راه‌حل آماده‌ای برای این بخش نیست؛ فقط معیار موفقیت را از قبل بنویس.'
        : 'Define one new change on your own project. There is no ready solution here; write the success check before you start.'}</p>
      <label className="block text-sm">{fa ? 'چه چیزی را عوض می‌کنی؟' : 'What will you change?'}
        <input className="mt-1 block w-full rounded border border-border bg-surface-alt p-2" value={problem}
          onChange={event => setProblem(event.target.value)} />
      </label>
      <label className="block text-sm">{fa ? 'چطور می‌فهمی درست شد؟' : 'How will you know it worked?'}
        <input className="mt-1 block w-full rounded border border-border bg-surface-alt p-2" value={check}
          onChange={event => setCheck(event.target.value)} />
      </label>
      <label className="block text-sm">{fa ? 'همتا چه کاری را مستقل انجام داد؟' : 'What did a peer do independently?'}
        <input className="mt-1 block w-full rounded border border-border bg-surface-alt p-2" value={peer}
          onChange={event => setPeer(event.target.value)} />
      </label>
      {ready && <p role="status" className="text-sm">{fa
        ? `چالش ثبت شد: «${problem}» با آزمون «${check}». ${peer.trim() ? `همتا: ${peer}.` : 'حالا از یک همتا بخواه بدون کمک تو همان آزمون را اجرا کند.'}`
        : `Challenge recorded: “${problem}” checked by “${check}”. ${peer.trim() ? `Peer: ${peer}.` : 'Now ask a peer to run that check without your help.'}`}</p>}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={!!done['independent-challenge']} onChange={event => mark('independent-challenge', event.target.checked)} />
        {fa ? 'همتا چالش را بدون کمک من اجرا کرد.' : 'A peer ran the challenge without my help.'}
      </label>
    </section>

    <section className="vh-card space-y-3 p-5" aria-labelledby="workshop-tracks">
      <h2 id="workshop-tracks" className="font-semibold">{fa ? 'چهار مسیر تخصصی' : 'Four specialist tracks'}</h2>
      <p className="text-sm text-muted">{fa
        ? 'هر مسیر یک پروژهٔ شروع از بستهٔ آفلاین و یک درس سطح بعد دارد.'
        : 'Each track has one starting project from the offline pack and one next-level lesson.'}</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {tracks.map(({ id, icon: Icon, fa: titleFa, en: titleEn, projectFa, projectEn, nextFa, nextEn, next }) => <li key={id} className="rounded-lg border border-border p-3">
          <p className="flex items-center gap-2 font-semibold"><Icon size={17} aria-hidden="true" />{fa ? titleFa : titleEn}</p>
          <p className="mt-1 text-sm">{fa ? 'شروع: ' : 'Start: '}{fa ? projectFa : projectEn}</p>
          <Link className="vh-link text-sm" to={'/learning/' + next}>{fa ? nextFa : nextEn}</Link>
        </li>)}
      </ul>
    </section>
  </div>;
}
