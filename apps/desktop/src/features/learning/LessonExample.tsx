import { useState } from 'react';
import { usePersistentState } from '@/lib/lesson-state';
import {
  ArrowLeft,
  FolderOpen,
  FileText,
  Monitor,
  Pencil,
  CheckCircle2,
  Terminal,
  GitCommitHorizontal,
  Cloud,
  KeyRound,
  Eye,
  BookOpen,
  Search,
  FlaskConical,
  LayoutPanelTop,
  Package,
  type LucideIcon,
} from 'lucide-react';

type Example = [
  string,
  LucideIcon,
  string,
  LucideIcon,
  string,
  LucideIcon,
  string,
  string,
  string,
  string,
  number,
  string,
];

const examples: Record<string, Example> = {
  "vibe-intro": ["یک کار کوچک را تعریف کن و نتیجه‌اش را خودت امتحان کن.", FolderOpen, "ایده", Eye, "درخواست", CheckCircle2, "آزمون", "چه چیزی موفقیت را نشان می‌دهد؟", "دستیار گفت تمام شد", "تیک زدن یک کار فقط همان کار را عوض کرد", 1, "رفتار را در برنامه امتحان کن."],
  "agent-model-basics": ["پوشهٔ پروژه جدا از حساب مدل است.", FolderOpen, "پوشه", Eye, "OpenCode", CheckCircle2, "مدل", "خطای سهمیه را کجا بررسی می‌کنی؟", "حساب ارائه‌دهنده", "نام فایل پروژه", 0, "سهمیه مربوط به سرویس مدل است."],
  "files-and-projects": ["پسوند آخر نام کامل فایل را ببین.", FolderOpen, "Explorer", Eye, "نام فایل", CheckCircle2, "مرورگر", "کدام فایل صفحهٔ وب است؟", "index.html.txt", "index.html", 1, "پسوند آخر فایل اول txt است."],
  "prompt-basics": ["پیش از ویرایش، هدف را روشن کن.", FolderOpen, "هدف", Eye, "محدودیت", CheckCircle2, "آزمون", "کدام درخواست نتیجهٔ مشخص دارد؟", "ظاهر عالی باشد", "دکمهٔ ثبت در نمایش موبایل دیده شود", 1, "در مرورگر باریک می‌توانی دیده‌شدن دکمه را بسنجی."],
  "project-brief": ["برگه را به فرد دیگری بده تا مستقل نتیجه را بررسی کند.", FolderOpen, "کاربر", Eye, "قابلیت", CheckCircle2, "پذیرش", "کدام مورد معیار قبولی است؟", "دو کار مستقل اضافه شوند", "برنامه جذاب باشد", 0, "تعداد کارها و استقلال آن‌ها قابل بررسی است."],
  "web-building-blocks": ["در نمونهٔ پایین، ظاهر و رفتار را جدا روشن کن.", FolderOpen, "ساختار", Eye, "ظاهر", CheckCircle2, "رفتار", "برای فعال شدن شمارنده چه چیزی لازم است؟", "رفتار JavaScript", "رنگ CSS", 0, "CSS ظاهر را تغییر می‌دهد. دکمه با JavaScript شمارنده را زیاد می‌کند."],
  "data-storage": ["با بازخوانی صفحه، ماندگاری داده را بررسی کن.", FolderOpen, "ورود داده", Eye, "ثبت", CheckCircle2, "بازخوانی", "با کپی فایل HTML، دادهٔ مرورگر هم منتقل می‌شود؟", "بله", "خیر", 1, "دادهٔ مرورگر در فایل HTML ذخیره نشده است."],
  "safe-agent-use": ["پیش از تأیید مجوز، محدودهٔ فایل‌ها را بخوان.", FolderOpen, "درخواست", Eye, "مسیر", CheckCircle2, "تصمیم", "برای تمیز کردن فهرست، دستیار حذف اسناد شخصی را می‌خواهد. چه می‌کنی؟", "مجوز می‌دهم", "رد می‌کنم و محدوده را روشن می‌کنم", 1, "این درخواست بیرون از پوشهٔ تمرین و هدف کار است."],
  "model-cost-context": ["ورودی و خروجی را با نرخ همان نوع حساب کن.", FolderOpen, "ورودی", Eye, "خروجی", CheckCircle2, "جمع", "با نرخ فرضی ۲ و ۸ در میلیون، ۱۰۰۰ ورودی و ۵۰۰ خروجی چقدر است؟", "۰٫۰۰۶", "۰٫۰۱۲", 0, "هزینهٔ ورودی ۰٫۰۰۲ و هزینهٔ خروجی ۰٫۰۰۴ است."],
  'programming-basics': [
    'برنامه را مثل یک ماشین حساب کوچک تصور کن. دو عدد به آن می‌دهی و یک جواب می‌گیری. برای شروع لازم نیست پایتون نصب کنی.',
    FileText,
    'بودجه و هزینه',
    Pencil,
    'کم کردن هزینه',
    Monitor,
    'مانده',
    'اگر بیشتر از بودجه خرج کنی، چه می‌بینی؟',
    'ماندهٔ منفی',
    'خطای ورودی',
    0,
    'هزینهٔ بیشتر از بودجه مجاز است. اگر خود مبلغ هزینه منفی باشد، ورودی اشتباه است.',
  ],
  'first-project': [
    'قرار است با یک پیام فارسی، صفحه‌ای بسازی که با دوبار کلیک باز شود. درخواست را در OpenCode بنویس و نتیجه را در مرورگر ببین.',
    Pencil,
    'درخواست تو',
    FileText,
    'index.html',
    Monitor,
    'فهرست کارها',
    'دستیار می‌گوید کار تمام است. چطور مطمئن می‌شوی؟',
    'پیام آخر را دوباره می‌خوانم',
    'دو کار اضافه می‌کنم و یکی را تیک می‌زنم',
    1,
    'با این کار هم افزودن و هم تغییر وضعیت را آزمایش می‌کنی.',
  ],
  'cli-basics': [
    'ترمینال پنجره‌ای برای دستور دادن به رایانه است. اول یاد بگیر بفهمی در کدام پوشه هستی. اینجا می‌توانی بدون اجرای دستور روی رایانه تمرین کنی.',
    FolderOpen,
    'پوشهٔ فعلی',
    Terminal,
    'دستور',
    Monitor,
    'پاسخ رایانه',
    'کدام دستور نشانی پوشهٔ فعلی را نشان می‌دهد؟',
    'Get-Location',
    'Get-ChildItem',
    0,
    'Get-Location مسیر را نشان می‌دهد. Get-ChildItem محتویات پوشه را فهرست می‌کند.',
  ],
  'design-basics': [
    'هنرجو باید بدون پرسیدن از تو بفهمد چه عددی وارد کند. دو نسخهٔ فرم را مقایسه کن.',
    Pencil,
    'عنوان ورودی',
    LayoutPanelTop,
    'فرم هزینه',
    Eye,
    'بررسی کاربر',
    'کدام عنوان ابهام کمتری دارد؟',
    'مبلغ',
    'مبلغ هزینه به تومان',
    1,
    'وقتی واحد کنار فیلد باشد، کاربر مجبور نیست حدس بزند عدد به ریال است یا تومان.',
  ],
  'testing-basics': [
    'برای آزمون، اول نتیجهٔ درست را پیش‌بینی کن. بعد آن را با چیزی که برنامه نشان می‌دهد مقایسه کن.',
    FileText,
    'بودجه ۱۰۰',
    FlaskConical,
    'هزینه ۱۰۰',
    Monitor,
    'مانده؟',
    'اگر برنامه ماندهٔ صفر را خطا بداند چه می‌کنی؟',
    'همین دو عدد را در گزارش خطا می‌نویسم',
    'فقط می‌نویسم برنامه خراب است',
    0,
    'صفر جواب معتبر است. دو ورودی مشخص کمک می‌کنند همان خطا دوباره دیده شود.',
  ],
  'clean-code': [
    'خواناتر کردن کد شبیه تغییر نام فایل‌های نامفهوم است. باید بتوانی پس از تغییر همان کار را با همان نتیجه انجام بدهی.',
    FileText,
    'نام مبهم',
    Pencil,
    'نام روشن',
    FlaskConical,
    'آزمون دوباره',
    'برای محاسبهٔ مانده کدام نام روشن‌تر است؟',
    'calc2',
    'remaining_budget',
    1,
    'نام دوم هدف محاسبه را می‌گوید. با ورودی ۱۰۰ و ۳۰، قبل و بعد باید ۷۰ ببینی.',
  ],
  'git-first-commit': [
    'گیت تغییرات پروژه را ثبت می‌کند. هر ثبت یا کامیت مثل یک عکس از فایل‌هایی است که خودت انتخاب کرده‌ای.',
    FolderOpen,
    'فایل‌های پروژه',
    CheckCircle2,
    'انتخاب فایل',
    GitCommitHorizontal,
    'ثبت نسخه',
    'کنار صفحهٔ تمرینی یک یادداشت شخصی داری. چه چیزی را انتخاب می‌کنی؟',
    'فقط فایل تمرین',
    'همهٔ پوشه',
    0,
    'فهرست فایل‌های انتخاب‌شده را قبل از ثبت بخوان. ثبت محلی هنوز چیزی را به اینترنت نمی‌فرستد.',
  ],
  'git-agent-github': [
    'نسخه‌ای که روی رایانه ثبت کرده‌ای هنوز در گیت‌هاب نیست. قبل از فرستادن آن، مقصد و فایل‌ها را بررسی کن.',
    GitCommitHorizontal,
    'ثبت محلی',
    Eye,
    'بازبینی',
    Cloud,
    'گیت‌هاب',
    'دستیار پیشنهاد ارسال داده است. اول چه می‌بینی؟',
    'فقط نام پروژه',
    'مقصد، سطح دسترسی و تغییرات',
    1,
    'ارسال می‌تواند فایل‌ها را در دسترس دیگران بگذارد. اگر اطلاعات خصوصی دیدی، توقف کن.',
  ],
  'skill-basics': [
    'اسکیل یک راهنمای قابل استفادهٔ دوباره است. مثلاً می‌توانی مراحل بررسی یک فرم را یک بار بنویسی و برای چند پروژه به کار ببری.',
    BookOpen,
    'راهنمای بررسی',
    LayoutPanelTop,
    'فرم نمونه',
    CheckCircle2,
    'گزارش ایرادها',
    'کدام کار برای اسکیل مناسب‌تر است؟',
    'هر بار بررسی فرم با پنج معیار ثابت',
    'تغییر یک‌بارهٔ عنوان صفحه',
    0,
    'وقتی چند بار به همان مراحل نیاز داری، نگهداری یک راهنمای مشترک ارزش پیدا می‌کند.',
  ],
  'external-model-api': [
    'OpenCode محیط کار است. ارائه‌دهنده دسترسی به مدل را فراهم می‌کند. کلید دسترسی را مثل رمز خصوصی نگه دار. برای این تمرین کلید واقعی لازم نیست.',
    Monitor,
    'OpenCode',
    KeyRound,
    'ارائه‌دهنده',
    Cloud,
    'مدل',
    'برای گزارش خطای اتصال چه می‌فرستی؟',
    'تصویر کامل تنظیمات و کلید',
    'نام مدل و پیام خطای پاک‌سازی‌شده',
    1,
    'قبل از ارسال تصویر، کلید و اطلاعات حساب را حذف کن. برای بررسی اتصال یک پاسخ آزمایشی بگیر.',
  ],
  'config-deploy': [
    'باز شدن صفحه روی رایانهٔ تو به این معنی نیست که بقیه هم می‌توانند آن را ببینند. اول نسخهٔ محلی را آزمایش کن.',
    FolderOpen,
    'پوشهٔ تمرین',
    Terminal,
    'اجرای محلی',
    Monitor,
    'مرورگر من',
    'اگر نشانی 127.0.0.1 را برای دوستت بفرستی، به کدام دستگاه اشاره می‌کند؟',
    'رایانهٔ خودش',
    'رایانهٔ من',
    0,
    'این نشانی همیشه به دستگاهی اشاره می‌کند که مرورگر روی آن اجرا می‌شود.',
  ],
  'release-basics': [
    'انتشار یعنی نسخه‌ای مشخص را همراه راهنمای تغییرات به دست کاربر برسانی. تمرین این درس محلی است و چیزی منتشر نمی‌شود.',
    GitCommitHorizontal,
    'نسخهٔ ثبت‌شده',
    Package,
    'بستهٔ آزمایشی',
    CheckCircle2,
    'آزمون نصب',
    'اشکال شمارنده را اصلاح کردی. چه چیزی را باید دوباره امتحان کنی؟',
    'فقط پوشهٔ کد',
    'همان بسته‌ای که کاربر می‌گیرد',
    1,
    'گاهی کد درست است ولی بسته هنوز نسخهٔ قبلی را دارد. شماره و رفتار شمارنده را در همان بسته بررسی کن.',
  ],
  'getting-started': [
    'برای شروع یک ابزار و یک تمرین کوچک کافی است.',
    Monitor,
    'وایب‌هاب',
    FolderOpen,
    'پوشهٔ تمرین',
    Pencil,
    'درخواست',
    'برای اولین تجربه کجا کار کنی؟',
    'پوشهٔ خالی',
    'پوشهٔ اسناد شخصی',
    0,
    'پوشهٔ خالی تشخیص تغییرات را ساده می‌کند.',
  ],
  'rtl-setup': [
    'یک جملهٔ فارسی با نام انگلیسی برنامه امتحان کن.',
    Pencil,
    'متن فارسی',
    Eye,
    'جهت نوشته',
    Terminal,
    'کد',
    'کدام بخش چپ‌چین می‌ماند؟',
    'توضیح فارسی',
    'دستور ترمینال',
    1,
    'کد را از توضیح فارسی جدا نگه دار تا ترتیب نشانه‌ها حفظ شود.',
  ],
  'code-review': [
    'بازبینی یعنی پیش از قبول ویرایش، اثر واقعی آن را ببینی.',
    FileText,
    'نسخهٔ قبل',
    Search,
    'تفاوت‌ها',
    CheckCircle2,
    'تأیید',
    'فقط رنگ را خواسته‌ای اما فایل دیگری حذف شده است.',
    'توقف و بررسی دلیل',
    'تأیید همه',
    0,
    'حذف فایل جزو درخواست نبوده است.',
  ],
  'debugging-with-agent': [
    'گزارش خوب به شخص دیگری اجازه می‌دهد خطا را تکرار کند.',
    Pencil,
    'اقدام',
    Eye,
    'اتفاق واقعی',
    CheckCircle2,
    'انتظار',
    'کدام گزارش قابل تکرار است؟',
    'افزودن خراب است',
    'روی افزودن زدم و یک کار دو بار ثبت شد',
    1,
    'حالا می‌شود تعداد ثبت‌ها را قبل و بعد از اصلاح سنجید.',
  ],
  'long-running': [
    'کار طولانی را به خروجی‌های قابل بررسی تقسیم کن.',
    BookOpen,
    'طرح',
    Eye,
    'نمونهٔ اول',
    CheckCircle2,
    'ادامه',
    'چه زمانی نتیجه را ببینی؟',
    'بعد از هر بخش مستقل',
    'فقط در پایان همهٔ کارها',
    0,
    'بررسی زودهنگام جلوی ادامه یافتن یک برداشت اشتباه را می‌گیرد.',
  ],
  'dsh-deepseek-web-login': [
    'ورود به حساب را خودت در صفحهٔ معتبر انجام بده.',
    Monitor,
    'صفحهٔ ورود',
    KeyRound,
    'تأیید شخصی',
    CheckCircle2,
    'بررسی اتصال',
    'کد یک‌بارمصرف را کجا وارد کنی؟',
    'پیام به دستیار',
    'فرم رسمی ورود',
    1,
    'کد ورود را در گفت‌وگو یا گزارش خطا نگذار.',
  ],
  'frontend-design': [
    'قبل از طراحی بگو مهم‌ترین کار کاربر چیست.',
    Pencil,
    'نیاز',
    LayoutPanelTop,
    'طرح',
    Eye,
    'بررسی',
    'کاربر باید هزینه ثبت کند. کدام دکمه برجسته باشد؟',
    'ثبت هزینه',
    'دربارهٔ ما',
    0,
    'عمل اصلی باید راحت پیدا شود.',
  ],
  playwright: [
    'مرورگر می‌تواند مثل یک کاربر فرم را پر کند و نتیجه را بسنجد.',
    Monitor,
    'باز کردن فرم',
    Pencil,
    'افزودن کار',
    CheckCircle2,
    'مشاهدهٔ سطر',
    'چه چیزی موفقیت را نشان می‌دهد؟',
    'کلیک انجام شد',
    'کار جدید یک بار در فهرست دیده شد',
    1,
    'کلیک ممکن است انجام شود ولی نتیجه‌ای نداشته باشد.',
  ],
  'skill-creator': [
    'اول یک کار تکراری را روی مثال کوچک تعریف کن.',
    FileText,
    'مثال',
    BookOpen,
    'دستورالعمل',
    FlaskConical,
    'نمونهٔ تازه',
    'با چه چیزی کیفیت اسکیل را بسنجی؟',
    'یک مثال جدید',
    'فقط همان مثال اولیه',
    0,
    'مثال تازه نشان می‌دهد راهنما قابل استفادهٔ دوباره هست یا نه.',
  ],
  figma: [
    'برای توضیح طرح، یک قسمت مشخص را انتخاب کن.',
    LayoutPanelTop,
    'طرح',
    Search,
    'جزء انتخابی',
    Monitor,
    'پیاده‌سازی',
    'کدام درخواست دقیق‌تر است؟',
    'شبیه طرح شود',
    'فاصله و اندازهٔ دکمهٔ ثبت را با نمونه مقایسه کن',
    1,
    'برای سنجیدن نتیجه محدودهٔ مشخص لازم است.',
  ],
  'openai-developers': [
    'نمونهٔ مستندات را با ابزار خودت تطبیق بده.',
    Search,
    'نام ابزار',
    BookOpen,
    'راهنمای رسمی',
    FlaskConical,
    'مثال کوچک',
    'اول چه چیزی را تطبیق می‌دهی؟',
    'زبان و نسخهٔ ابزار',
    'رنگ صفحه',
    0,
    'دستورهای نسخه‌های مختلف ممکن است فرق کنند.',
  ],
  repowise: [
    'برای پیدا کردن محل تغییر، از نقشهٔ پروژه کمک بگیر.',
    FolderOpen,
    'مخزن',
    Search,
    'یافتن فایل',
    FileText,
    'خواندن کد',
    'آیا فهرست قدیمی برای ویرایش کافی است؟',
    'بله',
    'باید فایل فعلی را دید',
    1,
    'نقشه ممکن است با آخرین تغییرات همگام نباشد.',
  ],
  'git-practice-resources': [
    'بازیابی نسخه را با یک فایل بی‌اهمیت تمرین کن.',
    FileText,
    'نسخهٔ اول',
    GitCommitHorizontal,
    'ثبت تغییر',
    Eye,
    'مقایسه',
    'محیط مناسب تمرین چیست؟',
    'مخزن آزمایشی',
    'پروژهٔ در حال تحویل',
    0,
    'با نمونهٔ کوچک می‌توانی نتیجه را بدون آسیب به پروژه ببینی.',
  ],
  superpowers: [
    'برای تغییر بزرگ اول دربارهٔ نتیجه توافق کن.',
    BookOpen,
    'نیاز',
    Pencil,
    'طرح',
    FlaskConical,
    'آزمون',
    'هنوز معلوم نیست چه چیزی ذخیره شود. قدم بعدی چیست؟',
    'ساخت کل برنامه',
    'پرسیدن دربارهٔ دادهٔ لازم',
    1,
    'پاسخ این سؤال روی کل طرح اثر دارد.',
  ],
  'dsh-workspace-hygiene': [
    'قبل از سپردن کار، محدودهٔ پوشه را مشخص کن.',
    FolderOpen,
    'پوشه',
    Eye,
    'فایل‌های مجاز',
    Pencil,
    'ویرایش',
    'کدام محدوده مناسب‌تر است؟',
    'فقط پوشهٔ تمرین',
    'تمام پوشهٔ کاربر',
    0,
    'فایل‌های بی‌ربط را خارج از دسترس تمرین بگذار.',
  ],
  hindsight: [
    'یادداشت قدیمی نشان می‌دهد قبلاً چه تصمیمی گرفته شده بود.',
    BookOpen,
    'تصمیم قبلی',
    Search,
    'بررسی امروز',
    CheckCircle2,
    'نتیجه',
    'چطور بفهمی اصلاح قبلی هنوز کار می‌کند؟',
    'خواندن عنوان یادداشت',
    'اجرای دوبارهٔ نمونه',
    1,
    'رفتار امروز را با اجرای امروز بسنج.',
  ],
  ponytail: [
    'کوچک‌ترین تغییری را بخواه که مسئله را حل می‌کند.',
    Search,
    'اشکال',
    Pencil,
    'تغییر محدود',
    FlaskConical,
    'آزمون',
    'برای غلط املایی دکمه چه لازم است؟',
    'ویرایش برچسب',
    'بازنویسی فرم',
    0,
    'تغییر را محدود به همان برچسب نگه دار.',
  ],
  'ui-ux-pro-max': [
    'رابط را در اندازهٔ واقعی کاربر امتحان کن.',
    LayoutPanelTop,
    'طرح',
    Monitor,
    'صفحهٔ باریک',
    Eye,
    'خوانایی',
    'کدام نشانهٔ مشکل است؟',
    'عنوان دوخطی خوانا',
    'دکمهٔ خارج از صفحه',
    1,
    'کاربر باید بتواند بدون جابه‌جایی افقی فرم را ثبت کند.',
  ],
  unslop: [
    'جمله را به کاری که واقعاً انجام شده برگردان.',
    FileText,
    'متن اولیه',
    Pencil,
    'ویرایش',
    Eye,
    'معنا',
    'کدام پیام روشن‌تر است؟',
    'سه فایل ذخیره شد',
    'عملیات با موفقیت کامل محقق گردید',
    0,
    'پیام اول می‌گوید چه چیزی و به چه تعداد ذخیره شده است.',
  ],
  'spec-kit': [
    'قبل از ساخت، تعریف کن چه چیزی قابل قبول است.',
    BookOpen,
    'خواسته',
    Pencil,
    'معیار',
    FlaskConical,
    'بررسی',
    'کدام معیار قابل آزمون است؟',
    'فرم عالی باشد',
    'ایمیل خالی ثبت نشود',
    1,
    'می‌توانی فیلد را خالی بگذاری و نتیجه را ببینی.',
  ],
  stageshow: [
    'نمایش آموزشی را از محصول واقعی متمایز کن.',
    LayoutPanelTop,
    'طرح',
    Monitor,
    'دمو',
    Eye,
    'ارائه',
    'روی تصویر ساختگی چه بنویسی؟',
    'نمونهٔ نمایشی',
    'نسخهٔ منتشرشده',
    0,
    'مخاطب باید بداند کدام رفتار شبیه‌سازی شده است.',
  ],
  'claude-code-handbook': [
    'در اولین جلسه از دستیار فقط توضیح بخواه.',
    FolderOpen,
    'پوشه',
    Terminal,
    'جلسه',
    FileText,
    'توضیح',
    'برای شناخت پروژه از کجا شروع کنی؟',
    'تغییر همهٔ فایل‌ها',
    'توضیح یک فایل بدون ویرایش',
    1,
    'توضیح را با محتوای همان فایل مقایسه کن.',
  ],
  'document-formats': [
    'نوع فایل را با کار بعدی انتخاب کن.',
    FileText,
    'داده',
    Pencil,
    'محاسبه',
    Monitor,
    'نتیجه',
    'برای جمع دوبارهٔ ستون هزینه‌ها چه مناسب‌تر است؟',
    'فایل صفحه‌گسترده',
    'تصویر جدول',
    0,
    'سلول‌های عددی را می‌توان دوباره محاسبه کرد.',
  ],
  'mattpocock-skills': [
    'از نیاز کاربر به یک رفتار مشخص در فرم برس.',
    Pencil,
    'ثبت‌نام',
    LayoutPanelTop,
    'فرم',
    FlaskConical,
    'آزمون',
    'کدام ابهام را قبل از ساخت رفع کنی؟',
    'نام پوشهٔ تصاویر',
    'کدام فیلدها اجباری‌اند؟',
    1,
    'پاسخ مشخص می‌کند فرم چه زمانی باید ارسال شود.',
  ],
  'scientific-agent-skills': [
    'خلاصهٔ دستیار را کنار متن اصلی مقاله بررسی کن.',
    Search,
    'یافتن مقاله',
    BookOpen,
    'خواندن نتیجه',
    CheckCircle2,
    'بررسی ادعا',
    'برای تأیید عدد گزارش‌شده چه می‌خوانی؟',
    'جدول یا متن اصلی مقاله',
    'فقط خلاصهٔ تولیدشده',
    0,
    'واحد، گروه و تعداد نمونه را هم با اصل مقاله تطبیق بده.',
  ],
  'python-project-layout': [
    'پیش از اضافه‌کردن قابلیت تازه، جای کد و آزمون را مشخص کن.',
    FolderOpen,
    'پوشهٔ تمرین',
    Pencil,
    'جدا کردن کد و آزمون',
    CheckCircle2,
    'بررسی آزمون‌ها',
    'برای بسته‌ای که نصب یا منتشر می‌شود کدام چیدمان مناسب‌تر است؟',
    'قرار دادن بسته زیر src و آزمون‌ها در ریشه',
    'گذاشتن همهٔ فایل‌ها کنار هم در ریشه',
    0,
    'در چیدمان src، آزمون‌ها بستهٔ نصب‌شده را بررسی می‌کنند و pyproject.toml در ریشه می‌ماند.',
  ],
};

