// One sample of the finished result shown before a lesson's steps. Every
// bundled curriculum lesson points at an existing local screenshot and a
// caption that says what the student should recognise.

export type LessonResult = {
  src: string;
  caption: { fa: string; en: string };
};

const results: Record<string, LessonResult> = {
  'vibe-intro': {
    src: '/tutorials/screenshots/course-first-project.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: یک صفحهٔ فهرست کارها با دو کار که آمادهٔ آزمون است.',
      en: 'Result sample: a task list page with two tasks, ready to test.',
    },
  },
  'agent-model-basics': {
    src: '/tutorials/screenshots/opencode-desktop.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: پنجرهٔ OpenCode و محل انتخاب مدل زیر کادر پیام.',
      en: 'Result sample: the OpenCode window with the model choice below the message box.',
    },
  },
  'files-and-projects': {
    src: '/tutorials/screenshots/workshop-explorer-starter.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: File Explorer نام کامل فایل index.html را نشان می‌دهد.',
      en: 'Result sample: File Explorer shows the full file name index.html.',
    },
  },
  'desktop-agent-basics': {
    src: '/tutorials/screenshots/opencode-workshop-confirmed-project.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: پوشهٔ تمرین در OpenCode انتخاب و تأیید شده است.',
      en: 'Result sample: the practice folder is selected and confirmed in OpenCode.',
    },
  },
  'first-project': {
    src: '/tutorials/screenshots/course-first-project.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: صفحهٔ فهرست کارها باز می‌شود و دو کار مستقل دارد.',
      en: 'Result sample: the task list page opens with two independent tasks.',
    },
  },
  'prompt-basics': {
    src: '/tutorials/screenshots/opencode-workshop-composer.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: درخواست روشن با خروجی و معیار آزمون در کادر پیام نوشته شده است.',
      en: 'Result sample: a clear request with an output and success check written in the composer.',
    },
  },
  'design-basics': {
    src: '/tutorials/screenshots/course-design-result.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: فرم بودجه با ورودی برچسب‌دار، واحد روشن، دکمهٔ اصلی و نتیجه.',
      en: 'Result sample: the budget form with labelled inputs, a clear unit, primary button and result.',
    },
  },
  'debugging-with-agent': {
    src: '/tutorials/screenshots/workshop-edge-console.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: Console خطای جاوااسکریپت و محل فایل را نشان می‌دهد.',
      en: 'Result sample: Console shows the JavaScript error and its file location.',
    },
  },
  'project-brief': {
    src: '/tutorials/screenshots/workshop-expenses-preview.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: پیش‌نمایش برنامهٔ هزینه که هدف برگهٔ پروژه است.',
      en: 'Result sample: the expense app preview that is the target of the project brief.',
    },
  },
  'programming-basics': {
    src: '/tutorials/screenshots/course-budget-code.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: مثال محاسبهٔ بودجه با ورودی، شرط و خروجی روشن.',
      en: 'Result sample: the budget example with a clear input, condition and output.',
    },
  },
  'web-building-blocks': {
    src: '/tutorials/screenshots/course-design-initial.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: یک فرم ساده که ساختار، ظاهر و رفتار آن جدا بررسی می‌شود.',
      en: 'Result sample: a simple form whose structure, style and behaviour are checked separately.',
    },
  },
  'cli-basics': {
    src: '/tutorials/screenshots/course-cli.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: پنجرهٔ ترمینال پوشهٔ جاری و فهرست فایل‌ها را نشان می‌دهد.',
      en: 'Result sample: the terminal window shows the current folder and its file list.',
    },
  },
  'data-storage': {
    src: '/tutorials/screenshots/workshop-expenses-preview.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: پیش‌نمایش هزینه‌ها که جمع آن بعد از بازخوانی حفظ می‌شود.',
      en: 'Result sample: the expenses preview whose total survives a reload.',
    },
  },
  'testing-basics': {
    src: '/tutorials/screenshots/course-test-fail.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: آزمون ناموفق مقدار واقعی و مقدار مورد انتظار را نشان می‌دهد.',
      en: 'Result sample: a failing test shows the actual value and the expected value.',
    },
  },
  'git-first-commit': {
    src: '/tutorials/screenshots/workshop-github-desktop-changes.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: GitHub Desktop فقط فایل انتخاب‌شده را برای ثبت آماده نشان می‌دهد.',
      en: 'Result sample: GitHub Desktop marks only the chosen file for the next commit.',
    },
  },
  'git-agent-github': {
    src: '/tutorials/screenshots/course-github-compare.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: نمای مقایسهٔ شاخه پیش از ارسال تغییرات.',
      en: 'Result sample: the branch compare view before pushing changes.',
    },
  },
  'safe-agent-use': {
    src: '/tutorials/screenshots/claude-permissions.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: درخواست مجوز پیش از اجرا، مسیر و نوع عمل را نشان می‌دهد.',
      en: 'Result sample: a permission request shows the path and action before running.',
    },
  },
  'code-review': {
    src: '/tutorials/screenshots/claude-vscode-diff.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: نمای تفاوت خطوط حذف‌شده و افزوده‌شده را کنار هم نشان می‌دهد.',
      en: 'Result sample: the diff view shows removed and added lines side by side.',
    },
  },
  'model-cost-context': {
    src: '/tutorials/screenshots/workshop-context-practice.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: تمرین پنجرهٔ زمینه پس از افزودن فایل‌ها هشدار عبور از حد را نشان می‌دهد.',
      en: 'Result sample: the context practice shows a limit warning after files are added.',
    },
  },
  'external-model-api': {
    src: '/tutorials/screenshots/course-config.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: صفحهٔ تنظیم نمونه با فیلدهای ارائه‌دهنده و مدل.',
      en: 'Result sample: the sample configuration screen with provider and model fields.',
    },
  },
  'skill-basics': {
    src: '/tutorials/screenshots/claude-skill-file.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: فایل دستورالعمل اسکیل در ویرایشگر باز است.',
      en: 'Result sample: the skill instruction file is open in the editor.',
    },
  },
  'clean-code': {
    src: '/tutorials/screenshots/course-budget-code.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: تابع کوچک با نام روشن و خروجی ثابت پیش و پس از تغییر نام.',
      en: 'Result sample: a small function with clear names and the same output before and after renaming.',
    },
  },
  'config-deploy': {
    src: '/tutorials/screenshots/course-release-tag.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: نسخهٔ برچسب‌خورده که آمادهٔ تحویل به مقصد است.',
      en: 'Result sample: the tagged version ready to share with the destination.',
    },
  },
  'release-basics': {
    src: '/tutorials/screenshots/course-release-tag.webp',
    caption: {
      fa: 'نمونهٔ نتیجه: برچسب انتشار و فهرست تحویل نهایی پروژه.',
      en: 'Result sample: the release tag and final project delivery checklist.',
    },
  },
};

export function lessonResult(id: string): LessonResult | null {
  return results[id] ?? null;
}
