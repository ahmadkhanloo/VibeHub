import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// English is the fallback; load the selected alternative when it is needed.
const en = import.meta.glob('./en/*.json', { eager: true, import: 'default' }) as Record<string, Record<string, unknown>>;

function toNamespaces(files: Record<string, Record<string, unknown>>) {
  return Object.fromEntries(
    Object.entries(files).map(([path, messages]) => [path.split('/').at(-1)!.replace(/\.json$/, ''), messages]),
  );
}

const resources = {
  en: toNamespaces(en),
};

export type AppLanguage = 'fa' | 'en' | 'zh';
export const NAMESPACES = Object.keys(resources.en);

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export function applyLanguageDir(lang: AppLanguage): void {
  document.documentElement.lang = lang === 'fa' ? 'fa-IR' : lang === 'zh' ? 'zh-CN' : 'en-US';
  document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
}

let languageRevision = 0;
export function changeLanguage(lang: AppLanguage): void {
  const revision = ++languageRevision;
  void (async () => {
    if (lang !== 'en' && !i18n.hasResourceBundle(lang, NAMESPACES[0]!)) {
      const files = lang === 'fa' ? (await import('./fa-resources')).default : (await import('./zh-resources')).default;
      for (const [namespace, messages] of Object.entries(toNamespaces(files))) i18n.addResourceBundle(lang, namespace, messages);
    }
    if (revision !== languageRevision) return;
    const dir = lang === 'fa' ? 'rtl' : 'ltr';
    const dirChanged = document.documentElement.dir !== dir;
    await i18n.changeLanguage(lang);
    if (revision !== languageRevision) return;
    applyLanguageDir(lang);
    if (!dirChanged) return;
    // Chromium keeps stale bidi runs when text is mutated under a new dir
    // (parenthesized counts render mirrored until reload). Rebuild the subtree
    // after React has committed the translated strings.
    setTimeout(() => {
      const app = document.getElementById('root');
      if (app) { app.style.display = 'none'; void app.offsetHeight; app.style.display = ''; }
    }, 100);
  })().catch(() => { /* Keep the fallback language if a locale chunk cannot load. */ });
}

export default i18n;
