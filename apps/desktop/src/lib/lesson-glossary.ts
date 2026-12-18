// One source for the workshop vocabulary. A term is written the same way in
// the lesson brief and in the glossary, and every entry carries a definition,
// a concrete example and the lesson that uses it. English terms keep a Persian
// pronunciation so a beginner can say them out loud in class.

export type GlossaryTerm = {
  id: string;
  fa: string;
  en: string;
  say: string;
  definition: { fa: string; en: string };
  example: { fa: string; en: string };
  lesson: string;
};

export const glossary: GlossaryTerm[] = [
  {
    id: 'vibe-coding', fa: 'وایب‌کدینگ', en: 'Vibe coding', say: 'وایب کودینگ',
    definition: { fa: 'ساختن با توصیف نتیجه به زبان طبیعی و آزمودن همان نتیجه، به‌جای نوشتن همهٔ خط‌ها از حفظ.', en: 'Building by describing the result in plain language and testing that result, instead of writing every line from memory.' },
    example: { fa: '«یک فهرست دو کاره بساز که با تیک زدن، کار خط بخورد.» بعد خودت تیک می‌زنی.', en: '“Build a two-task list where checking one crosses it out.” Then you check one yourself.' },
    lesson: 'vibe-intro',
  },
  {
    id: 'agent', fa: 'ایجنت', en: 'Agent', say: 'ایجنت',
    definition: { fa: 'برنامه‌ای که فایل‌ها را می‌خواند، پیشنهاد تغییر می‌دهد و ابزار را اجرا می‌کند؛ فقط متن تولید نمی‌کند.', en: 'A program that reads files, proposes edits and runs tools; it does more than produce text.' },
    example: { fa: 'OpenCode فایل index.html را می‌خواند و یک تغییر پیشنهاد می‌دهد.', en: 'OpenCode reads index.html and proposes one change.' },
    lesson: 'agent-model-basics',
  },
  {
    id: 'model', fa: 'مدل', en: 'Model', say: 'مادِل',
    definition: { fa: 'بخشی که پاسخ و پیشنهاد را می‌سازد. مدل داخل برنامه انتخاب می‌شود و با خود برنامه یکی نیست.', en: 'The part that produces the answer and the proposal. The model is chosen inside the app and is not the app itself.' },
    example: { fa: 'در OpenCode از فهرست مدل‌ها یکی را انتخاب می‌کنی؛ نام برنامه عوض نمی‌شود.', en: 'In OpenCode you pick one name from the model list; the app name does not change.' },
    lesson: 'agent-model-basics',
  },
  {
    id: 'provider', fa: 'ارائه‌دهنده', en: 'Provider', say: 'پرووایدر',
    definition: { fa: 'حساب و سرویسی که دسترسی، سهمیه و هزینهٔ مدل را نگه می‌دارد.', en: 'The account and service that hold access, quota and cost for the model.' },
    example: { fa: 'پیام «سهمیه تمام شد» از ارائه‌دهنده می‌آید، نه از پوشهٔ پروژه.', en: 'A “quota used up” message comes from the provider, not from the project folder.' },
    lesson: 'agent-model-basics',
  },
  {
    id: 'workspace', fa: 'محیط کار', en: 'Workspace', say: 'وُرک‌اسپیس',
    definition: { fa: 'پوشه‌ای که ابزار فقط داخل آن می‌خواند و می‌نویسد.', en: 'The folder the tool may read and write inside.' },
    example: { fa: 'پوشهٔ first-vibe محیط کار است؛ فایل‌های بیرون آن نباید عوض شوند.', en: 'first-vibe is the workspace; files outside it must not change.' },
    lesson: 'desktop-agent-basics',
  },
  {
    id: 'prompt', fa: 'درخواست', en: 'Prompt', say: 'پرامپت',
    definition: { fa: 'متنی که هدف، محدودیت و معیار موفقیت را به ابزار می‌گوید.', en: 'The text that tells the tool the goal, the limit and the success check.' },
    example: { fa: '«فقط index.html را عوض کن. آزمون: با دو کار و یک تیک، عدد ۱ شود.»', en: '“Change only index.html. Test: two tasks with one checked shows 1.”' },
    lesson: 'prompt-basics',
  },
  {
    id: 'extension', fa: 'پسوند فایل', en: 'File extension', say: 'اکستنشن',
    definition: { fa: 'آخرین بخش نام فایل که نوع آن را تعیین می‌کند.', en: 'The last part of a file name that decides its type.' },
    example: { fa: 'index.html در مرورگر باز می‌شود؛ index.html.txt فقط متن است.', en: 'index.html opens in a browser; index.html.txt is only text.' },
    lesson: 'files-and-projects',
  },
  {
    id: 'terminal', fa: 'ترمینال', en: 'Terminal', say: 'تِرمینال',
    definition: { fa: 'پنجره‌ای که فرمان متنی می‌گیرد و پاسخ متنی می‌دهد.', en: 'A window that takes a text command and prints a text answer.' },
    example: { fa: 'Get-Location مسیر پوشهٔ فعلی را نشان می‌دهد.', en: 'Get-Location prints the current folder path.' },
    lesson: 'cli-basics',
  },
  {
    id: 'token', fa: 'توکن', en: 'Token', say: 'توکن',
    definition: { fa: 'واحد کوچک متن که مدل می‌شمارد؛ می‌تواند بخشی از یک واژه باشد.', en: 'A small unit of text the model counts; it can be part of a word.' },
    example: { fa: 'هزینه با تعداد توکن ورودی و خروجی حساب می‌شود، نه با تعداد پیام.', en: 'Cost follows input and output tokens, not the number of messages.' },
    lesson: 'model-cost-context',
  },
  {
    id: 'context-window', fa: 'پنجرهٔ زمینه', en: 'Context window', say: 'کانتکست ویندو',
    definition: { fa: 'ظرفیت محدودی که پیام‌ها و فایل‌های همان نشست در آن جا می‌گیرند.', en: 'The limited capacity that holds the messages and files of one session.' },
    example: { fa: 'با پر شدن ظرفیت، بخش قدیمی گفت‌وگو از دست می‌رود.', en: 'When capacity fills, the oldest part of the conversation drops out.' },
    lesson: 'model-cost-context',
  },
  {
    id: 'commit', fa: 'ثبت', en: 'Commit', say: 'کامیت',
    definition: { fa: 'عکس محلی از فایل‌های انتخاب‌شده با یک پیام.', en: 'A local snapshot of the selected files with one message.' },
    example: { fa: 'ثبت فقط index.html، یادداشت شخصی را بیرون می‌گذارد.', en: 'Committing only index.html leaves the personal note out.' },
    lesson: 'git-first-commit',
  },
  {
    id: 'branch', fa: 'شاخه', en: 'Branch', say: 'برنچ',
    definition: { fa: 'مسیر جدا برای تغییرها تا نسخهٔ اصلی دست‌نخورده بماند.', en: 'A separate path for changes so the main version stays untouched.' },
    example: { fa: 'شاخهٔ practice دو تغییر را جدا نگه می‌دارد و بعد در main ادغام می‌شود.', en: 'The practice branch keeps two changes apart and later merges into main.' },
    lesson: 'git-agent-github',
  },
  {
    id: 'remote', fa: 'مقصد دوردست', en: 'Remote', say: 'ریموت',
    definition: { fa: 'نسخه‌ای از مخزن که روی سرویس بیرونی نگه‌داری می‌شود.', en: 'A copy of the repository kept on an external service.' },
    example: { fa: 'ارسال، ثبت‌های محلی را به مقصد دوردست می‌فرستد.', en: 'A push sends local commits to the remote.' },
    lesson: 'git-agent-github',
  },
  {
    id: 'diff', fa: 'تفاوت', en: 'Diff', say: 'دیف',
    definition: { fa: 'نمایش خط‌های حذف‌شده و اضافه‌شده بین دو نسخه.', en: 'A view of removed and added lines between two versions.' },
    example: { fa: 'خط با علامت منفی حذف شده و خط با علامت مثبت اضافه شده است.', en: 'A minus line was removed and a plus line was added.' },
    lesson: 'code-review',
  },
  {
    id: 'api', fa: 'ای‌پی‌آی', en: 'API', say: 'ای پی آی',
    definition: { fa: 'قراردادی که دو برنامه با آن درخواست و پاسخ رد و بدل می‌کنند.', en: 'A contract two programs use to exchange a request and a response.' },
    example: { fa: 'درخواست GET /v1/items با پاسخ 200 و فهرست اقلام.', en: 'A GET /v1/items request with a 200 response and a list of items.' },
    lesson: 'external-model-api',
  },
  {
    id: 'localhost', fa: 'میزبان محلی', en: 'Localhost', say: 'لوکال‌هاست',
    definition: { fa: 'نامی که روی هر دستگاه به همان دستگاه اشاره می‌کند.', en: 'A name that points at whichever device reads it.' },
    example: { fa: 'برای دوستت 127.0.0.1 یعنی رایانهٔ خودش، نه رایانهٔ تو.', en: 'For a friend, 127.0.0.1 means their own machine, not yours.' },
    lesson: 'config-deploy',
  },
  {
    id: 'port', fa: 'پورت', en: 'Port', say: 'پورت',
    definition: { fa: 'شماره‌ای که سرویس روی یک دستگاه با آن شناخته می‌شود.', en: 'A number that identifies a service on one device.' },
    example: { fa: 'http://127.0.0.1:5173 با پورت ۵۱۷۳ باز می‌شود.', en: 'http://127.0.0.1:5173 opens on port 5173.' },
    lesson: 'config-deploy',
  },
  {
    id: 'env-var', fa: 'متغیر محیطی', en: 'Environment variable', say: 'انوایرمنت وریبل',
    definition: { fa: 'مقداری بیرون از کد که برنامه هنگام اجرا می‌خواند.', en: 'A value outside the code that the program reads at run time.' },
    example: { fa: 'کلید در .env.local می‌ماند و فقط .env.example با مقدار جعلی ارسال می‌شود.', en: 'The key stays in .env.local; only .env.example with a fake value ships.' },
    lesson: 'safe-agent-use',
  },
  {
    id: 'database', fa: 'پایگاه داده', en: 'Database', say: 'دیتابیس',
    definition: { fa: 'جایی برای نگه‌داری رکوردها که می‌توان آن‌ها را خواند و ویرایش کرد.', en: 'A place that stores records you can read and edit.' },
    example: { fa: 'یک رکورد هزینه ثبت می‌شود، بازخوانی می‌شود و مبلغش ویرایش می‌شود.', en: 'One expense row is inserted, read back and its amount edited.' },
    lesson: 'data-storage',
  },
  {
    id: 'frontend-backend', fa: 'فرانت‌اند و بک‌اند', en: 'Frontend and backend', say: 'فرانت‌اند اند بک‌اند',
    definition: { fa: 'فرانت‌اند چیزی است که کاربر می‌بیند؛ بک‌اند پردازش و ذخیره را انجام می‌دهد.', en: 'The frontend is what the user sees; the backend does processing and storage.' },
    example: { fa: 'کلیک دکمه در مرورگر دیده می‌شود؛ ذخیرهٔ رکورد در بک‌اند رخ می‌دهد.', en: 'The button click happens in the browser; the row is saved in the backend.' },
    lesson: 'web-building-blocks',
  },
  {
    id: 'build', fa: 'ساخت', en: 'Build', say: 'بیلد',
    definition: { fa: 'تبدیل سورس به فایل‌های آمادهٔ اجرا در پوشهٔ خروجی.', en: 'Turning source into run-ready files in an output folder.' },
    example: { fa: 'پوشهٔ dist/index.html خروجی ساخت است، نه سورس اصلی.', en: 'dist/index.html is build output, not the source.' },
    lesson: 'config-deploy',
  },
  {
    id: 'deploy', fa: 'انتشار', en: 'Deploy', say: 'دیپلوی',
    definition: { fa: 'گذاشتن نسخهٔ آماده روی مقصدی که دیگران به آن دسترسی دارند.', en: 'Putting a ready version on a destination other people can reach.' },
    example: { fa: 'پیش‌نمایش وب را در مرورگر دوم باز کن و بعد جمع کن.', en: 'Open the web preview in a second browser, then take it down.' },
    lesson: 'release-basics',
  },
  {
    id: 'boundary', fa: 'حالت مرزی', en: 'Boundary case', say: 'بانداری کیس',
    definition: { fa: 'ورودی‌ای در لبهٔ مجاز، مثل صفر یا خالی، که رفتار را مشخص می‌کند.', en: 'An input at the edge of what is allowed, such as zero or empty.' },
    example: { fa: 'صفر باید ثبت شود؛ مبلغ منفی باید رد شود.', en: 'Zero should save; a negative amount should be rejected.' },
    lesson: 'testing-basics',
  },
  {
    id: 'skill', fa: 'اسکیل', en: 'Skill', say: 'اسکیل',
    definition: { fa: 'راهنمای تکرارشدنی با مراحل، نمونه و معیار که ابزار آن را پیدا می‌کند.', en: 'A repeatable guide with steps, samples and checks that the tool can discover.' },
    example: { fa: 'بررسی فرم با پنج معیار ثابت در چند پروژه یک اسکیل است.', en: 'Reviewing a form with five fixed rules across projects is a skill.' },
    lesson: 'skill-basics',
  },
  {
    id: 'mcp', fa: 'ام‌سی‌پی', en: 'MCP', say: 'ام سی پی',
    definition: { fa: 'اتصال استاندارد ابزار بیرونی به دستیار، همراه با حد دسترسی.', en: 'A standard connection from an external tool to the assistant, with a scope.' },
    example: { fa: 'اتصال فقط‌خواندنی به یک سرویس و یک روش قطع مشخص.', en: 'A read-only connection to a service with a clear way to disconnect.' },
    lesson: 'skill-basics',
  },
  {
    id: 'prd', fa: 'مشخصات محصول', en: 'Product brief', say: 'پی آر دی',
    definition: { fa: 'یک صفحه با کاربر، قابلیت‌ها، خارج از دامنه و معیار پذیرش.', en: 'One page with the user, features, out-of-scope items and an acceptance check.' },
    example: { fa: '«برای دانشجو. ثبت هزینه، جمع روزانه، بازخوانی. بدون ورود کاربر.»', en: '“For a student. Save expense, daily total, reload. No sign-in.”' },
    lesson: 'project-brief',
  },
  {
    id: 'agents-md', fa: 'قاعدهٔ پروژه', en: 'AGENTS.md', say: 'ایجنز ام دی',
    definition: { fa: 'فایلی در ریشهٔ پوشه که قاعده‌های ثابت همان پروژه را می‌گوید.', en: 'A file at the folder root that states the fixed rules of that project.' },
    example: { fa: '«همیشه فارسی پاسخ بده و مسیرها را نسبی بنویس.»', en: '“Always answer in Persian and write relative paths.”' },
    lesson: 'skill-basics',
  },
];

