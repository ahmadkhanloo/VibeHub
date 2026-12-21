import { useReader } from '@/features/learning/readerStore';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { courseChanged, localCourse } from '@/features/learning/courseStore';
import { normalizeSearch } from '@core';
import { articleBody, useCatalog } from '@/lib/catalog';
import { Input, PageHeader } from '@/components/ui';
import { SearchScope, type SearchScopeValue } from './SearchScope';
import { useSettings } from '@/app/settings';
import { isReference } from '@/features/learning/sections';
import { contentLanguage, contentText } from '@/lib/content-language';

type Text = { fa: string; en: string; zh?: string };
type Entry = { group: string; id: string; title: Text; category?: Text; summary?: Text; body?: Text; to: string };
const both = (value: string): Text => ({ fa: value, en: value });
const words = (value: string) => normalizeSearch(value)
  .normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/[\u200c\p{P}\p{S}]+/gu, ' ').replace(/\s+/g, ' ').trim();
const flatten = (value?: Text) => value ? words(value.fa + ' ' + value.en + ' ' + contentText(value, 'zh')) : '';
type Articles = ReturnType<typeof useCatalog>['articles'];
type BodyIndex = { values: Map<string, { text: Text; normalized: string }>; incomplete: boolean };
const bodies = new WeakMap<Articles, Promise<BodyIndex>>();

function loadBodies(articles: Articles) {
  const cached = bodies.get(articles);
  if (cached) return cached;
  const items: { id: string; text: Text; incomplete: boolean }[] = [];
  let next = 0;
  const load = async () => {
    for (let article = articles[next++]; article; article = articles[next++]) {
      const [fa, en, zh] = await Promise.allSettled([articleBody(article, 'fa'), articleBody(article, 'en'), articleBody(article, 'zh')]);
      items.push({
        id: article.id,
        text: { fa: fa.status === 'fulfilled' ? fa.value : '', en: en.status === 'fulfilled' ? en.value : '', zh: zh.status === 'fulfilled' ? zh.value : '' },
        incomplete: fa.status === 'rejected' || en.status === 'rejected' || zh.status === 'rejected',
      });
    }
  };
  const pending = Promise.all(Array.from({ length: Math.min(6, articles.length) }, load)).then(() => {
    const incomplete = items.some(item => item.incomplete);
    if (incomplete) bodies.delete(articles);
    return { values: new Map(items.map(item => [item.id, { text: item.text, normalized: flatten(item.text) }])), incomplete };
  });
  bodies.set(articles, pending);
  return pending;
}

