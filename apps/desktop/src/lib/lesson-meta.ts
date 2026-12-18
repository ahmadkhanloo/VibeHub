// Lesson contract shared by the whole workshop path: time, prerequisite,
// visible output, a short checklist and help for each step. The article keeps
// the prose; this file keeps the parts a beginner needs before starting and
// before marking the lesson done.

export type LessonMeta = {
  minutes: number;
  prerequisite: { fa: string; en: string };
  output: { fa: string; en: string };
  checklist: { fa: string[]; en: string[] };
  deliverable: { fa: string; en: string };
  /** One short hint per numbered step, in the same order as the article. */
  hints: { fa: string[]; en: string[] };
  /** Progressive help: a hint, an approach, then a sample answer. */
  help: { fa: [string, string, string]; en: [string, string, string] };
};

const meta: Record<string, LessonMeta> = {
  'vibe-intro': {
    minutes: 10,
    prerequisite: { fa: 'هیچ نرم‌افزاری لازم نیست. کاغذ و قلم کافی است.', en: 'No software needed. Paper and a pen are enough.' },
    output: { fa: 'یک درخواست نوشته‌شده با یک معیار آزمون که خودت می‌توانی بسنجی.', en: 'A written request with one success check you can run yourself.' },
    checklist: {
      fa: ['یک کار کوچک را به یک جملهٔ درخواست تبدیل کردم.', 'برای همان جمله یک آزمون قابل مشاهده نوشتم.', 'چرخهٔ درخواست، بررسی، آزمون و اصلاح را یک بار روی نمونه اجرا کردم.'],
      en: ['I turned one small task into a request sentence.', 'I wrote one visible check for it.', 'I ran the request, review, test and fix cycle once.'],
    },
    deliverable: { fa: 'این درخواست ورودی درس ۲ است: چهار نام را روی همان مثال جدا می‌کنیم.', en: 'This request feeds lesson 2, where we separate the four roles on the same example.' },
    hints: {
      fa: ['کاری را انتخاب کن که نتیجه‌اش را در یک نگاه ببینی؛ مثلاً «یک کار را تیک بزن».', 'خواسته را به سه بخش بشکن: چه چیزی، با چه محدودیتی، چطور بفهمم درست است.', 'پاسخ را با فایل‌های پوشه مقایسه کن، نه با جملهٔ «انجام شد».'],
      en: ['Pick a task whose result you can see at a glance, such as “check one task off”.', 'Split the request into what, with which limit, and how you will know it worked.', 'Compare the answer with the files in the folder, not with “done”.'],
    },
    help: {
      fa: ['به نتیجهٔ قابل مشاهده فکر کن، نه به فناوری.', 'اول آزمون را بنویس، بعد درخواست را.', 'نمونه: «یک فهرست دو کاره بساز. با تیک زدن، کار خط بخورد. آزمون: یکی را تیک می‌زنم؛ فقط همان خط می‌خورد.»'],
      en: ['Think about a visible result, not the technology.', 'Write the check first, then the request.', 'Sample: “Build a two-task list. Checking one crosses it out. Test: I check one; only that one changes.”'],
    },
  },
  'agent-model-basics': {
    minutes: 15,
    prerequisite: { fa: 'بدون نصب. اگر OpenCode را داری، همان را کنار متن باز کن.', en: 'No install. If you have OpenCode, keep it open beside the lesson.' },
    output: { fa: 'چهار نقش مدل، ایجنت، ارائه‌دهنده و محیط کار را روی یک مثال جدا می‌کنی.', en: 'You separate model, agent, provider and workspace on one example.' },
    checklist: {
      fa: ['پوشه را از حساب جدا کردم.', 'می‌دانم خطای سهمیه مربوط به ارائه‌دهنده است.', 'برای هر چهار نقش یک مثال از پروژهٔ خودم دارم.'],
      en: ['I separated the folder from the account.', 'I know a quota error belongs to the provider.', 'I have one example per role from my own project.'],
    },
    deliverable: { fa: 'درس ۳ روی همین پوشه، پسوند و نام فایل را بررسی می‌کند.', en: 'Lesson 3 inspects file names and extensions in that same folder.' },
    hints: {
      fa: ['هر نام را روی یک کاغذ جدا بنویس و مثال خودت را کنارش بگذار.', 'اگر پیام خطا دیدی، اول بپرس کدام نقش آن را داده است.', 'نام مدل را با نام برنامه اشتباه نگیر؛ مدل داخل برنامه انتخاب می‌شود.'],
      en: ['Write each name on its own line with your own example.', 'When you see an error, ask which role produced it.', 'Do not confuse a model name with an app name; the app hosts the model choice.'],
    },
    help: {
      fa: ['به تفاوت «برنامه» و «حساب» فکر کن.', 'مدل پاسخ را تولید می‌کند، ایجنت فایل را می‌خواند، ارائه‌دهنده دسترسی و سهمیه را می‌دهد، محیط پوشهٔ کار است.', 'نمونه: OpenCode محیط است، مدل انتخاب‌شده مدل، حساب ارائه‌دهنده و پوشهٔ first-vibe محیط کار.'],
      en: ['Think about the difference between an app and an account.', 'The model writes, the agent reads files, the provider grants access and quota, the workspace is the folder.', 'Sample: OpenCode is the workspace app, the chosen name is the model, the account is the provider, first-vibe is the folder.'],
    },
  },
  'files-and-projects': {
    minutes: 15,
    prerequisite: { fa: 'ویندوز و File Explorer. نمایش پسوندها باید روشن شود.', en: 'Windows and File Explorer. File name extensions must be visible.' },
    output: { fa: 'فایل با پسوند درست را از فایل با پسوند اشتباه تشخیص می‌دهی.', en: 'You tell a correct extension from a wrong one.' },
    checklist: {
      fa: ['نمایش پسوندها را روشن کردم.', 'نام کامل index.html را دیدم.', 'از فایل تمرین یک کپی سالم گرفتم.'],
      en: ['I turned on file name extensions.', 'I saw the full name index.html.', 'I made a working copy of the practice file.'],
    },
    deliverable: { fa: 'درس ۴ همین پوشه را در OpenCode باز می‌کند.', en: 'Lesson 4 opens this same folder in OpenCode.' },
    hints: {
      fa: ['در Explorer به زبانهٔ View برو و File name extensions را روشن کن.', 'پسوند آخر نام، نوع فایل را تعیین می‌کند؛ html.txt یک فایل متنی است.', 'برای کپی سالم، Ctrl+C و Ctrl+V و بعد نام تازه بده.'],
      en: ['In Explorer open the View tab and turn on File name extensions.', 'The last extension decides the type; html.txt is a text file.', 'For a working copy press Ctrl+C then Ctrl+V and rename it.'],
    },
    help: {
      fa: ['به آخر نام فایل نگاه کن.', 'نام را از راست به چپ بخوان: نام، سپس پسوند.', 'نمونه: index.html باز می‌شود؛ index.html.txt فقط متن است.'],
      en: ['Look at the end of the file name.', 'Read right to left: base name, then extension.', 'Sample: index.html opens; index.html.txt is plain text.'],
    },
  },
  'desktop-agent-basics': {
    minutes: 25,
    prerequisite: { fa: 'OpenCode Desktop نصب‌شده و یک مدل پاسخ‌گو؛ یا نمونهٔ آمادهٔ داخل درس.', en: 'OpenCode Desktop installed with a responding model, or the sample inside the lesson.' },
    output: { fa: 'پوشهٔ درست باز می‌شود و پیام اول هیچ فایلی را عوض نمی‌کند.', en: 'The right folder is open and the first message changes no file.' },
    checklist: {
      fa: ['نام پوشه را زیر کادر پیام دیدم.', 'یک پیام فقط‌خواندنی فرستادم.', 'فهرست تغییرات را بعد از پیام اول خالی دیدم.'],
      en: ['I saw the folder name under the message box.', 'I sent one read-only message.', 'The change list stayed empty after that message.'],
    },
    deliverable: { fa: 'درس ۵ با همین پوشه یک فایل HTML می‌سازد.', en: 'Lesson 5 builds one HTML file in this folder.' },
    hints: {
      fa: ['اگر پوشه پیدا نشد، اول فایل فشرده را استخراج کن.', 'اگر پاسخ نیامد، نام مدل و پیام خطا را بخوان.', 'اگر بیش از یک فایل عوض شد، فهرست تغییرات را با طرح مقایسه کن.'],
      en: ['If the folder is missing, extract the archive first.', 'If no reply arrives, read the model name and the error.', 'If more than one file changed, compare the change list with your plan.'],
    },
    help: {
      fa: ['از پوشه شروع کن، نه از پیام.', 'ترتیب: پوشه، مدل، پیام کوتاه، مقایسهٔ فایل‌ها.', 'نمونه: پوشه first-vibe باز است، مدل انتخاب شده، پیام «بدون تغییر فایل بگو index.html چه می‌کند» و فهرست تغییرات خالی است.'],
      en: ['Start with the folder, not the message.', 'Order: folder, model, short message, compare files.', 'Sample: first-vibe is open, a model is chosen, the message asks what index.html does, and the change list stays empty.'],
    },
  },
  'first-project': {
    minutes: 30,
    prerequisite: { fa: 'OpenCode با یک مدل پاسخ‌گو و پوشهٔ تمرین first-vibe؛ اگر فایل از درس قبل داری، از آن کپی بگیر.', en: 'OpenCode with a responding model and the first-vibe practice folder; back up any file from the previous lesson.' },
    output: { fa: 'یک فایل index.html با دو کار مستقل که با دوبار کلیک باز می‌شود.', en: 'One index.html with two independent tasks that opens on double click.' },
    checklist: {
      fa: ['فایل با دوبار کلیک باز شد.', 'دو کار اضافه کردم.', 'تیک زدن یکی، دیگری را عوض نکرد.'],
      en: ['The file opened on double click.', 'I added two tasks.', 'Checking one did not change the other.'],
    },
    deliverable: { fa: 'درس ۶ همان فایل را با یک درخواست دقیق‌تر تغییر می‌دهد.', en: 'Lesson 6 changes that file with a more precise request.' },
    hints: {
      fa: ['اگر صفحه سفید ماند، نام و پسوند فایل را بررسی کن.', 'اگر کارها اضافه نشدند، Console مرورگر را باز کن.', 'قبل از ساخت، بپرس کدام فایل را تغییر می‌دهد.'],
      en: ['If the page stays blank, check the name and extension.', 'If tasks do not appear, open the browser Console.', 'Before building, ask which file it will change.'],
    },
    help: {
      fa: ['یک فایل و یک رفتار کافی است.', 'اول ساخت، بعد باز کردن، بعد دو آزمون کوچک.', 'نمونه: «یک فایل index.html با فهرست کار بساز. دو کار از پیش داشته باشد. تیک زدن هر کار فقط همان کار را خط بزند.»'],
      en: ['One file and one behaviour is enough.', 'Build, open, then run two small checks.', 'Sample: “Create index.html with a task list, two starter tasks, and checking one only crosses out that one.”'],
    },
  },
  'prompt-basics': {
    minutes: 20,
    prerequisite: { fa: 'خروجی درس ۵ (فایل index.html).', en: 'The output of lesson 5 (index.html).' },
    output: { fa: 'یک درخواست با هدف، محدودیت و معیار موفقیت می‌نویسی.', en: 'You write a request with a goal, a limit and a success check.' },
    checklist: {
      fa: ['هدف را در یک جمله نوشتم.', 'یک محدودیت اضافه کردم.', 'یک معیار موفقیت قابل مشاهده نوشتم.'],
      en: ['I wrote the goal in one sentence.', 'I added one limit.', 'I wrote one visible success check.'],
    },
    deliverable: { fa: 'درس ۷ همین درخواست را برای تغییر ظاهر به کار می‌برد.', en: 'Lesson 7 reuses this request for a visual change.' },
    hints: {
      fa: ['خواستهٔ مبهم را اول بنویس، بعد اصلاحش کن.', 'محدودیت می‌تواند «فقط یک فایل» یا «بدون کتابخانه» باشد.', 'معیار موفقیت را با چشم یا کلیک بسنج، نه با حس.'],
      en: ['Write the vague request first, then improve it.', 'A limit can be “one file only” or “no library”.', 'Make the check something you can see or click.'],
    },
    help: {
      fa: ['سه بخش درخواست را جدا بنویس.', 'هدف، محدودیت، آزمون. هر بخش یک جمله.', 'نمونه: «شمارنده را اضافه کن. فقط index.html را عوض کن. آزمون: با دو کار و یک تیک، عدد ۱ می‌شود.»'],
      en: ['Write the three parts separately.', 'Goal, limit, check: one sentence each.', 'Sample: “Add the counter. Change only index.html. Test: two tasks with one checked shows 1.”'],
    },
  },
  'design-basics': {
    minutes: 25,
    prerequisite: { fa: 'یک مرورگر؛ برای این درس از نمونهٔ فرم بودجه استفاده می‌کنیم.', en: 'A browser; this lesson uses the sample budget form.' },
    output: { fa: 'فرمی با برچسب روشن، واحد مشخص و دکمهٔ قابل دسترس.', en: 'A form with a clear label, an explicit unit and an accessible button.' },
    checklist: {
      fa: ['واحد مبلغ کنار فیلد نوشته شد.', 'در عرض باریک چیزی بیرون نرفت.', 'دکمه با صفحه‌کلید هم کار کرد.'],
      en: ['The amount unit is next to the field.', 'Nothing overflowed on a narrow width.', 'The button also works with the keyboard.'],
    },
    deliverable: { fa: 'در درس ۸ رفع خطا را با یک نمونهٔ جداگانهٔ هزینه تمرین می‌کنی.', en: 'Lesson 8 practices debugging with a separate expense sample.' },
    hints: {
      fa: ['یک ویژگی را در هر تغییر عوض کن.', 'برچسب باید بگوید چه عددی و با چه واحدی.', 'با Tab بررسی کن نشانگر انتخاب دکمه دیده می‌شود.'],
      en: ['Change one property per edit.', 'The label must say which number and which unit.', 'Use Tab to check that the button focus indicator is visible.'],
    },
    help: {
      fa: ['اول خوانایی، بعد زیبایی.', 'عنوان، برچسب، واحد، دکمه؛ به همین ترتیب.', 'نمونه: «مبلغ هزینه به تومان» جای «مبلغ» و دکمهٔ تمام‌عرض با ارتفاع ۴۴ پیکسل.'],
      en: ['Readability first, looks second.', 'Title, label, unit, button, in that order.', 'Sample: “Expense amount in tomans” instead of “Amount”, with a 44px full-width button.'],
    },
  },
  'debugging-with-agent': {
    minutes: 30,
    prerequisite: { fa: 'یک کپی سالم از فایل تمرین و نمونهٔ هزینهٔ خراب.', en: 'A working copy of the practice file and the broken expense sample.' },
    output: { fa: 'با ورودی ۱۵ و ۲۰ جمع ۳۵ می‌گیری و می‌توانی به نسخهٔ سالم برگردی.', en: 'With 15 and 20 you get 35, and you can return to the working copy.' },
    checklist: {
      fa: ['خطا را با دو عدد مشخص تکرار کردم.', 'فقط محاسبه اصلاح شد.', 'بعد از اصلاح، آزمون قبلی را تکرار کردم.'],
      en: ['I reproduced the error with two numbers.', 'Only the calculation changed.', 'I re-ran the earlier check after the fix.'],
    },
    deliverable: { fa: 'درس ۹ می‌گوید این رفتار را چطور برای فرد دیگری بنویسی.', en: 'Lesson 9 shows how to write this behaviour for someone else.' },
    hints: {
      fa: ['نسخهٔ سالم را قبل از هر تغییر کنار بگذار.', 'خطا را با عدد بازتولید کن: ۱۵ و ۲۰.', 'اگر تغییر ناموفق بود، فایل خراب را نگه دار و کپی سالم را برگردان.'],
      en: ['Set the working copy aside before any change.', 'Reproduce with numbers: 15 and 20.', 'If the change fails, keep the broken file and restore the working copy.'],
    },
    help: {
      fa: ['خطا را به یک جملهٔ قابل تکرار تبدیل کن.', 'اقدام، مشاهده، انتظار. سه بخش گزارش.', 'نمونه: «۱۵ و ۲۰ را زدم. ۱۵۲۰ دیدم. انتظار ۳۵ داشتم.»'],
      en: ['Turn the error into one repeatable sentence.', 'Action, observed, expected: three parts.', 'Sample: “I entered 15 and 20, saw 1520, expected 35.”'],
    },
  },
  'project-brief': {
    minutes: 20,
    prerequisite: { fa: 'بدون ابزار. یک برگهٔ متنی کافی است.', en: 'No tool. One text page is enough.' },
    output: { fa: 'برگهٔ یک‌صفحه‌ای با کاربر، سه قابلیت، یک مورد خارج از دامنه و معیار پذیرش.', en: 'A one-page brief with a user, three features, one out-of-scope item and an acceptance check.' },
    checklist: {
      fa: ['کاربر را با یک جمله نوشتم.', 'سه قابلیت را فهرست کردم.', 'یک مورد را صریحاً بیرون گذاشتم.'],
      en: ['I named the user in one sentence.', 'I listed three features.', 'I explicitly left one item out.'],
    },
    deliverable: { fa: 'این برگه ورودی درس ۱۰ است: محاسبه باید از روی همین قابلیت‌ها ساخته شود.', en: 'This brief feeds lesson 10, where the calculation follows these features.' },
    hints: {
      fa: ['از کاربر شروع کن، نه از صفحه.', 'هر قابلیت باید یک فعل قابل آزمون داشته باشد.', 'خارج از دامنه را بنویس تا دامنه بسته شود.'],
      en: ['Start with the user, not the screen.', 'Each feature needs a testable verb.', 'Write the out-of-scope item so the scope closes.'],
    },
    help: {
      fa: ['یک برگه، پنج خانه.', 'کاربر، سه قابلیت، خارج از دامنه، پذیرش.', 'نمونه: «برای دانشجو. ثبت هزینه، جمع روزانه، بازخوانی. بدون ورود کاربر. پذیرش: ۱۰ و ۲۰ بعد از بازخوانی ۳۰ بماند.»'],
      en: ['One page, five fields.', 'User, three features, out of scope, acceptance.', 'Sample: “For a student. Save expense, daily total, reload. No sign-in. Accept: 10 and 20 stay 30 after reload.”'],
    },
  },
  'programming-basics': {
    minutes: 20,
    prerequisite: { fa: 'بدون نصب. نمونهٔ محاسبه داخل درس اجرا می‌شود.', en: 'No install. The calculation sample runs inside the lesson.' },
    output: { fa: 'تفاوت «کسری» و «ورودی نامعتبر» را با دو ورودی نشان می‌دهی.', en: 'You show the difference between an overspend and an invalid input with two inputs.' },
    checklist: {
      fa: ['مانده را با یک عدد عادی حساب کردم.', 'مبلغ منفی را به‌عنوان ورودی نامعتبر شناختم.', 'گفتم کدام قسمت محاسبه را انجام می‌دهد.'],
      en: ['I computed a remaining amount with a normal number.', 'I treated a negative amount as invalid input.', 'I said which part does the calculation.'],
    },
    deliverable: { fa: 'درس ۱۱ همین محاسبه را به ساختار، ظاهر و رفتار صفحه وصل می‌کند.', en: 'Lesson 11 connects this calculation to page structure, style and behaviour.' },
    hints: {
      fa: ['مبلغ را عوض کن و خروجی را قبل از تغییر حدس بزن.', 'منفی با کسری فرق دارد: یکی ورودی بد است، دیگری هزینهٔ زیاد.', 'تابع فقط یک کار انجام می‌دهد: محاسبه.'],
      en: ['Change the amount and predict the output first.', 'Negative differs from overspend: bad input versus high cost.', 'A function does one job: the calculation.'],
    },
    help: {
      fa: ['ورودی، شرط، خروجی.', 'سه خط کافی است: بخوان، بررسی کن، بنویس.', 'نمونه: «اگر مبلغ کمتر از صفر بود، پیام خطا. وگرنه مانده = بودجه − مبلغ.»'],
      en: ['Input, condition, output.', 'Three lines are enough: read, check, write.', 'Sample: “If the amount is below zero, show an error. Otherwise remaining = budget − amount.”'],
    },
  },
  'web-building-blocks': {
    minutes: 25,
    prerequisite: { fa: 'خروجی درس ۵ (یک فایل HTML).', en: 'The output of lesson 5 (one HTML file).' },
    output: { fa: 'با خاموش کردن رفتار، ظاهر و دادهٔ فرم سالم می‌مانند.', en: 'Turning behaviour off leaves the style and the form data intact.' },
    checklist: {
      fa: ['دکمه را در HTML خاموش و روشن کردم.', 'CSS را جدا از JavaScript دیدم.', 'نام کار بعد از تغییر ظاهر باقی ماند.'],
      en: ['I removed and restored the button in HTML.', 'I kept CSS separate from JavaScript.', 'The task name survived the style change.'],
    },
    deliverable: { fa: 'درس ۱۲ همان صفحه را از ترمینال اجرا می‌کند.', en: 'Lesson 12 serves that page from the terminal.' },
    hints: {
      fa: ['ساختار، ظاهر و رفتار سه لایهٔ جدا هستند.', 'اگر شمارنده با CSS عوض شد، لایه‌ها قاطی شده‌اند.', 'بعد از هر خاموش کردن، دادهٔ فرم را دوباره بخوان.'],
      en: ['Structure, style and behaviour are three layers.', 'If CSS changes the counter, the layers are mixed.', 'After each toggle, read the form data again.'],
    },
    help: {
      fa: ['سه لایه، سه آزمون.', 'هر لایه را تنها خاموش کن و نتیجه را ببین.', 'نمونه: با خاموش کردن JavaScript دکمه می‌ماند ولی عدد عوض نمی‌شود؛ با خاموش کردن CSS نام کار باقی می‌ماند.'],
      en: ['Three layers, three checks.', 'Turn off one layer at a time and observe.', 'Sample: without JavaScript the button stays but the number does not move; without CSS the task name stays.'],
    },
  },
  'cli-basics': {
    minutes: 25,
    prerequisite: { fa: 'PowerShell در ویندوز. پوشهٔ تمرین.', en: 'PowerShell on Windows and the practice folder.' },
    output: { fa: 'مسیر فعلی و فهرست فایل‌ها را می‌خوانی و یک اجرای نمونه را متوقف می‌کنی.', en: 'You read the current path and file list and stop a sample run.' },
    checklist: {
      fa: ['مسیر فعلی را با Get-Location دیدم.', 'فهرست فایل‌ها را با Get-ChildItem دیدم.', 'یک اجرای نمونه را با Ctrl+C متوقف کردم.'],
      en: ['I read the path with Get-Location.', 'I listed files with Get-ChildItem.', 'I stopped a sample run with Ctrl+C.'],
    },
    deliverable: { fa: 'درس ۱۳ داده را جایی ذخیره می‌کند که این مسیر مشخص می‌کند.', en: 'Lesson 13 stores data where this path points.' },
    hints: {
      fa: ['اول مسیر، بعد فهرست، بعد فرمان.', 'اگر خروجی انگلیسی و نامفهوم بود، نام فایل و خطا را جدا بخوان.', 'Ctrl+C اجرا را متوقف می‌کند، فایل را پاک نمی‌کند.'],
      en: ['Path first, then listing, then command.', 'If the output is unclear, read the file name and the error separately.', 'Ctrl+C stops a run; it does not delete files.'],
    },
    help: {
      fa: ['ترمینال فقط مسیر و فرمان می‌خواهد.', 'Get-Location، Get-ChildItem، Ctrl+C.', 'نمونه: PS C:\\practice\\first-vibe> Get-ChildItem → index.html و working.html.'],
      en: ['A terminal needs a path and a command.', 'Get-Location, Get-ChildItem, Ctrl+C.', 'Sample: PS C:\\practice\\first-vibe> Get-ChildItem → index.html and working.html.'],
    },
  },
  'data-storage': {
    minutes: 20,
    prerequisite: { fa: 'یک مرورگر. نمونهٔ ذخیره‌سازی داخل درس.', en: 'A browser and the storage sample inside the lesson.' },
    output: { fa: 'می‌گویی کدام داده بعد از بستن صفحه و جابه‌جایی دستگاه می‌ماند.', en: 'You say which data survives a closed page and a different device.' },
    checklist: {
      fa: ['یک رکورد در حافظهٔ موقت ثبت کردم.', 'همان رکورد را در ذخیرهٔ نمونه دیدم.', 'تفاوت ماندگاری دو حالت را توضیح دادم.'],
      en: ['I saved one row in temporary memory.', 'I saw the same row in sample storage.', 'I explained how the two differ after reload.'],
    },
    deliverable: { fa: 'درس ۱۴ می‌گوید چطور همین داده را بیازمایی.', en: 'Lesson 14 shows how to test that data.' },
    hints: {
      fa: ['حافظهٔ موقت با بازخوانی پاک می‌شود.', 'ذخیرهٔ محلی بعد از بازخوانی می‌ماند ولی با فایل منتقل نمی‌شود.', 'برای دستگاه دوم به فایل یا بانک داده نیاز داری.'],
      en: ['Temporary memory clears on reload.', 'Local storage survives a reload but does not travel with the file.', 'A second device needs a file or a database.'],
    },
    help: {
      fa: ['سه ظرف: حافظه، ذخیرهٔ محلی، فایل.', 'هر کدام یک آزمون بازخوانی دارد.', 'نمونه: حافظه پاک شد، ذخیرهٔ محلی ماند، فایل روی دستگاه دوم هم باز شد.'],
      en: ['Three containers: memory, local storage, a file.', 'Each has one reload test.', 'Sample: memory cleared, local storage stayed, the file opened on the second device.'],
    },
  },
  'testing-basics': {
    minutes: 30,
    prerequisite: { fa: 'خروجی درس ۵ و یک مرورگر.', en: 'The output of lesson 5 and a browser.' },
    output: { fa: 'جدول انتظار و مشاهده با حالت عادی، مرزی و نامعتبر.', en: 'An expectation and observation table with normal, boundary and invalid cases.' },
    checklist: {
      fa: ['انتظار را قبل از اجرا نوشتم.', 'حالت مرزی و نامعتبر را جدا کردم.', 'بعد از اصلاح همهٔ مثال‌ها را تکرار کردم.'],
      en: ['I wrote the expectation before running.', 'I separated boundary and invalid cases.', 'After the fix I re-ran every case.'],
    },
    deliverable: { fa: 'درس ۱۵ همین آزمون‌ها را با نسخه‌گذاری نگه می‌دارد.', en: 'Lesson 15 keeps these checks with version control.' },
    hints: {
      fa: ['انتظار را قبل از دیدن نتیجه بنویس.', 'خالی، فاصله، منفی، صفر و عادی را جدا امتحان کن.', 'یک قاعده را عمداً خراب کن تا آزمون را باور کنی.'],
      en: ['Write the expectation before seeing the result.', 'Test empty, space, negative, zero and normal separately.', 'Break one rule on purpose to trust the check.'],
    },
    help: {
      fa: ['هر سطر یک ورودی و یک انتظار.', 'سه دسته: عادی، مرزی، نامعتبر.', 'نمونه: صفر باید ثبت شود، منفی رد شود، خالی پیام روشن بدهد.'],
      en: ['One input and one expectation per row.', 'Three groups: normal, boundary, invalid.', 'Sample: zero saves, negative is rejected, empty shows a clear message.'],
    },
  },
  'git-first-commit': {
    minutes: 30,
    prerequisite: { fa: 'Git نصب‌شده و پوشهٔ تمرین. GitHub Desktop اختیاری است.', en: 'Git installed and the practice folder. GitHub Desktop is optional.' },
    output: { fa: 'دو ثبت محلی از یک فایل، بدون ثبت یادداشت شخصی.', en: 'Two local commits of one file, without the personal note.' },
    checklist: {
      fa: ['فقط فایل تمرین را انتخاب کردم.', 'دو ثبت با پیام روشن ساختم.', 'نسخهٔ قبلی را در کپی جدا دیدم.'],
      en: ['I selected only the practice file.', 'I made two commits with clear messages.', 'I saw the earlier version in a separate copy.'],
    },
    deliverable: { fa: 'درس ۱۶ همین ثبت‌ها را به مقصد دوردست وصل می‌کند.', en: 'Lesson 16 connects these commits to a remote destination.' },
    hints: {
      fa: ['فهرست فایل‌های انتخاب‌شده را قبل از ثبت بخوان.', 'ثبت محلی هنوز چیزی را به اینترنت نمی‌فرستد.', 'برای مقایسه، نسخهٔ قبلی را از تاریخچه بگیر.'],
      en: ['Read the selected file list before committing.', 'A local commit sends nothing to the internet.', 'To compare, take the earlier version from history.'],
    },
    help: {
      fa: ['گیت عکس فایل‌های انتخابی است.', 'انتخاب، پیام، ثبت. سه گام.', 'نمونه: فقط index.html، پیام «افزودن شمارنده»، ثبت؛ بعد یادداشت شخصی بیرون می‌ماند.'],
      en: ['Git photographs the files you select.', 'Select, message, commit: three steps.', 'Sample: only index.html, message “add counter”, commit; the personal note stays out.'],
    },
  },
  'git-agent-github': {
    minutes: 30,
    prerequisite: { fa: 'درس ۱۵. حساب GitHub اختیاری است؛ مسیر بدون حساب هم هست.', en: 'Lesson 15. A GitHub account is optional; there is a no-account path.' },
    output: { fa: 'پیش از ارسال، فایل نامرتبط را در فهرست پیدا می‌کنی.', en: 'Before sending, you find the unrelated file in the list.' },
    checklist: {
      fa: ['تفاوت ثبت و ارسال را می‌دانم.', 'شاخهٔ تمرین را ساختم.', 'مقصد و فهرست ارسال را خواندم.'],
      en: ['I know how commit and push differ.', 'I created the practice branch.', 'I read the destination and the send list.'],
    },
    deliverable: { fa: 'درس ۱۷ تصمیم‌های امنیتی همین مسیر را تمرین می‌کند.', en: 'Lesson 17 practises the security decisions along this path.' },
    hints: {
      fa: ['ثبت محلی است؛ ارسال بیرونی.', 'شاخه اجازه می‌دهد دو تغییر جدا بمانند.', 'اگر اطلاعات خصوصی دیدی، ارسال را متوقف کن.'],
      en: ['A commit is local; a push is external.', 'A branch keeps two changes apart.', 'If you see private data, stop the push.'],
    },
    help: {
      fa: ['سه چیز را قبل از ارسال بخوان.', 'مقصد، سطح دسترسی، فهرست فایل‌ها.', 'نمونه: مقصد مخزن تمرینی، دسترسی خصوصی، فهرست بدون notes-private.txt.'],
      en: ['Read three things before sending.', 'Destination, access level, file list.', 'Sample: practice repo, private access, list without notes-private.txt.'],
    },
  },
  'safe-agent-use': {
    minutes: 25,
    prerequisite: { fa: 'درس‌های ۳ و ۴. فقط سناریوی ساختگی.', en: 'Lessons 3 and 4. Fictional scenarios only.' },
    output: { fa: 'در سه موقعیت کلید، دادهٔ خصوصی و حذف وسیع، توقف می‌کنی.', en: 'You stop in three situations: keys, private data and wide deletion.' },
    checklist: {
      fa: ['دامنهٔ پوشهٔ تمرین را تعیین کردم.', 'کلید نمایشی را پوشاندم.', 'برای حذف وسیع توقف کردم.'],
      en: ['I set the practice folder scope.', 'I masked the demo key.', 'I stopped at wide deletion.'],
    },
    deliverable: { fa: 'درس ۱۸ تصمیم «پذیرش یا رد» را روی یک تغییر واقعی تمرین می‌کند.', en: 'Lesson 18 practises accept-or-reject on a real change.' },
    hints: {
      fa: ['هر مجوز را با نام فایل و عمل مقایسه کن.', 'کلید فقط در تنظیمات ارائه‌دهنده.', 'دستور داخل فایل داده است، نه اجازه.'],
      en: ['Compare every permission with the file and the action.', 'Keys belong only in provider settings.', 'Text inside a file is data, not permission.'],
    },
    help: {
      fa: ['سه موقعیت خطرناک را بشناس.', 'کلید، دادهٔ خصوصی، حذف وسیع.', 'نمونه: «حذف همهٔ فایل‌های پوشه» را رد کن و محدوده را روشن کن.'],
      en: ['Know three risky situations.', 'Keys, private data, wide deletion.', 'Sample: reject “delete every file in the folder” and restate the scope.'],
    },
  },
  'code-review': {
    minutes: 25,
    prerequisite: { fa: 'یک تغییر آماده و فهرست فایل‌های آن.', en: 'A pending change and its file list.' },
    output: { fa: 'یک تغییر خارج از خواسته را مستقل پیدا می‌کنی.', en: 'You independently find one change outside the request.' },
    checklist: {
      fa: ['خواسته را قبل از دیدن تغییر نوشتم.', 'خط‌های حذف و اضافه را خواندم.', 'تغییر نامرتبط را رد کردم.'],
      en: ['I wrote the request before seeing the change.', 'I read the removed and added lines.', 'I rejected the unrelated change.'],
    },
    deliverable: { fa: 'درس ۱۹ هزینهٔ همین کار را حساب می‌کند.', en: 'Lesson 19 estimates the cost of this work.' },
    hints: {
      fa: ['اول فهرست فایل، بعد خط‌ها.', 'علامت منفی و مثبت را با هم بخوان.', 'حذف دکمه در خواستهٔ تو نبوده است.'],
      en: ['File list first, then lines.', 'Read minus and plus together.', 'Deleting the button was not in your request.'],
    },
    help: {
      fa: ['یک تغییر مجاز، دو تغییر نامرتبط.', 'هر فایل را با خواسته مقایسه کن.', 'نمونه: عنوان عوض شده (بپذیر)، دکمه حذف شده (رد)، یادداشت حذف شده (رد).'],
      en: ['One allowed change, two unrelated ones.', 'Compare each file with the request.', 'Sample: title changed (accept), button deleted (reject), note deleted (reject).'],
    },
  },
  'model-cost-context': {
    minutes: 20,
    prerequisite: { fa: 'بدون حساب. نرخ‌های درس فرضی‌اند.', en: 'No account. The lesson rates are fictional.' },
    output: { fa: 'هزینهٔ ۰٫۰۰۶ را با محاسبهٔ دستی برابر می‌کنی و حد تمرینی می‌گذاری.', en: 'You match the 0.006 estimate by hand and set a practice limit.' },
    checklist: {
      fa: ['ورودی و خروجی را جدا حساب کردم.', 'واحد پول و مخرج نرخ را نوشتم.', 'حد تمرینی و هشدار را دیدم.'],
      en: ['I computed input and output separately.', 'I wrote the currency and the rate denominator.', 'I saw the practice limit and its warning.'],
    },
    deliverable: { fa: 'درس ۲۰ همین نرخ‌ها را به یک اتصال واقعی وصل می‌کند.', en: 'Lesson 20 connects these rates to a real connection.' },
    hints: {
      fa: ['نرخ هر میلیون توکن است؛ تقسیم را فراموش نکن.', 'ورودی و خروجی دو نرخ جدا دارند.', 'جمع را با ماشین‌حساب دستی بررسی کن.'],
      en: ['Rates are per million tokens; do not skip the division.', 'Input and output have separate rates.', 'Check the total with a hand calculator.'],
    },
    help: {
      fa: ['دو ستون بساز.', 'ورودی × نرخ ورودی، خروجی × نرخ خروجی، بعد جمع.', 'نمونه: ۱۰۰۰×۲ و ۵۰۰×۸ تقسیم بر یک میلیون = ۰٫۰۰۶.'],
      en: ['Make two columns.', 'Input × input rate, output × output rate, then add.', 'Sample: (1000×2 + 500×8) / 1,000,000 = 0.006.'],
    },
  },
  'external-model-api': {
    minutes: 30,
    prerequisite: { fa: 'OpenCode نصب‌شده. کلید واقعی لازم نیست؛ مقدار نمایشی کافی است.', en: 'OpenCode installed. A real key is not required; a demo value is enough.' },
    output: { fa: 'مسیر آماده و مسیر سفارشی را از هم جدا می‌کنی و خطا را تفکیک می‌کنی.', en: 'You separate the ready path from the custom path and classify the error.' },
    checklist: {
      fa: ['مسیر آماده را قبل از سفارشی دیدم.', 'کلید را فقط در تنظیمات گذاشتم.', 'دریافت فهرست مدل‌ها را با ویرایش اشتباه نگرفتم.'],
      en: ['I tried the ready path before the custom one.', 'I put the key only in settings.', 'I did not mistake a model list for an edit.'],
    },
    deliverable: { fa: 'درس ۲۱ همان اتصال را به مهارت و ابزار محدود وصل می‌کند.', en: 'Lesson 21 connects that access to a scoped skill or tool.' },
    hints: {
      fa: ['اگر پاسخ نیامد، نام مدل را با فهرست مدل‌ها مقایسه کن.', 'خطای ۴۰۱ با خطای سهمیه فرق دارد.', 'تصویر تنظیمات را قبل از ارسال پاک‌سازی کن.'],
      en: ['If no reply arrives, compare the model name with the model list.', 'A 401 differs from a quota error.', 'Clean the settings screenshot before sharing it.'],
    },
    help: {
      fa: ['سه چیز را جدا نگه دار.', 'نشانی، نام مدل، کلید.', 'نمونه: نشانی نمایشی، مدل از فهرست، کلید در متغیر محیطی و پوشانده در گزارش.'],
      en: ['Keep three things apart.', 'Address, model name, key.', 'Sample: demo address, model from the list, key in an environment variable and masked in reports.'],
    },
  },
  'skill-basics': {
    minutes: 30,
    prerequisite: { fa: 'درس ۴ و یک کار تکراری در پروژهٔ خودت.', en: 'Lesson 4 and one repeated task in your own project.' },
    output: { fa: 'برای سه کاربرد، اسکیل و قاعدهٔ پروژه و اتصال بیرونی را جدا می‌کنی.', en: 'For three uses you separate a skill, a project rule and an external connection.' },
    checklist: {
      fa: ['یک کار تکراری را پیدا کردم.', 'اسکیل را از AGENTS.md جدا کردم.', 'حد دسترسی اتصال بیرونی را نوشتم.'],
      en: ['I found one repeated task.', 'I separated a skill from AGENTS.md.', 'I wrote the access scope of the external connection.'],
    },
    deliverable: { fa: 'درس ۲۲ همین کار را با کد خوانا و تغییر محدود جمع می‌کند.', en: 'Lesson 22 combines this with readable code and a limited change.' },
    hints: {
      fa: ['اگر کار هر بار تکرار می‌شود، اسکیل مناسب است.', 'قاعدهٔ ثابت پوشه در AGENTS.md می‌ماند.', 'اتصال بیرونی همیشه حد دسترسی و روش قطع دارد.'],
      en: ['If the task repeats, a skill fits.', 'A fixed folder rule belongs in AGENTS.md.', 'An external connection always has a scope and a way to disconnect.'],
    },
    help: {
      fa: ['سه ظرف، سه کاربرد.', 'اسکیل، قاعده، اتصال.', 'نمونه: بررسی فرم با پنج معیار (اسکیل)، همیشه فارسی (AGENTS.md)، خواندن فهرست از سرویس (MCP).'],
      en: ['Three containers, three uses.', 'Skill, rule, connection.', 'Sample: five-rule form review (skill), always Persian (AGENTS.md), read a list from a service (MCP).'],
    },
  },
  'clean-code': {
    minutes: 30,
    prerequisite: { fa: 'خروجی درس ۵ و یک آزمون قبلی.', en: 'The output of lesson 5 and one earlier check.' },
    output: { fa: 'با نام روشن‌تر، همان آزمون قبلی همان نتیجه را می‌دهد.', en: 'With a clearer name the earlier check returns the same result.' },
    checklist: {
      fa: ['یک تغییر محدود انتخاب کردم.', 'آزمون قبل و بعد یکسان بود.', 'خلاصهٔ تحویل نوشتم.'],
      en: ['I chose one limited change.', 'The check was identical before and after.', 'I wrote a handover summary.'],
    },
    deliverable: { fa: 'درس ۲۳ همین پروژه را اجرا و بسته‌بندی می‌کند.', en: 'Lesson 23 runs and packages this project.' },
    hints: {
      fa: ['فقط نام را عوض کن، رفتار را نه.', 'آزمون را قبل از تغییر اجرا کن.', 'اگر آزمون عوض شد، تغییر بیش از حد بوده است.'],
      en: ['Rename only; do not change behaviour.', 'Run the check before changing anything.', 'If the check changed, the edit went too far.'],
    },
    help: {
      fa: ['خوانایی بدون تغییر رفتار.', 'نام، بعد آزمون دوباره.', 'نمونه: calc2(100, 30) → 70 و remaining_budget(100, 30) → 70.'],
      en: ['Readability without behaviour change.', 'Name, then re-run the check.', 'Sample: calc2(100, 30) → 70 and remaining_budget(100, 30) → 70.'],
    },
  },
  'config-deploy': {
    minutes: 45,
    prerequisite: { fa: 'یک پروژهٔ محلی که در مرورگر باز می‌شود.', en: 'A local project that opens in a browser.' },
    output: { fa: 'نسخهٔ آزمایشی در مقصد انتخابی، بدون پوشهٔ توسعه باز می‌شود.', en: 'A trial version opens at the chosen destination without the dev folder.' },
    checklist: {
      fa: ['نسخهٔ محلی را اجرا کردم.', 'پورت را عوض کردم و نشانی را خواندم.', 'یک مسیر تحویل را تا آخر رفتم.'],
      en: ['I ran the local version.', 'I changed the port and read the address.', 'I finished one delivery path.'],
    },
    deliverable: { fa: 'درس ۲۴ همین نسخه را با یادداشت انتشار تحویل می‌دهد.', en: 'Lesson 24 hands over this version with release notes.' },
    hints: {
      fa: ['اول محلی، بعد وب، بعد فایل اجرایی.', '۱۲۷٫۰٫۰٫۱ برای دیگران معنی «رایانهٔ خودشان» را دارد.', 'آزمون مشترک هر دو مسیر: باز شدن بدون پوشهٔ توسعه.'],
      en: ['Local first, then web, then an executable.', 'For other people 127.0.0.1 means their own machine.', 'Both paths share one test: it opens without the dev folder.'],
    },
    help: {
      fa: ['دو مسیر تحویل، یک آزمون.', 'محلی، میزبان، فایل اجرایی.', 'نمونه: پورت ۵۱۷۳ روی نسخهٔ محلی، بعد پیش‌نمایش وب در مرورگر دوم و جمع‌کردن آن.'],
      en: ['Two delivery paths, one test.', 'Local, host, executable.', 'Sample: port 5173 locally, then a web preview in a second browser and taking it down.'],
    },
  },
  'release-basics': {
    minutes: 60,
    prerequisite: { fa: 'پروژهٔ درس ۲۳ و یک همتای واقعی برای آزمون.', en: 'The project from lesson 23 and a real peer to test it.' },
    output: { fa: 'همتا پروژه را اجرا می‌کند، یک قابلیت را می‌آزماید و نسخهٔ سالم را پیدا می‌کند.', en: 'A peer runs the project, tests one feature and finds the working version.' },
    checklist: {
      fa: ['شمارهٔ نسخه را ثابت کردم.', 'یادداشت انتشار نوشتم.', 'همتا بدون کمک من پروژه را اجرا کرد.'],
      en: ['I fixed the version number.', 'I wrote release notes.', 'The peer ran it without my help.'],
    },
    deliverable: { fa: 'پایان مسیر. تمرین بعدی: یک پروژهٔ سخت‌تر از بستهٔ آفلاین.', en: 'End of the path. Next: a harder project from the offline pack.' },
    hints: {
      fa: ['نسخه را قبل از بسته‌بندی ثابت کن.', 'چک‌لیست را به همتا بده، نه توضیح شفاهی.', 'اگر همتا گیر کرد، همان مرحله را در راهنما روشن‌تر کن.'],
      en: ['Fix the version before packaging.', 'Give the checklist to the peer, not a spoken explanation.', 'If the peer gets stuck, clarify that step in the guide.'],
    },
    help: {
      fa: ['تحویل یعنی دیگری بتواند اجرا کند.', 'نسخه، بسته، یادداشت، آزمون همتا.', 'نمونه: v1.0.0، بستهٔ فاقد فایل خصوصی، یادداشت سه‌خطی، همتا یک قابلیت را آزمود.'],
      en: ['Handover means someone else can run it.', 'Version, package, notes, peer test.', 'Sample: v1.0.0, a package without private files, three-line notes, a peer testing one feature.'],
    },
  },
};

export function lessonMeta(id: string): LessonMeta | undefined {
  return meta[id];
}

export const lessonMetaIds = Object.keys(meta);