const byLesson: Record<string, string[]> = {
  'vibe-intro': ['vibe-coding', 'prompt', 'boundary'],
  'agent-model-basics': ['agent', 'model', 'provider', 'workspace'],
  'files-and-projects': ['extension', 'workspace', 'build'],
  'desktop-agent-basics': ['workspace', 'agent', 'model', 'prompt'],
  'first-project': ['vibe-coding', 'prompt', 'extension'],
  'prompt-basics': ['prompt', 'boundary', 'agent'],
  'design-basics': ['frontend-backend', 'prompt', 'boundary'],
  'debugging-with-agent': ['diff', 'terminal', 'boundary'],
  'project-brief': ['prd', 'prompt', 'agents-md'],
  'programming-basics': ['boundary', 'frontend-backend', 'api'],
  'web-building-blocks': ['frontend-backend', 'extension', 'build'],
  'cli-basics': ['terminal', 'workspace', 'localhost'],
  'data-storage': ['database', 'frontend-backend', 'env-var'],
  'testing-basics': ['boundary', 'diff', 'build'],
  'git-first-commit': ['commit', 'diff', 'workspace'],
  'git-agent-github': ['commit', 'branch', 'remote'],
  'safe-agent-use': ['env-var', 'mcp', 'workspace'],
  'code-review': ['diff', 'commit', 'prompt'],
  'model-cost-context': ['token', 'context-window', 'provider'],
  'external-model-api': ['api', 'provider', 'env-var'],
  'skill-basics': ['skill', 'agents-md', 'mcp'],
  'clean-code': ['diff', 'build', 'boundary'],
  'config-deploy': ['build', 'deploy', 'localhost', 'port'],
  'release-basics': ['deploy', 'commit', 'remote'],
};

export function lessonGlossary(lessonId: string): GlossaryTerm[] {
  const ids = byLesson[lessonId] ?? [];
  return ids.flatMap(id => glossary.find(term => term.id === id) ?? []);
}
