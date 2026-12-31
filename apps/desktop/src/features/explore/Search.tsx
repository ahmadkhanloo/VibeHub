import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { normalizeSearch } from '@core';
import { useCatalog } from '@/lib/catalog';
import { Input, PageHeader } from '@/components/ui';
import { contentLanguage, contentText } from '@/lib/content-language';

type Text = { fa: string; en: string; zh?: string };
type Entry = { group: string; id: string; title: Text; category?: Text; summary?: Text; body?: Text; to: string };
const both = (value: string): Text => ({ fa: value, en: value });
const words = (value: string) => normalizeSearch(value)
  .normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/[\u200c\p{P}\p{S}]+/gu, ' ').replace(/\s+/g, ' ').trim();
const flatten = (value?: Text) => value ? words(value.fa + ' ' + value.en + ' ' + contentText(value, 'zh')) : '';

export function SearchResults({ query, onSelect }: { query: string; onSelect?: () => void }) {
  const { t, i18n } = useTranslation(['ux', 'nav', 'common', 'workshop', 'prompts']);
  const catalog = useCatalog();
  const lang = contentLanguage(i18n.language);
  const needle = words(query);
  const indexed = useMemo(() => {
    const entries: Entry[] = [
      ...catalog.apps.map(app => ({ group: 'searchApps', id: app.id, title: both(app.name), summary: app.summary, to: '/app/' + app.id })),
      ...catalog.providers.map(provider => ({ group: 'services', id: provider.id, title: both(provider.name), summary: provider.notes, to: '/connections/api?provider=' + provider.id })),
      ...([
        ['workspace', 'ux:workspace', '/'], ['prompts', 'prompts:title', '/prompts'],
        ['accounts', 'nav:accounts', '/accounts'], ['proxy', 'nav:proxy', '/connections/proxy'],
        ['models', 'ux:apiNotebook', '/connections/api'], ['terminal', 'nav:terminal', '/terminal'],
        ['settings', 'nav:settings', '/settings'], ['updates', 'ux:updatesTab', '/settings?section=updates'],
        ['support', 'ux:supportTab', '/settings?section=support'], ['workshop', 'workshop:title', '/workshop'],
      ] as const).map(([id, key, to]) => ({
        group: 'searchPages', id,
        summary: id === 'updates' ? { fa: 'دانلود آخرین نسخه پایدار وایب‌هاب', en: 'Download latest stable VibeHub release', zh: '下载最新稳定版本' } : undefined,
        title: { fa: t(key, { lng: 'fa' }), en: t(key, { lng: 'en' }), zh: t(key, { lng: 'zh' }) }, to,
      })),
    ];
    return entries.map(entry => ({ ...entry, name: words(entry.id) + ' ' + flatten(entry.title), summaryText: flatten(entry.summary) + ' ' + flatten(entry.category), bodyText: flatten(entry.body) }));
  }, [catalog, t]);
  if (!needle) return <>
    <p className="text-sm text-muted">{t('searchHint')}</p>
    <nav className="flex flex-wrap gap-2" aria-label={t('searchPages')}>
      {indexed.filter(e => e.group === 'searchPages' && ['prompts', 'accounts', 'models', 'updates'].includes(e.id)).map(e =>
        <Link key={e.id} to={e.to} onClick={onSelect} className="vh-button vh-button-secondary">{contentText(e.title, lang)}</Link>)}
    </nav>
  </>;
  const terms = [...new Set(needle.split(/\s+/))];
  const matches = indexed.flatMap(entry => {
    const bodyText = entry.bodyText;
    const score = terms.map(term => entry.name.includes(term) ? 10 : entry.summaryText.includes(term) ? 4 : bodyText.includes(term) ? 1 : 0);
    if (score.includes(0)) return [];
    return [{ entry, body: terms.some(term => entry.bodyText.includes(term)) ? entry.body : undefined, score: score.reduce<number>((a, b) => a + b, 0) + (entry.name.includes(needle) ? 20 : 0) }];
  }).sort((a, b) => b.score - a.score);
  const groups = new Map<string, typeof matches>();
  for (const match of matches) {
    const group = groups.get(match.entry.group) ?? [];
    group.push(match);
    groups.set(match.entry.group, group);
  }
  return <div className="vh-search-results">
    {!matches.length && <p role="status">{t('noResults')}</p>}
    {[...groups].map(([group, results]) => <section key={group} aria-label={t(group)}>
      <h3 className="vh-section-title">{t(group)}</h3>
      <ul>{results.map(({ entry }) => <li key={entry.id}><Link className="vh-search-result" to={entry.to} onClick={onSelect}>
        <strong><bdi>{contentText(entry.title, lang)}</bdi></strong>
        {entry.category && <small>{contentText(entry.category, lang)}</small>}
        {entry.summary && <span><bdi>{contentText(entry.summary, lang)}</bdi></span>}
      </Link></li>)}</ul>
    </section>)}
  </div>;
}

export function SearchPage() {
  const { t } = useTranslation('ux');
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  return <div className="vh-search-page space-y-4">
    <PageHeader title={t('searchResults')} />
    <div className="vh-search-form max-w-xl">
      <Input
        type="search"
        aria-label={t('searchLabel')}
        placeholder={t('searchLabel')}
        value={query}
        onChange={event => {
          const next = new URLSearchParams(params);
          if (event.target.value) next.set('q', event.target.value);
          else next.delete('q');
          setParams(next, { replace: true });
        }}
      />
    </div>
    <SearchResults query={query} />
  </div>;
}