export function LessonExample({ id }: { id: string }) {
  const [choice, pick, reset] = usePersistentState<number | null>(`${id}.example`, null);
  const item = examples[id];
  if (!item) return null;
  const [intro, Start, start, Action, action, End, end, question, a, b, correct, reason] = item;
  return (
    <section className="vh-lesson-example" aria-label="تمرین کوتاه">
      <p>{intro}</p>
      <figure className="vh-lesson-flow" aria-label="مراحل تمرین">
        <span>
          <Start aria-hidden />
          {start}
        </span>
        <ArrowLeft size={17} aria-hidden />
        <span>
          <Action aria-hidden />
          {action}
        </span>
        <ArrowLeft size={17} aria-hidden />
        <span>
          <End aria-hidden />
          {end}
        </span>
      </figure>
      <TryIt id={id} />
      <fieldset className="min-w-0">
        <legend className="font-bold mb-2">{question}</legend>
        <div className="flex flex-wrap gap-2">
          {[a, b].map((answer, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={choice === i}
              className={choice === i ? 'vh-button vh-button-primary' : 'vh-button vh-button-secondary'}
              onClick={() => pick(i)}
            >
              <bdi dir={id === 'cli-basics' ? 'ltr' : 'rtl'}>{answer}</bdi>
            </button>
          ))}
        </div>
        <div role="status" className="mt-2">
          {choice !== null && (
            <>
              <strong>{choice === correct ? 'درست است. ' : 'دوباره امتحان کن. '}</strong>
              {reason}
            </>
          )}
        </div>
      </fieldset>
      {choice !== null && <button type="button" className="vh-lesson-reset mt-2" onClick={reset}>
        <bdi>{'↺'}</bdi> پاک کردن پاسخ تمرین
      </button>}
    </section>
  );
}

