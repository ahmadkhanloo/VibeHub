import { useId } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { normalizeSearch } from '@core';
import { usePersistentState } from '@/lib/lesson-state';

const groups = [
  ['شروع کارگاه', 'Start the workshop'],
  ['رفع خطا و آزمون', 'Debug and test'],
  ['مدیریت نسخه و انتشار', 'Version and share'],
  ['ادامهٔ یادگیری', 'Explore next'],
] as const;

// Each entry leads to a local lesson, even when the tool itself requires a
// separate installation or service account. Every entry shows a small input
// and output so a beginner can picture the result before opening the tool.
const guides = [
  [
    { name: 'OpenCode Desktop', fa: 'پوشهٔ تمرین را باز کن و پیش از ویرایش یک پاسخ آزمایشی بگیر.', en: 'Open the practice folder and get a read-only reply before editing.', path: 'desktop-agent-basics', level: 'beginner', input: 'این پوشه چیست؟', output: 'سه فایل بدون تغییر' },
    { name: 'File Explorer', fa: 'پسوند فایل‌ها را ببین و یک کپی تمرینی بساز.', en: 'Show filename extensions and make a practice copy.', path: 'files-and-projects', level: 'beginner', input: 'index.html', output: 'index.html + index copy.html' },
    { name: 'Edge یا Chrome', fa: 'صفحهٔ محلی را باز کن و یک کار به فهرست اضافه کن.', en: 'Open the local page and add a task.', path: 'first-project', level: 'beginner', input: 'خرید نان', output: 'فهرست دو کاره' },
    { name: 'مدل کلاس / Class model', fa: 'پیش از اتصال، حساب، سهمیه و هزینه را بررسی کن. نیاز به کلید به سرویس بستگی دارد.', en: 'Check the account, quota, and cost before connecting. Key requirements depend on the provider.', path: 'external-model-api', level: 'beginner', input: 'مدل و کلید', output: 'پاسخ آزمایشی' },
  ],
  [
    { name: 'Browser Console', fa: 'اگر صفحه باز می‌شود ولی دکمه کار نمی‌کند، اولین خطا را پیدا کن.', en: 'If the page opens but a button fails, find the first browser error.', path: 'debugging-with-agent', level: 'beginner', input: 'app.js:12', output: 'Uncaught ReferenceError' },
    { name: 'PowerShell', fa: 'پوشهٔ جاری و فایل‌ها را بدون تغییر دادنشان بررسی کن.', en: 'Check the current folder and list its files without editing them.', path: 'cli-basics', level: 'beginner', input: 'dir', output: 'فهرست فایل‌ها' },
    { name: 'Playwright', fa: 'بعد از یادگیری آزمون دستی، رفتار مرورگر را دوباره و خودکار بررسی کن.', en: 'After manual testing, automate a repeatable browser check.', path: 'playwright?view=reference', level: 'advanced', input: 'کلیک روی محاسبه', output: 'خروجی ۱۵' },
  ],
  [
    { name: 'Git', fa: 'دو نسخهٔ محلی از یک فایل تمرینی ثبت و مقایسه کن.', en: 'Save and compare two local versions of a practice file.', path: 'git-first-commit', level: 'beginner', input: 'total = 0', output: 'diff یک خطی' },
    { name: 'GitHub', fa: 'مقصد و فایل‌های ارسالی را پیش از اشتراک بررسی کن. ارسال به حساب نیاز دارد.', en: 'Check the remote destination and files before sharing. Pushing requires an account.', path: 'git-agent-github', level: 'advanced', input: 'git push', output: 'origin/main به‌روز' },
    { name: 'انتشار وب / Web publishing', fa: 'قبل از انتخاب سرویس انتشار، برنامه را محلی اجرا کن.', en: 'Run the project locally before picking a hosting provider.', path: 'config-deploy', level: 'advanced', input: 'پیش‌نمایش محلی', output: 'نشانی عمومی' },
  ],
  [
    { name: 'اسکیل / Skill', fa: 'بعد از چند تمرین، یک دستورالعمل تکرارشونده را به اسکیل تبدیل کن.', en: 'Turn a repeatable workflow into a skill after a few exercises.', path: 'skill-basics', level: 'advanced', input: 'بازبینی فرم', output: 'دستورالعمل تکرارشدنی' },
    { name: 'Python', fa: 'برای شناخت ورودی و خروجی، مثال بودجه را بررسی کن. اجرای کد به Python نیاز دارد.', en: 'Use the budget example to understand inputs and outputs. Running it requires Python.', path: 'programming-basics', level: 'advanced', input: '8, 5', output: '3' },
    { name: 'API', fa: 'فرق ابزار، ارائه‌دهنده و مدل را از روی یک اتصال نمونه ببین.', en: 'Use a sample connection to distinguish the tool, provider, and model.', path: 'external-model-api', level: 'advanced', input: 'درخواست با کلید', output: 'پاسخ ۲۰۰' },
  ],
] as const;

const levels = [
  ['all', 'همه', 'All'],
  ['beginner', 'مبتدی (ضروری)', 'Beginner (essential)'],
  ['advanced', 'پیشرفته', 'Advanced'],
] as const;

export function searchWorkshopTools(query: string) {
  const needle = normalizeSearch(query).trim();
  return guides.flat().filter(tool =>
    normalizeSearch([tool.name, tool.fa, tool.en, tool.input, tool.output].join(' ')).includes(needle));
}

