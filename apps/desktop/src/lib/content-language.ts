import translations from '@/i18n-content-zh.json';

type Text = { fa: string; en: string; zh?: string };
export type ContentLanguage = 'fa' | 'en' | 'zh';

export function contentLanguage(language: string | undefined): ContentLanguage {
  return language?.startsWith('fa') ? 'fa' : language?.startsWith('zh') ? 'zh' : 'en';
}

export function contentText(text: Text, language: ContentLanguage): string {
  if (language === 'zh') return text.zh ?? (translations as Record<string, string>)[text.en] ?? text.en;
  return text[language];
}
