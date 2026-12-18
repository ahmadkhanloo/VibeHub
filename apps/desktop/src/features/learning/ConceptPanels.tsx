import { useState, type ReactNode } from 'react';

type Props = { fa: boolean };

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return <section className="vh-lesson-example space-y-3" aria-label={label}>{children}</section>;
}

function Choice({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={pressed}
    className={pressed ? 'vh-button vh-button-primary' : 'vh-button vh-button-secondary'} onClick={onClick}>{children}</button>;
}

const code = 'rounded border border-border bg-surface-alt p-2 text-left';

/* Rows 6, 14: project journey from an empty folder to a handed-over package and
   three small needs with output and limit. */
export function ProjectJourney({ fa }: Props) {
  const steps = fa
    ? [
        ['۱. پوشهٔ خالی', 'پوشهٔ first-vibe ساخته می‌شود؛ هنوز هیچ فایلی نیست.'],
        ['۲. درخواست نخست', 'فقط index.html با فهرست کارها ساخته می‌شود.'],
        ['۳. اجرا و آزمون', 'صفحه در مرورگر باز می‌شود؛ دو کار اضافه و یکی تیک می‌خورد.'],
        ['۴. تغییر دوم', 'شمارندهٔ باقی‌مانده اضافه می‌شود و آزمون قبلی تکرار می‌شود.'],
        ['۵. مقایسهٔ خراب و سالم', 'نسخهٔ خراب و سالم کنار هم بررسی می‌شوند.'],
        ['۶. بستهٔ تحویل', 'فایل‌ها همراه README و روش اجرا در یک بسته قرار می‌گیرند.'],
      ]
    : [
        ['1. Empty folder', 'Create the first-vibe folder; no files exist yet.'],
        ['2. First request', 'Only index.html with a task list is created.'],
        ['3. Run and test', 'The page opens in the browser; add two tasks and tick one.'],
        ['4. Second change', 'Add a remaining counter and repeat the earlier test.'],
        ['5. Broken and healthy', 'Compare the broken and working versions side by side.'],
        ['6. Handover package', 'Files, README and run steps go into one package.'],
      ];
  const [step, setStep] = useState(0);
  const needs = fa
    ? [
        ['مدیریت هزینه', 'فرم مبلغ به تومان با ذخیره در مرورگر', 'ورود کاربر و گزارش مالی ندارد'],
        ['برنامهٔ مطالعه', 'بازه‌های روزانه و علامت انجام‌شده', 'همگام‌سازی بین دستگاه‌ها ندارد'],
        ['آزمون سه‌سؤالی', 'سه سؤال و نمرهٔ نمونه', 'بانک سؤال آنلاین و شناسایی کاربر ندارد'],
      ]
    : [
        ['Expense tracker', 'Toman amount form saved in the browser', 'No sign-in or financial reports'],
        ['Study planner', 'Daily slots with a done mark', 'No sync between devices'],
        ['Three-question quiz', 'Three questions and a sample score', 'No online question bank or user identity'],
      ];
  const [need, setNeed] = useState(0);
  return (
    <Panel label={fa ? 'سفر پروژه و سه نیاز نمونه' : 'Project journey and three sample needs'}>
      <fieldset className="space-y-2">
        <legend className="font-semibold">{fa ? 'فهرست کارها از پوشهٔ خالی تا بستهٔ تحویل' : 'Task list from empty folder to handover package'}</legend>
        <ol className="flex flex-wrap gap-2">
          {steps.map(([title], index) => <li key={title}>
            <Choice pressed={step === index} onClick={() => setStep(index)}>{title}</Choice>
          </li>)}
        </ol>
        <p role="status">{steps[step]![1]}</p>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="font-semibold">{fa ? 'سه نیاز، خروجی و محدودیت' : 'Three needs, output and limit'}</legend>
        <div className="flex flex-wrap gap-2">
          {needs.map(([title], index) => <Choice key={title} pressed={need === index} onClick={() => setNeed(index)}>{title}</Choice>)}
        </div>
        <p>{fa ? 'خروجی: ' : 'Output: '}{needs[need]![1]}</p>
        <p className="text-sm text-muted">{fa ? 'محدودیت: ' : 'Limit: '}{needs[need]![2]}</p>
      </fieldset>
    </Panel>
  );
}

/* Row 15: one shared message shows the difference between a text answer and a
   file-changing coding assistant. */
export function ChatVsAssistant({ fa }: Props) {
  const message = fa
    ? 'به فهرست کارها یک شمارندهٔ باقی‌مانده اضافه کن.'
    : 'Add a remaining counter to the task list.';
  const [mode, setMode] = useState<'chat' | 'assistant'>('chat');
  return (
    <Panel label={fa ? 'چت یا دستیار کدنویسی' : 'Chat or coding assistant'}>
      <p className="font-semibold">{fa ? 'یک پیام مشترک' : 'One shared message'}</p>
      <p className="rounded border border-border bg-surface-alt p-2">{message}</p>
      <div className="flex flex-wrap gap-2">
        <Choice pressed={mode === 'chat'} onClick={() => setMode('chat')}>{fa ? 'پاسخ متنی' : 'Text answer'}</Choice>
        <Choice pressed={mode === 'assistant'} onClick={() => setMode('assistant')}>{fa ? 'تغییر فایل' : 'File change'}</Choice>
      </div>
      {mode === 'chat' ? <>
        <p role="status">
          {fa
            ? 'پاسخ: «برای این کار یک متغیر باقی‌مانده بساز و بعد از هر تیک آن را به‌روز کن.» فایلی تغییر نکرد.'
            : 'Reply: “Create a remaining variable and update it after each tick.” No file changed.'}
        </p>
        <p dir="ltr" className={`${code} font-mono text-xs`}>files changed: 0</p>
      </> : <>
        <p role="status">
          {fa
            ? 'دستیار پیش از ویرایش طرح می‌دهد، سپس فایل را تغییر می‌دهد و آزمون را اجرا می‌کند.'
            : 'The assistant shows a plan before editing, changes the file and runs the check.'}
        </p>
        <pre dir="ltr" className={`${code} overflow-x-auto font-mono text-xs`}>index.html{'\n'}+ remaining = tasks.filter(t =&gt; !t.done).length{'\n'}files changed: 1</pre>
      </>}
    </Panel>
  );
}

/* Row 19: separate run recipes for an HTML page and a script. */
export function RunMethods({ fa }: Props) {
  const [kind, setKind] = useState<'html' | 'script'>('html');
  return (
    <Panel label={fa ? 'دو راه اجرای جدا' : 'Two separate run methods'}>
      <div className="flex flex-wrap gap-2">
        <Choice pressed={kind === 'html'} onClick={() => setKind('html')}>index.html</Choice>
        <Choice pressed={kind === 'script'} onClick={() => setKind('script')}>{fa ? 'اسکریپت Python' : 'Python script'}</Choice>
      </div>
      {kind === 'html' ? <div className="space-y-2">
        <p>{fa ? 'صفحهٔ HTML دو راه اجرا دارد: دوبار کلیک روی فایل، یا فرمان در همان پوشه.' : 'An HTML page has two ways to run: double-click the file, or use a command inside the folder.'}</p>
        <ol className="list-inside list-disc text-sm">
          <li>{fa ? 'دوبار کلیک روی index.html در File Explorer' : 'Double-click index.html in File Explorer'}</li>
          <li><bdi dir="ltr" className="font-mono">start index.html</bdi> {fa ? 'در ترمینال همان پوشه' : 'in a terminal inside the folder'}</li>
        </ol>
      </div> : <div className="space-y-2">
        <p>{fa ? 'اسکریپت با دوبار کلیک اجرا نمی‌شود؛ باید مفسر Python آن را اجرا کند.' : 'A script does not run by double-clicking; the Python interpreter must run it.'}</p>
        <ol className="list-inside list-disc text-sm">
          <li>{fa ? 'بررسی نصب: ' : 'Check install: '}<bdi dir="ltr" className="font-mono">python --version</bdi></li>
          <li>{fa ? 'اجرا: ' : 'Run: '}<bdi dir="ltr" className="font-mono">python app.py</bdi></li>
          <li>{fa ? 'اگر Python نبود: از نصب‌کنندهٔ رسمی یا راهنمای ابزار استفاده کن؛ خروجی نمونه هم در درس هست.' : 'If Python is missing: use the official installer or tool guide; the sample output is also in the lesson.'}</li>
        </ol>
      </div>}
    </Panel>
  );
}

/* Row 20: connect four software types to four problems. */
export function SoftwareTypes({ fa }: Props) {
  const rows = fa
    ? [
        ['معرفی یک صفحهٔ ثابت برای همه', 'وب‌سایت'],
        ['افزودن و تیک زدن کار با ذخیره در مرورگر', 'وب‌اپ'],
        ['پنجره‌ای روی ویندوز که بدون مرورگر باز شود', 'برنامهٔ دسکتاپ'],
        ['گرفتن چند فایل داده و ساختن یک گزارش', 'اسکریپت'],
      ]
    : [
        ['A fixed page that introduces everyone', 'Website'],
        ['Add and tick tasks saved in the browser', 'Web app'],
        ['A window on Windows that opens without a browser', 'Desktop app'],
        ['Read data files and build a report', 'Script'],
      ];
  const kinds = fa ? ['وب‌سایت', 'وب‌اپ', 'برنامهٔ دسکتاپ', 'اسکریپت'] : ['Website', 'Web app', 'Desktop app', 'Script'];
  const [answers, setAnswers] = useState<Record<number, string>>({});
  return (
    <Panel label={fa ? 'چهار نوع نرم‌افزار و چهار مسئله' : 'Four software types and four problems'}>
      {rows.map(([problem, expected], index) => <label key={problem} className="block">
        <span>{problem}</span>
        <select className="mt-1 block w-full rounded border border-border bg-surface-alt p-2" value={answers[index] ?? ''}
          onChange={event => setAnswers({ ...answers, [index]: event.target.value })}>
          <option value="">{fa ? 'نوع را انتخاب کن' : 'Choose a type'}</option>
          {kinds.map(kind => <option key={kind} value={kind}>{kind}</option>)}
        </select>
        {answers[index] && <span role="status" className="text-sm">
          {answers[index] === expected
            ? (fa ? 'درست است.' : 'Correct.')
            : (fa ? `دوباره بررسی کن؛ پاسخ درست: ${expected}` : `Check again; correct: ${expected}`)}
        </span>}
      </label>)}
    </Panel>
  );
}

/* Rows 43, 45: environment map with five hotspots and an edit example. */
export function EnvironmentMap({ fa }: Props) {
  const hotspots = fa
    ? [
        ['پوشه', 'پوشهٔ تمرین first-vibe که فایل‌های پروژه در آن است.'],
        ['نشست', 'گفت‌وگوی جاری با دستیار؛ موضوع تازه نشست تازه می‌خواهد.'],
        ['ورودی', 'پیام تو، فایل‌های انتخاب‌شده و نمونهٔ خطا.'],
        ['مدل', 'مدلی که در انتخاب‌گر زیر کادر پیام دیده می‌شود.'],
        ['تغییرات', 'تفاوت فایل‌ها پیش و پس از ویرایش که خودت بررسی می‌کنی.'],
      ]
    : [
        ['Folder', 'The first-vibe folder holding your project files.'],
        ['Session', 'The current conversation; a new topic needs a new session.'],
        ['Input', 'Your message, chosen files and the error sample.'],
        ['Model', 'The model visible in the picker below the message box.'],
        ['Changes', 'The file difference before and after editing that you review.'],
      ];
  const [open, setOpen] = useState(0);
  const [applied, setApplied] = useState(false);
  return (
    <Panel label={fa ? 'نقشهٔ محیط و یک ویرایش واقعی' : 'Environment map and one real edit'}>
      <p>{fa ? 'روی هر نقطه بزن تا نقشش را در برنامه ببینی.' : 'Press each hotspot to see its role in the app.'}</p>
      <div className="flex flex-wrap gap-2">
        {hotspots.map(([name], index) => <Choice key={name} pressed={open === index} onClick={() => setOpen(index)}>{name}</Choice>)}
      </div>
      <p role="status">{hotspots[open]![1]}</p>
      <p className="text-sm text-muted">
        {fa
          ? 'نقش برنامه: خواندن فایل‌های پوشه، پیشنهاد ویرایش و اجرای آزمون؛ تصمیم نهایی با توست.'
          : 'Role of the app: read folder files, propose edits and run checks; you make the final decision.'}
      </p>
      <div className="space-y-1">
        <p className="font-semibold">{fa ? 'نمایش یک ویرایش واقعی' : 'Show one real edit'}</p>
        <Choice pressed={applied} onClick={() => setApplied(!applied)}>{applied ? (fa ? 'نمایش پیش از ویرایش' : 'Show before edit') : (fa ? 'اعمال ویرایش در نمونه' : 'Apply edit in sample')}</Choice>
        <pre dir="ltr" className={`${code} overflow-x-auto text-xs`}>{applied
          ? 'index.html\n- remaining shows 2\n+ remaining shows 1'
          : 'index.html\n  remaining shows 2'}</pre>
        <p>{applied
          ? (fa ? 'فایل تغییر کرد و نتیجه در مرورگر عوض شد.' : 'The file changed and the browser result changed.')
          : (fa ? 'هنوز فایلی تغییر نکرده است.' : 'No file has changed yet.')}</p>
      </div>
    </Panel>
  );
}

/* Rows 81, 82, 87: fictional Python rows, runtime vs package manager and a
   dependency lookup from package.json. */
export function RuntimeRows({ fa }: Props) {
  const rows: [string, number][] = fa
    ? [['کتاب', 2], ['دفتر', 1], ['مداد', 4]]
    : [['book', 2], ['notebook', 1], ['pencil', 4]];
  const [onlyExpensive, setOnlyExpensive] = useState(false);
  const kept = onlyExpensive ? rows.filter(row => row[1] > 2) : rows;
  const total = kept.reduce((sum, row) => sum + row[1], 0);
  const [feature, setFeature] = useState<'date' | 'csv'>('date');
  return (
    <Panel label={fa ? 'اجرای کد، وابستگی و پردازش سطرهای ساختگی' : 'Code runtime, dependencies and fictional rows'}>
      <div className="space-y-1">
        <p className="font-semibold">{fa ? 'پردازش سه سطر ساختگی' : 'Process three fictional rows'}</p>
        <div className="flex flex-wrap gap-2">
          <Choice pressed={!onlyExpensive} onClick={() => setOnlyExpensive(false)}>{fa ? 'همه' : 'All'}</Choice>
          <Choice pressed={onlyExpensive} onClick={() => setOnlyExpensive(true)}>{fa ? 'فقط بیشتر از ۲' : 'Only more than 2'}</Choice>
        </div>
        <ul dir={fa ? 'rtl' : 'ltr'} className="list-inside list-disc text-sm">
          {kept.map(([name, count]) => <li key={String(name)}>{name}: {count}</li>)}
        </ul>
        <p role="status">{fa ? `جمع: ${total} · تعداد سطر: ${kept.length}` : `Total: ${total} · Rows: ${kept.length}`}</p>
        <p className="text-xs text-muted">
          {fa ? 'هیچ فایل واقعی خوانده یا تغییر نکرد؛ این فقط نمایش پردازش است.' : 'No real file was read or changed; this only shows processing.'}
        </p>
      </div>
      <div className="space-y-1">
        <p className="font-semibold">{fa ? 'محیط اجرا و مدیر بسته' : 'Runtime and package manager'}</p>
        <p className="text-sm">
          {fa
            ? 'Node.js محیط اجرای جاوااسکریپت روی رایانه است. npm مدیر بسته است که کتابخانه‌ها را از package.json نصب می‌کند.'
            : 'Node.js is the JavaScript runtime on your computer. npm is the package manager that installs libraries from package.json.'}
        </p>
      </div>
      <div className="space-y-1">
        <p className="font-semibold">{fa ? 'از فهرست بسته‌ها نیاز را پیدا کن' : 'Find the dependency from the package list'}</p>
        <pre dir="ltr" className={`${code} overflow-x-auto text-xs`}>{'{\n  "dependencies": {\n    "papaparse": "^5.4.1",\n    "dayjs": "^1.11.13"\n  }\n}'}</pre>
        <div className="flex flex-wrap gap-2">
          <Choice pressed={feature === 'date'} onClick={() => setFeature('date')}>{fa ? 'نمایش تاریخ شمسی' : 'Show Persian date'}</Choice>
          <Choice pressed={feature === 'csv'} onClick={() => setFeature('csv')}>{fa ? 'خواندن فایل CSV' : 'Read a CSV file'}</Choice>
        </div>
        <p role="status">{feature === 'date'
          ? (fa ? 'پاسخ: dayjs برای کار با تاریخ.' : 'Answer: dayjs for working with dates.')
          : (fa ? 'پاسخ: papaparse برای خواندن CSV.' : 'Answer: papaparse for reading CSV.')}</p>
      </div>
    </Panel>
  );
}

/* Row 83: show where one click is displayed and where it is processed. */
export function ClickPath({ fa }: Props) {
  const [step, setStep] = useState<'browser' | 'server'>('browser');
  const [clicked, setClicked] = useState(false);
  return (
    <Panel label={fa ? 'مسیر یک کلیک' : 'Path of one click'}>
      <p>{fa ? 'دکمهٔ «افزودن» را بزن و ببین کدام بخش کجا انجام می‌شود.' : 'Press “Add” and see which part happens where.'}</p>
      <div className="flex flex-wrap gap-2">
        <Choice pressed={step === 'browser'} onClick={() => setStep('browser')}>{fa ? 'نمایش در مرورگر' : 'Display in browser'}</Choice>
        <Choice pressed={step === 'server'} onClick={() => setStep('server')}>{fa ? 'پردازش در سرور' : 'Processing on server'}</Choice>
      </div>
      <button type="button" className="vh-button vh-button-primary" onClick={() => setClicked(true)}>{fa ? 'کلیک روی افزودن' : 'Click Add'}</button>
      <ol className="list-inside list-decimal text-sm">
        <li>{fa ? 'مرورگر: کلیک را می‌گیرد و صفحه را نمایش می‌دهد.' : 'Browser: receives the click and displays the page.'}</li>
        <li>{fa ? 'مرورگر برای برنامهٔ محلی: فهرست را در حافظه یا ذخیرهٔ مرورگر به‌روز می‌کند.' : 'Browser for a local app: updates the list in memory or browser storage.'}</li>
        <li>{fa ? 'سرور برای برنامهٔ آنلاین: درخواست را پردازش می‌کند و پاسخ را برمی‌گرداند.' : 'Server for an online app: processes the request and returns a response.'}</li>
      </ol>
      <p role="status">{clicked
        ? (step === 'browser'
          ? (fa ? 'نمایش: مرورگر فهرست را نشان داد · پردازش: همان‌جا در مرورگر انجام شد.' : 'Display: the browser showed the list · Processing: happened in the browser.')
          : (fa ? 'نمایش: مرورگر پاسخ را نشان داد · پردازش: درخواست در سرور انجام شد.' : 'Display: the browser showed the response · Processing: the request ran on the server.'))
        : (fa ? 'هنوز کلیکی انجام نشده است.' : 'No click yet.')}</p>
    </Panel>
  );
}

/* Row 88: separate service name, address and where it runs. */
export function ServerMap({ fa }: Props) {
  const [where, setWhere] = useState<'local' | 'online'>('local');
  return (
    <Panel label={fa ? 'نام، نشانی و محل اجرای سرویس' : 'Service name, address and where it runs'}>
      <div className="flex flex-wrap gap-2">
        <Choice pressed={where === 'local'} onClick={() => setWhere('local')}>{fa ? 'روی همین رایانه' : 'On this computer'}</Choice>
        <Choice pressed={where === 'online'} onClick={() => setWhere('online')}>{fa ? 'روی هاست اینترنت' : 'On an internet host'}</Choice>
      </div>
      <table className="w-full text-sm">
        <thead><tr>
          <th className="text-start">{fa ? 'نام' : 'Name'}</th>
          <th className="text-start">{fa ? 'نشانی' : 'Address'}</th>
          <th className="text-start">{fa ? 'محل اجرا' : 'Runs on'}</th>
        </tr></thead>
        <tbody><tr>
          <td>{fa ? 'برنامهٔ هزینه' : 'Expense app'}</td>
          <td dir="ltr">{where === 'local' ? 'http://127.0.0.1:3000' : 'https://my-expenses.example'}</td>
          <td>{where === 'local' ? (fa ? 'پوشهٔ تمرین روی همین دستگاه' : 'the practice folder on this device') : (fa ? 'سرور هاست که همیشه روشن است' : 'the hosting server, always online')}</td>
        </tr></tbody>
      </table>
      <p role="status">{where === 'local'
        ? (fa ? 'این نشانی برای دوستت به رایانهٔ خودش اشاره می‌کند، نه پوشهٔ تو.' : 'This address points at your friend’s own computer, not your folder.')
        : (fa ? 'این نشانی برای هر کس روی اینترنت باز می‌شود؛ مسیر سرویس روی هاست است.' : 'Anyone can open this address on the internet; the service runs on the host.')}</p>
    </Panel>
  );
}

/* Rows 166, 167, 168: prerequisites, cost and account methods kept separate. */
export function SetupFacts({ fa }: Props) {
  const [tab, setTab] = useState<'needs' | 'cost' | 'account'>('needs');
  return (
    <Panel label={fa ? 'پیش‌نیاز، هزینه و حساب' : 'Prerequisites, cost and account'}>
      <div className="flex flex-wrap gap-2">
        <Choice pressed={tab === 'needs'} onClick={() => setTab('needs')}>{fa ? 'پیش‌نیاز' : 'Prerequisites'}</Choice>
        <Choice pressed={tab === 'cost'} onClick={() => setTab('cost')}>{fa ? 'هزینه' : 'Cost'}</Choice>
        <Choice pressed={tab === 'account'} onClick={() => setTab('account')}>{fa ? 'حساب و کلید' : 'Account and key'}</Choice>
      </div>
      {tab === 'needs' && <ul className="list-inside list-disc text-sm">
        <li>{fa ? 'سیستم: ویندوز ۱۰ یا ۱۱ برای برنامهٔ دسکتاپ.' : 'System: Windows 10 or 11 for the desktop app.'}</li>
        <li>{fa ? 'وابستگی: مرورگر Edge یا Chrome برای دیدن پیش‌نمایش محلی.' : 'Dependency: Edge or Chrome to view the local preview.'}</li>
        <li>{fa ? 'رفع کمبود: اگر ابزاری نبود، درس با نمونهٔ مرورگر ادامه می‌یابد و راهنمای نصب کنار همان مورد می‌آید.' : 'Fix: if a tool is missing, the lesson continues with the browser sample and install help appears beside that item.'}</li>
      </ul>}
      {tab === 'cost' && <ul className="list-inside list-disc text-sm">
        <li>{fa ? 'مجوز برنامه: VibeHub و ابزارهای این درس در این تمرین رایگان‌اند.' : 'App license: VibeHub and the tools in this exercise are free for this practice.'}</li>
        <li>{fa ? 'اشتراک سرویس: مدل آنلاین به حساب و سهمیهٔ ارائه‌دهنده بستگی دارد.' : 'Service subscription: an online model depends on the provider account and quota.'}</li>
        <li>{fa ? 'مصرف مدل: با تعداد توکن ورودی و خروجی محاسبه می‌شود؛ نرخ واقعی را از خود ارائه‌دهنده بگیر.' : 'Model usage: counted from input and output tokens; get real rates from the provider.'}</li>
      </ul>}
      {tab === 'account' && <ul className="list-inside list-disc text-sm">
        <li>{fa ? 'ورود: نام کاربری در وب‌سایت ارائه‌دهنده، برای دیدن حساب و سهمیه.' : 'Login: username on the provider site to see the account and quota.'}</li>
        <li>{fa ? 'کلید API: یک رشتهٔ محرمانه که فقط در تنظیمات امن یا متغیر محیطی نگهداری می‌شود.' : 'API key: a secret string kept only in secure settings or an environment variable.'}</li>
        <li>{fa ? 'کارت: اگر سرویس پرداخت لازم داشت، در صفحهٔ خود ارائه‌دهنده؛ هرگز در چت یا فایل پروژه.' : 'Card: if the service needs payment, on the provider page; never in chat or project files.'}</li>
        <li>{fa ? 'روش محلی: تمرین‌های این درس بدون ورود و کلید کار می‌کنند.' : 'Local method: this lesson’s exercises work without login or key.'}</li>
      </ul>}
    </Panel>
  );
}

/* Row 188: diagram of assistant, connection and tool with a disconnect path. */
export function McpMap({ fa }: Props) {
  const [connected, setConnected] = useState(true);
  return (
    <Panel label={fa ? 'اتصال دستیار به ابزار' : 'Assistant to tool connection'}>
      <div dir="ltr" className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded border border-border bg-surface-alt px-2 py-1">{fa ? 'دستیار' : 'Assistant'}</span>
        <span aria-hidden="true">↔</span>
        <span className="rounded border border-border bg-surface-alt px-2 py-1">{fa ? 'اتصال MCP' : 'MCP connection'}</span>
        <span aria-hidden="true">↔</span>
        <span className={connected ? 'rounded border border-border bg-surface-alt px-2 py-1' : 'rounded border border-dashed border-border px-2 py-1 text-muted'}>{fa ? 'ابزار نمونه' : 'Sample tool'}</span>
      </div>
      <button type="button" className="vh-button vh-button-secondary" onClick={() => setConnected(!connected)}>
        {connected ? (fa ? 'قطع دسترسی این اتصال' : 'Disconnect this connection') : (fa ? 'اتصال دوباره' : 'Connect again')}
      </button>
      <p role="status">{connected
        ? (fa ? 'اتصال برقرار است؛ دستیار فقط پس از تأیید تو ابزار را صدا می‌زند.' : 'Connected; the assistant calls the tool only after your approval.')
        : (fa ? 'اتصال قطع شد؛ ابزار نمونه دیگر در دسترس دستیار نیست.' : 'Disconnected; the sample tool is no longer available to the assistant.')}</p>
    </Panel>
  );
}

/* Row 222: a failed item shows help beside it and a retry button. */
export function FailureHelp({ fa }: Props) {
  const [state, setState] = useState<'failed' | 'ready'>('failed');
  return (
    <Panel label={fa ? 'رفع کمبود و بررسی دوباره' : 'Fix a missing need and retry'}>
      <p>{fa ? 'بررسی: اگر Python نصب نبود، این مورد ناموفق می‌شود. راهنما کنار همان مورد است.' : 'Check: if Python is missing, this item fails. Help stays beside the item.'}</p>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-border p-2">
        <span role="status">{state === 'failed'
          ? (fa ? 'Python پیدا نشد' : 'Python was not found')
          : (fa ? 'Python پیدا شد و آماده است' : 'Python found and ready')}</span>
        <span className="text-sm text-muted">{fa ? 'راهنما: صفحهٔ نصب رسمی را باز کن، سپس دوباره بررسی کن.' : 'Help: open the official install page, then check again.'}</span>
        <button type="button" className="vh-button vh-button-secondary" onClick={() => setState('ready')}>
          {fa ? 'بررسی دوباره' : 'Check again'}
        </button>
      </div>
      <p>{state === 'ready'
        ? (fa ? 'بررسی دوباره موفق شد؛ درس ادامه دارد.' : 'The retry succeeded; the lesson continues.')
        : (fa ? 'تا نصب نشدن رفع نشود، بررسی دوباره همان نتیجه را نشان می‌دهد.' : 'Until the missing tool is fixed, retrying shows the same result.')}</p>
    </Panel>
  );
}

/* Row 140: a small relational diagram whose alt text carries the order. */
/* Row 47: one ready path with demo values and one custom path. No real key is shown. */
export function ConnectionPaths({ fa }: Props) {
  const [path, setPath] = useState<'ready' | 'custom'>('ready');
  const rows = fa
    ? {
        ready: {
          title: 'مسیر آماده: ارائه‌دهندهٔ داخل فهرست',
          steps: [
            ['فرمان', '/connect'],
            ['ارائه‌دهنده', 'OpenRouter'],
            ['کلید نمایشی', 'sk-demo-ready-not-real'],
            ['مدل', 'openrouter/auto'],
          ],
          note: 'کلید نمایشی فقط برای دیدن شکل ورودی است؛ کلید واقعی را از تنظیمات امن یا متغیر محیطی وارد کن.',
        },
        custom: {
          title: 'مسیر سفارشی: API سازگار',
          steps: [
            ['نشانی پایه', 'https://api.example.com/v1'],
            ['کلید نمایشی', 'sk-demo-custom-not-real'],
            ['شناسهٔ مدل', 'example/model-1'],
            ['بررسی', 'یک پیام کوتاه و بررسی پاسخ ۲۰۰'],
          ],
          note: 'اگر پاسخ 401 یا 404 گرفتی، کلید و نشانی را بررسی کن؛ این مقادیر فقط نمایشی‌اند.',
        },
      }
    : {
        ready: {
          title: 'Ready path: listed provider',
          steps: [
            ['Command', '/connect'],
            ['Provider', 'OpenRouter'],
            ['Demo key', 'sk-demo-ready-not-real'],
            ['Model', 'openrouter/auto'],
          ],
          note: 'The demo key only shows the shape of the input; enter a real key in secure settings or an environment variable.',
        },
        custom: {
          title: 'Custom path: compatible API',
          steps: [
            ['Base URL', 'https://api.example.com/v1'],
            ['Demo key', 'sk-demo-custom-not-real'],
            ['Model ID', 'example/model-1'],
            ['Check', 'Send one short message and check for a 200 reply'],
          ],
          note: 'If you get 401 or 404, check the key and the base URL; these values are demo-only.',
        },
      };
  const current = rows[path];
  return (
    <Panel label={fa ? 'مسیر آماده و مسیر سفارشی' : 'Ready path and custom path'}>
      <div className="flex flex-wrap gap-2">
        <Choice pressed={path === 'ready'} onClick={() => setPath('ready')}>{fa ? 'مسیر آماده' : 'Ready path'}</Choice>
        <Choice pressed={path === 'custom'} onClick={() => setPath('custom')}>{fa ? 'مسیر سفارشی' : 'Custom path'}</Choice>
      </div>
      <p className="font-semibold">{current.title}</p>
      <table className="w-full text-sm">
        <tbody>
          {current.steps.map(([label, value]) => <tr key={label}>
            <th className="p-1 text-start">{label}</th>
            <td dir="ltr" className="p-1 text-left font-mono text-xs">{value}</td>
          </tr>)}
        </tbody>
      </table>
      <p role="status" className="text-sm text-muted">{current.note}</p>
    </Panel>
  );
}

/* Row 130: branch, test, new version and rollback on one practice file. */
export function MaintenancePractice({ fa }: Props) {
  const [step, setStep] = useState<'idle' | 'branch' | 'tested' | 'versioned' | 'rolledBack'>('idle');
  const next = () => setStep(step === 'idle' ? 'branch'
    : step === 'branch' ? 'tested'
    : step === 'tested' ? 'versioned'
    : 'rolledBack');
  const label = step === 'idle' ? (fa ? 'شاخهٔ تغییر بساز' : 'Create change branch')
    : step === 'branch' ? (fa ? 'آزمون را اجرا کن' : 'Run the test')
    : step === 'tested' ? (fa ? 'نسخهٔ تازه را ثبت کن' : 'Tag the new version')
    : (fa ? 'بازگشت به نسخهٔ قبلی' : 'Roll back to previous version');
  const message = step === 'idle' ? (fa ? 'هنوز تغییری شروع نشده است.' : 'No change has started yet.')
    : step === 'branch' ? (fa ? 'شاخهٔ fix/total ساخته شد؛ نسخهٔ اصلی دست‌نخورده است.' : 'Branch fix/total created; main stays untouched.')
    : step === 'tested' ? (fa ? 'آزمون قبولی روی شاخه سبز شد.' : 'The acceptance test passed on the branch.')
    : step === 'versioned' ? (fa ? 'نسخهٔ v1.0.1 ثبت شد و در دسترس است.' : 'Version v1.0.1 is tagged and available.')
    : (fa ? 'بازگشت به v1.0.0 انجام شد؛ فایل سالم قبلی دوباره فعال است.' : 'Rolled back to v1.0.0; the previous healthy file is active again.');
  return (
    <Panel label={fa ? 'نگهداری: شاخه، آزمون، نسخه و بازگشت' : 'Maintenance: branch, test, version and rollback'}>
      <p dir="ltr" className="text-left font-mono text-xs">main: v1.0.0</p>
      <button type="button" className="vh-button vh-button-primary" disabled={step === 'rolledBack'} onClick={next}>
        {step === 'rolledBack' ? (fa ? 'تمرین کامل شد' : 'Practice complete') : label}
      </button>
      <p role="status">{message}</p>
      <button type="button" className="vh-button vh-button-secondary" onClick={() => setStep('idle')}>
        {fa ? 'شروع دوباره' : 'Start over'}
      </button>
    </Panel>
  );
}

/* Row 139: numbered guide points on a real lesson image. */
export function GuidePoints({ fa }: Props) {
  const [active, setActive] = useState(0);
  const points = fa
    ? [
        ['۱', 'عنوان و توضیح کوتاه صفحه', 'کاربر اول می‌بیند صفحه دربارهٔ چیست.'],
        ['۲', 'ورودی‌های برچسب‌دار', 'واحد کنار برچسب است تا کاربر بداند چه وارد کند.'],
        ['۳', 'دکمهٔ اصلی و نتیجه', 'دکمهٔ اصلی پیدا و نتیجه زیر آن خوانده می‌شود.'],
      ]
    : [
        ['1', 'Title and short description', 'The user first sees what the page is about.'],
        ['2', 'Labelled inputs', 'The unit sits beside the label so the user knows what to enter.'],
        ['3', 'Primary button and result', 'The main button is easy to find and the result appears below it.'],
      ];
  return (
    <Panel label={fa ? 'نقاط راهنمای شماره‌دار روی تصویر' : 'Numbered guide points on the image'}>
      <figure className="space-y-2">
        <div className="relative mx-auto max-w-xl">
          <img src="/tutorials/screenshots/course-design-result.webp" alt={fa ? 'نمونهٔ فرم بودجه با ورودی‌های برچسب‌دار، دکمهٔ محاسبه و نتیجه.' : 'Sample budget form with labelled inputs, calculate button and result.'} className="w-full rounded-lg border border-border" />
          {[
            { left: '12%', top: '12%' },
            { left: '12%', top: '42%' },
            { left: '12%', top: '70%' },
          ].map((position, index) => <button key={index} type="button" aria-label={fa ? `نقطهٔ ${points[index]![0]}` : `Point ${points[index]![0]}`} aria-pressed={active === index} onClick={() => setActive(index)} className="absolute flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-primary text-sm font-bold text-white shadow" style={position}>{points[index]![0]}</button>)}
        </div>
        <figcaption className="rounded border border-border bg-surface-alt p-2 text-sm">
          <strong>{points[active]![1]}</strong> — {points[active]![2]}
        </figcaption>
      </figure>
    </Panel>
  );
}

export function LessonDiagram({ fa }: Props) {  const label = fa
    ? 'نمودار رابطه: پوشه به نشست، نشست به درخواست، درخواست به تغییر فایل و تغییر به آزمون وصل است.'
    : 'Relationship diagram: folder connects to session, session to request, request to file change and change to check.';
  const nodes = fa
    ? ['پوشه', 'نشست', 'درخواست', 'تغییر', 'آزمون']
    : ['Folder', 'Session', 'Request', 'Change', 'Check'];
  return (
    <Panel label={fa ? 'نمودار رابطهٔ درس' : 'Lesson relationship diagram'}>
      <ol dir={fa ? 'rtl' : 'ltr'} className="flex flex-wrap items-center gap-2 text-sm" aria-label={label}>
        {nodes.map((node, index) => <li key={node} className="flex items-center gap-2">
          <span className="rounded border border-border bg-surface-alt px-2 py-1">{node}</span>
          {index < nodes.length - 1 && <span aria-hidden="true">←</span>}
        </li>)}
      </ol>
      <p className="text-sm text-muted">{label}</p>
    </Panel>
  );
}