const comparisons = [
  {
    title: ['Python و Node.js', 'Python and Node.js'],
    tools: ['Python', 'Node.js'],
    rows: [
      { fa: ['نصب', 'ابزار سیستمی', 'همراه Node'], en: ['Install', 'System tool', 'Comes with Node'] },
      { fa: ['مدیر بسته', 'pip', 'npm'], en: ['Package manager', 'pip', 'npm'] },
      { fa: ['مناسب برای', 'داده و اسکریپت', 'وب و ابزار خط فرمان'], en: ['Best for', 'Data and scripts', 'Web and command-line tools'] },
    ],
  },
  {
    title: ['Git و GitHub', 'Git and GitHub'],
    tools: ['Git', 'GitHub'],
    rows: [
      { fa: ['محل اجرا', 'روی رایانه', 'سرویس آنلاین'], en: ['Where it runs', 'On your computer', 'Online service'] },
      { fa: ['حساب لازم', 'ندارد', 'دارد'], en: ['Account needed', 'No', 'Yes'] },
      { fa: ['خروجی', 'ثبت محلی', 'مقصد مشترک'], en: ['Result', 'Local commit', 'Shared remote'] },
    ],
  },
];

export function ToolGuide({ fa, query = '' }: { fa: boolean; query?: string }) {
  const titleId = useId();
  const [group, setGroup] = usePersistentState('tool-guide.group', 0);
  const [level, setLevel] = usePersistentState<'all' | 'beginner' | 'advanced'>('tool-guide.level', 'all');
  const searching = Boolean(query.trim());
  const list = searching ? searchWorkshopTools(query) :
    guides[group]?.filter(tool => level === 'all' || tool.level === level) ?? [];
  const hidden = (guides[group]?.length ?? 0) - list.length;
  return <section aria-labelledby={titleId} className="vh-learning-group">
    <h2 id={titleId}>{fa ? 'برای کاری که می‌خواهی انجام بدهی' : 'Choose tools by what you want to do'}</h2>
    <div>
      {!searching && <header className="vh-tool-guide-controls">
        <div role="group" aria-label={fa ? 'هدف تمرین' : 'Practice goal'} className="vh-learning-categories">
          {groups.map(([persian, english], index) => (
            <button type="button" key={english} aria-pressed={group === index}
              onClick={() => setGroup(index)}>{fa ? persian : english}</button>
          ))}
        </div>
        <div role="group" aria-label={fa ? 'سطح ابزار' : 'Tool level'} className="vh-learning-categories">
          {levels.map(([value, persian, english]) => (
            <button type="button" key={value} aria-pressed={level === value}
              onClick={() => setLevel(value)}>{fa ? persian : english}</button>
          ))}
        </div>
        <p role="status" className="text-sm text-muted">
          {fa ? `${list.length} ابزار در این گروه؛ ${hidden} ابزار اختیاری پنهان شد.` : `${list.length} tool(s) shown; ${hidden} optional tool(s) hidden.`}
        </p>
        <p className="text-sm text-muted">
          {fa ? 'ابزارهای پیشرفته اختیاری‌اند؛ همهٔ ۲۴ درس با ابزار مبتدی و تمرین‌های محلی کامل می‌شوند.' : 'Advanced tools are optional; all 24 lessons work with beginner tools and local practices.'}
        </p>
      </header>}
      <ul className="m-0 list-none p-0">
        {list.map(tool => (
          <li key={tool.name} className="vh-learning-row vh-learning-reference-row">
            <div className="vh-learning-row-copy">
              <h3><Link to={'/learning/' + tool.path}><bdi>{tool.name}</bdi></Link></h3>
              <p>{fa ? tool.fa : tool.en}</p>
              <p dir={fa ? 'rtl' : 'ltr'}>
                <span>{fa ? 'ورودی: ' : 'Input: '}<bdi>{tool.input}</bdi></span>
                <span aria-hidden="true"> → </span>
                <span>{fa ? 'خروجی: ' : 'Output: '}<bdi>{tool.output}</bdi></span>
              </p>
            </div>
            <BookOpen size={17} aria-hidden="true" />
          </li>
        ))}
      </ul>
      {!searching && <div className="vh-tool-guide-comparison">
        <h3 className="font-semibold">{fa ? 'مقایسهٔ ابزارهای هم‌کارکرد' : 'Compare similar tools'}</h3>
        <div className="vh-tool-guide-tables">
          {comparisons.map(item => (
            <div key={item.tools[0]} className="min-w-0 space-y-1">
              <p className="font-semibold">{fa ? item.title[0] : item.title[1]}</p>
              <table>
                <thead>
                  <tr>
                    <th className="text-start">{fa ? 'معیار' : 'Criterion'}</th>
                    {item.tools.map(tool => <th key={tool} className="text-start" dir="ltr">{tool}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {item.rows.map(row => (
                    <tr key={fa ? row.fa[0] : row.en[0]}>
                      <td>{(fa ? row.fa : row.en)[0]}</td>
                      <td>{(fa ? row.fa : row.en)[1]}</td>
                      <td>{(fa ? row.fa : row.en)[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
        <Link className="vh-link" to="/learning/workshop-tool-guide?view=reference">
          {fa ? 'راهنمای تمرین چهارده ابزار' : 'Practice guide for fourteen tools'}
        </Link>
      </div>}
    </div>
  </section>;
}
