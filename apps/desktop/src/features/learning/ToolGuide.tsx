import { useId, useState } from 'react';
import { Link } from 'react-router-dom';

const groups = [
  ['شروع کارگاه', 'Start the workshop'],
  ['رفع خطا و آزمون', 'Debug and test'],
  ['مدیریت نسخه و انتشار', 'Version and share'],
  ['ادامهٔ یادگیری', 'Explore next'],
] as const;

// Each entry leads to a local lesson, even when the tool itself requires a
// separate installation or service account.
const guides = [
  [
    ['OpenCode Desktop', 'پوشهٔ تمرین را باز کن و پیش از ویرایش یک پاسخ آزمایشی بگیر.', 'Open the practice folder and get a read-only reply before editing.', 'desktop-agent-basics'],
    ['File Explorer', 'پسوند فایل‌ها را ببین و یک کپی تمرینی بساز.', 'Show filename extensions and make a practice copy.', 'files-and-projects'],
    ['Edge یا Chrome', 'صفحهٔ محلی را باز کن و یک کار به فهرست اضافه کن.', 'Open the local page and add a task.', 'first-project'],
    ['مدل کلاس / Class model', 'پیش از اتصال، حساب، سهمیه و هزینه را بررسی کن. نیاز به کلید به سرویس بستگی دارد.', 'Check the account, quota, and cost before connecting. Key requirements depend on the provider.', 'external-model-api'],
  ],
  [
    ['Browser Console', 'اگر صفحه باز می‌شود ولی دکمه کار نمی‌کند، اولین خطا را پیدا کن.', 'If the page opens but a button fails, find the first browser error.', 'debugging-with-agent'],
    ['PowerShell', 'پوشهٔ جاری و فایل‌ها را بدون تغییر دادنشان بررسی کن.', 'Check the current folder and list its files without editing them.', 'cli-basics'],
    ['Playwright', 'بعد از یادگیری آزمون دستی، رفتار مرورگر را دوباره و خودکار بررسی کن.', 'After manual testing, automate a repeatable browser check.', 'playwright?view=reference'],
  ],
  [
    ['Git', 'دو نسخهٔ محلی از یک فایل تمرینی ثبت و مقایسه کن.', 'Save and compare two local versions of a practice file.', 'git-first-commit'],
    ['GitHub', 'مقصد و فایل‌های ارسالی را پیش از اشتراک بررسی کن. ارسال به حساب نیاز دارد.', 'Check the remote destination and files before sharing. Pushing requires an account.', 'git-agent-github'],
    ['انتشار وب / Web publishing', 'قبل از انتخاب سرویس انتشار، برنامه را محلی اجرا کن.', 'Run the project locally before picking a hosting provider.', 'config-deploy'],
  ],
  [
    ['اسکیل / Skill', 'بعد از چند تمرین، یک دستورالعمل تکرارشونده را به اسکیل تبدیل کن.', 'Turn a repeatable workflow into a skill after a few exercises.', 'skill-basics'],
    ['Python', 'برای شناخت ورودی و خروجی، مثال بودجه را بررسی کن. اجرای کد به Python نیاز دارد.', 'Use the budget example to understand inputs and outputs. Running it requires Python.', 'programming-basics'],
    ['API', 'فرق ابزار، ارائه‌دهنده و مدل را از روی یک اتصال نمونه ببین.', 'Use a sample connection to distinguish the tool, provider, and model.', 'external-model-api'],
  ],
] as const;

export function ToolGuide({ fa }: { fa: boolean }) {
  const titleId = useId();
  const [group, setGroup] = useState(0);
  return <section aria-labelledby={titleId} className="vh-learning-progress">
    <div className="vh-learning-progress-copy w-full space-y-3">
      <h2 id={titleId}>{fa ? 'برای کاری که می‌خواهی انجام بدهی' : 'Choose tools by what you want to do'}</h2>
      <Link className="vh-link" to="/learning/workshop-tool-guide?view=reference">
        {fa ? 'راهنمای تمرین چهارده ابزار' : 'Practice guide for fourteen tools'}
      </Link>
      <div role="group" aria-label={fa ? 'هدف تمرین' : 'Practice goal'} className="flex flex-wrap gap-2">
        {groups.map(([persian, english], index) => (
          <button type="button" key={english} aria-pressed={group === index}
            className={'vh-button ' + (group === index ? 'vh-button-primary' : 'vh-button-secondary')}
            onClick={() => setGroup(index)}>{fa ? persian : english}</button>
        ))}
      </div>
      <ul className="divide-y divide-border">
        {guides[group]?.map(([name, persian, english, path]) => (
          <li key={name} className="py-2">
            <Link className="vh-link font-semibold" to={'/learning/' + path}><bdi>{name}</bdi></Link>
            <p className="text-sm text-muted">{fa ? persian : english}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>;
}