export function SearchResults({ query, scope = 'all', onSelect }: { query: string; scope?: SearchScopeValue; onSelect?: () => void }) {
  const { t, i18n } = useTranslation(['ux', 'nav', 'learning', 'common', 'workshop', 'prompts']);
  const { settings: { showLearningPath } } = useSettings();
  if (!showLearningPath && scope === 'learning') scope = 'all';
  const catalog = useCatalog();
  const lang = contentLanguage(i18n.language);
  const [loaded, setLoaded] = useState<BodyIndex & { articles: Articles }>();
  const [baseCourse, setCourse] = useState(localCourse);
  const book=useReader(lang);
  const course=useMemo(()=>book?{...baseCourse,levels:book.levels}:baseCourse,[book,baseCourse]);
  useEffect(() => {
    const refresh = () => setCourse(localCourse());
    window.addEventListener(courseChanged, refresh);
    return () => window.removeEventListener(courseChanged, refresh);
  }, []);
  const needle = words(query);
  const querying = !!needle;
  useEffect(() => {
    if (!querying) return;
    let current = true;
    void loadBodies(catalog.articles).then(index => {
      if (current) setLoaded({ articles: catalog.articles, ...index });
    });
    return () => { current = false; };
  }, [catalog.articles, querying]);
  const indexed = useMemo(() => {
    const entries: Entry[] = [
      ...catalog.articles.filter(item=>!book?.index.aliases[item.id]&&!book?.pages.has(item.id)).filter(item => (showLearningPath || isReference(item)) && (scope === 'all' || isReference(item) === (scope === 'reference'))).map(item => ({
        group: isReference(item) ? 'learning:referenceView' : 'searchLessons',
        id: item.id, title: item.title, summary: item.summary, category: catalog.categories.find(category => category.id === item.category)?.title,
        to: '/learning/' + encodeURIComponent(item.id),
      })),
    ];
    const guide = entries.find(entry => entry.id === 'workshop-tool-guide');
    if (guide) {
      const toolsFor = (language: 'fa'|'en'|'zh') => course.tools.flatMap(tool =>
        [tool.name, tool.task, tool.input, tool.output].map(field => field[language])).join(' ');
      guide.body = {fa:toolsFor('fa'), en:toolsFor('en'), zh:toolsFor('zh')};
    }
    if (showLearningPath && scope !== 'reference') {
      const byId = new Map(entries.filter(e => e.to.startsWith('/learning/')).map(e => [e.id,e]));
      const intro = course.levels.flatMap(level=>level.lessons).find(item=>item.id==='llm-zero');
      for (const chapter of course.levels) {
        for (const lesson of chapter.lessons) {
          if (lesson.id === 'llm-zero') continue;
          const existing = byId.get(lesson.id);
          const title = lesson.title ?? existing?.title;
          if (!title) continue;
          const lines = [lesson.heading, ...(lesson.id==='agent-model-basics'
            ? [intro?.body,...Object.entries(course.messages).filter(([key])=>/^(Intro|ModelName)_/.test(key)).map(([,value])=>value)] : []), ...(lesson.practice?.steps ?? []), lesson.practice?.check, lesson.workshop, lesson.body, ...lesson.blocks.map(block => block.text)];
          const bodyFor = (language: 'fa'|'en'|'zh') => lines.map(line => line?.[language]).filter(Boolean).join('\n');
          const body = {fa:bodyFor('fa'), en:bodyFor('en'), zh:bodyFor('zh')};
          if (existing) existing.body = body;
          else entries.push({group:'searchLessons', id:lesson.id, title, body, category:chapter.title, to:'/learning/'+lesson.id});
        }
      }
    }
    if (scope === 'all') {
      entries.push(
        ...catalog.apps.map(app => ({ group: 'searchApps', id: app.id, title: both(app.name), summary: app.summary, to: '/app/' + app.id })),
        ...catalog.providers.map(provider => ({ group: 'services', id: provider.id, title: both(provider.name), summary: provider.notes, to: '/connections/api?provider=' + provider.id })),
        ...([
          ['workspace', 'ux:workspace', '/'], ['learning', 'nav:learning', '/learning'], ['prompts', 'prompts:title', '/prompts'],
          ['accounts', 'nav:accounts', '/accounts'], ['proxy', 'nav:proxy', '/connections/proxy'],
          ['models', 'ux:apiNotebook', '/connections/api'], ['terminal', 'nav:terminal', '/terminal'],
          ['settings', 'nav:settings', '/settings'], ['updates', 'ux:updatesTab', '/settings?section=updates'],
          ['support', 'ux:supportTab', '/settings?section=support'], ['workshop', 'workshop:title', '/workshop'],
        ] as const).filter(([id]) => showLearningPath || id !== 'learning').map(([id, key, to]) => ({
          group: 'searchPages', id,
          summary: id === 'updates' ? {fa:'دانلود آخرین نسخه پایدار وایب‌هاب',en:'Download latest stable VibeHub release',zh:'下载最新稳定版本'} : undefined,
          title: { fa: t(key, { lng: 'fa' }), en: t(key, { lng: 'en' }), zh: t(key, { lng: 'zh' }) }, to,
        })),
      );
    }
    return entries.map(entry => ({ ...entry, name: words(entry.id) + ' ' + flatten(entry.title), summaryText: flatten(entry.summary) + ' ' + flatten(entry.category), bodyText: flatten(entry.body) }));
  }, [catalog, course, scope, t, book, showLearningPath]);
  const articleBodies = loaded?.articles === catalog.articles ? loaded.values : undefined;
  if (!needle) return <>
    <p className="text-sm text-muted">{t('searchHint')}</p>
    {scope === 'all' && <nav className="flex flex-wrap gap-2" aria-label={t('searchPages')}>
      {indexed.filter(e=>e.group==='searchPages' && ['learning','prompts','accounts','models','updates'].includes(e.id)).map(e=>
        <Link key={e.id} to={e.to} onClick={onSelect} className="vh-button vh-button-secondary">{contentText(e.title,lang)}</Link>)}
    </nav>}
  </>;
  const terms = [...new Set(needle.split(/\s+/))];
  const matches = indexed.flatMap(entry => {
    const article = !book?.pages.has(entry.id)&&entry.to.startsWith('/learning/') ? articleBodies?.get(entry.id) : undefined;
    const bodyText = article ? article.normalized + ' ' + entry.bodyText : entry.bodyText;
    const score = terms.map(term => entry.name.includes(term) ? 10 : entry.summaryText.includes(term) ? 4 : bodyText.includes(term) ? 1 : 0);
    if (score.includes(0)) return [];
    return [{ entry, body: terms.some(term => entry.bodyText.includes(term)) ? entry.body : article?.text, score: score.reduce<number>((a, b) => a + b, 0) + (entry.name.includes(needle) ? 20 : 0) }];
  }).sort((a, b) => b.score - a.score);
  const groups = new Map<string, typeof matches>();
  for (const match of matches) {
    const group = groups.get(match.entry.group) ?? [];
    group.push(match);
    groups.set(match.entry.group, group);
  }
  const waiting = loaded?.articles !== catalog.articles;
  return <div className="vh-search-results">
    {waiting && <p role="status" className="text-sm text-muted">{t('common:loading')}</p>}
    {!waiting && loaded?.incomplete && <p role="status" className="text-sm text-warning">{t('searchBodyUnavailable')}</p>}
    {!waiting && !matches.length && <p role="status">{t('noResults')}</p>}
    {[...groups].map(([group, results]) => <section key={group} aria-label={t(group)}>
      <h3 className="vh-section-title">{t(group)}</h3>
      <ul>{results.map(({ entry, body }) => {
        const matchingLine = body && contentText(body, lang).split(/\n+/).find(line => terms.some(term => words(line).includes(term)));
        const excerpt = matchingLine?.trim().replace(/^[#>\s-]+/, '')
          .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').slice(0, 180);
        return <li key={entry.id}><Link className="vh-search-result" to={entry.to} onClick={onSelect}>
          <strong><bdi>{contentText(entry.title, lang)}</bdi></strong>
          {entry.category && <small>{contentText(entry.category, lang)}</small>}
          {(excerpt || entry.summary) && <span><bdi>{excerpt || (entry.summary && contentText(entry.summary, lang))}</bdi></span>}
        </Link></li>;
      })}</ul>
    </section>)}
  </div>;
}

export function SearchPage() {
  const { t } = useTranslation('ux');
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const scope: SearchScopeValue = params.get('scope') === 'learning' ? 'learning' : params.get('scope') === 'reference' ? 'reference' : 'all';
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
      <SearchScope value={scope} onChange={value => {
        const next = new URLSearchParams(params);
        if (value !== 'all') next.set('scope', value);
        else next.delete('scope');
        setParams(next, { replace: true });
      }} />
    </div>
    <SearchResults query={query} scope={scope} />
  </div>;
}