function TryIt({ id }: { id: string }) {
  const [value, change] = useState(id === 'config-deploy' ? 3000 : 250);
  const [toggle, set] = useState(false);
  const [entry, type] = useState('');
  if (id === 'config-deploy') {
    return (
      <div className="mb-4">
        <label>
          پورت نمونه را عوض کن
          <select
            className="mx-2 rounded border border-border bg-surface p-1"
            value={value}
            onChange={(e) => change(Number(e.target.value))}
          >
            {[3000, 5000, 8080].map((port) => (
              <option key={port}>{port}</option>
            ))}
          </select>
        </label>
        <output dir="ltr" className="block text-left font-mono">
          http://127.0.0.1:{value}
        </output>
        <p className="text-sm text-muted">
          فقط نشانی نمونه تغییر می‌کند. برای باز شدن صفحه باید برنامه روی همین پورت اجرا شود.
        </p>
      </div>
    );
  }
  if (id === 'git-agent-github' || id === 'external-model-api' || id === 'skill-basics') {
    const [label, first, second, explanation] =
      id === 'git-agent-github'
        ? [
            'نمایش فایل‌های ارسالی',
            'یک نسخه آمادهٔ ارسال',
            'index.html · notes-private.txt',
            'یادداشت شخصی را از نسخهٔ ارسالی خارج کن و فهرست را دوباره ببین.',
          ]
        : id === 'external-model-api'
          ? [
              'پنهان کردن اطلاعات خصوصی',
              'API_KEY=DEMO_ONLY · 401',
              'API_KEY=•••• · 401',
              'در این نمونه کلید ساختگی پوشانده شده و کد خطا برای بررسی باقی مانده است.',
            ]
          : [
              'اجرای نمونهٔ بررسی فرم',
              'نام: سارا · ایمیل: خالی',
              'یک ایراد پیدا شد',
              'در این فرم ایمیل اجباری است. قبل از ثبت باید جای خالی آن را به کاربر نشان دهیم.',
            ];
    return (
      <div className="mb-4 rounded-lg bg-surface-alt p-3">
        <div
          dir={id === 'skill-basics' ? 'rtl' : 'ltr'}
          className="break-words text-start"
          aria-live="polite"
        >
          {toggle ? second : first}
        </div>
        {toggle && <p>{explanation}</p>}
        <button className="vh-link" type="button" onClick={() => set(!toggle)}>
          {toggle ? 'تکرار نمونه' : label}
        </button>
      </div>
    );
  }
  if (id === 'programming-basics' || id === 'testing-basics') {
    const budget = id === 'testing-basics' ? 100 : 1000;
    const cost = id === 'testing-basics' ? value / 10 : value;
    return (
      <div className="mb-4 space-y-2">
        <label className="block">
          هزینه را تغییر بده · {cost.toLocaleString('fa-IR')}
          <input
            className="block w-full accent-primary"
            dir="ltr"
            type="range"
            min="0"
            max="1500"
            step="50"
            value={value}
            onChange={(e) => change(Number(e.target.value))}
          />
        </label>
        <div className="flex h-3 overflow-hidden rounded-full bg-surface-alt" aria-hidden>
          <span className="bg-primary" style={{ width: Math.min(100, value / 10) + '%' }} />
          <span className="bg-success flex-1" />
        </div>
        <output aria-live="polite">
          بودجه {budget.toLocaleString('fa-IR')} · {cost > budget ? 'کسری' : 'مانده'}{' '}
          {Math.abs(budget - cost).toLocaleString('fa-IR')}
        </output>
      </div>
    );
  }
  if (id === 'first-project' || id === 'design-basics')
    return (
      <div className="mb-4">
        <label className="block">
          {id === 'first-project' ? 'یک کار برای امروز بنویس' : 'مبلغ هزینه به تومان'}
          <input
            className="block rounded-lg border border-border p-2 bg-surface-alt w-full"
            value={entry}
            type={id === 'first-project' ? 'text' : 'number'}
            onChange={(e) => {
              type(e.target.value);
              set(false);
            }}
          />
        </label>
        {id === 'first-project' ? (
          entry.trim() && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={toggle} onChange={() => set(!toggle)} />
              <span className={toggle ? 'line-through' : ''}>{entry}</span>
            </label>
          )
        ) : (
          <output>
            {entry === ''
              ? 'هنوز مبلغی وارد نکرده‌ای.'
              : Number(entry) < 0
                ? 'مبلغ نمی‌تواند منفی باشد.'
                : Number(entry).toLocaleString('fa-IR') + ' تومان'}
          </output>
        )}
      </div>
    );
  if (id === 'cli-basics' || id === 'git-first-commit' || id === 'clean-code' || id === 'release-basics') {
    const pair: Record<string, [string, string, string]> = {
      'cli-basics': [
        'نمایش فایل‌های نمونه',
        'PS > Get-Location\nC:\\first-vibe',
        'PS > Get-ChildItem\nindex.html    working.html',
      ],
      'git-first-commit': [
        'انتخاب فایل تمرین',
        'git status --short\n?? index.html',
        'git status --short\nA  index.html',
      ],
      'clean-code': ['نمایش نام روشن‌تر', 'calc2(100, 30) → 70', 'remaining_budget(100, 30) → 70'],
      'release-basics': ['رفع خطای سازگار', 'v1.2.0', 'v1.2.1'],
    };
    const [label, before, after] = pair[id]!;
    return (
      <div className="mb-4">
        <pre className="bg-surface-alt rounded-lg p-3 overflow-x-auto text-left" dir="ltr">
          {toggle ? after : before}
        </pre>
        <button className="vh-link" type="button" onClick={() => set(!toggle)}>
          {toggle ? 'بازگشت به نمونهٔ اول' : label}
        </button>
      </div>
    );
  }
  return null;
}
