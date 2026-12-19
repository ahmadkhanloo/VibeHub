import {CourseContext,courseText} from './CourseText';
import {getCoaching} from './coaching';
import {Studio} from './Studio';
import {Blocks} from './CoursePack';
import {courseChanged,localCourse,syncCourse} from './courseStore';
import './sessions.css';
import { useAiCourse } from './AiCourse';
import sessions from './sessions/index.json';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Link, useParams, useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Circle, RefreshCw } from 'lucide-react';
import { openUrl } from '@tauri-apps/plugin-opener';
import { groupArticles, normalizeSearch } from '@core';
import type { LearningArticle } from '@core';
import { articleBody } from '@/lib/catalog';
import { curriculum } from '@/lib/learning-curriculum';
import { Button, EmptyState, ErrorNotice, Input, PageHeader } from '@/components/ui';
import { MarkdownContent } from '@/components/MarkdownContent';
import { InstallCommand } from '@/components/InstallCommand';
import { helperCommands } from '@/lib/helper-commands';
import { NewsAndOffers } from '@/features/offers/Offers';
import { useCatalog } from '@/lib/catalog';
import { useLessonProgress } from '@/lib/progress';
import { useSettings } from '@/app/settings';
import { ipc } from '@/services/ipc';
import { articleLink, isReference, isReferenceCategory, learningView } from './sections';
import { contentLanguage, contentText } from '@/lib/content-language';
import { OpenCodeLesson } from './OpenCodeLesson';
import { LessonExample } from './LessonExample';
import { FileExtensions, WebLayers } from './WebLayers';
import { ModelCostPractice, PermissionPractice, PromptComparison, StoragePractice } from './WorkshopExercises';
import { ReviewPractice } from './ReviewPractice';
import { searchWorkshopTools, ToolGuide } from './ToolGuide';
import { LessonBrief } from './LessonBrief';
import { lessonPracticeFor, ContextPractice, SecurityPractice, FixPractice, SessionPractice, SafetyPractice, GitComparePractice, TreePractice, RecordPractice, AddressPractice } from './LessonPractices';
import { ProjectJourney, SoftwareTypes, ChatVsAssistant, RunMethods, EnvironmentMap, RuntimeRows, ClickPath, ServerMap, SetupFacts, McpMap, FailureHelp, LessonDiagram, ConnectionPaths, MaintenancePractice, GuidePoints } from './ConceptPanels';

const isProject=(id:string)=>id.startsWith('cards-session-');

function reviewedDate(value: string, lang: 'fa' | 'en') {
  const date = new Date(`${value.slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(+date) ? value : date.toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-US');
}

export function LearningPage({ embeddedArticleId }: { embeddedArticleId?: string }) {
  const { articleId: routeArticleId } = useParams();
  const articleId = embeddedArticleId ?? routeArticleId;
  const readerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (embeddedArticleId || !articleId) return;
    readerRef.current?.closest('.vh-main')?.scrollTo({ top: 0, behavior: 'instant' });
  }, [articleId, embeddedArticleId]);
  const { t, i18n } = useTranslation(['learning', 'common']);
  const lang = i18n.resolvedLanguage?.startsWith('fa') ? 'fa' : 'en';
  const contentLang = contentLanguage(i18n.resolvedLanguage);
  const text = (value: { fa: string; en: string }) => contentText(value, contentLang);
  const { articles: catalogArticles, categories, apps } = useCatalog();
  const fa = lang === 'fa';
  const [pack,update]=useState(localCourse);
  const [editing,setEditing]=useState(false);
  useEffect(()=>{
    const receive=()=>update(localCourse());
    window.addEventListener(courseChanged,receive);
    receive();
    void syncCourse(true).catch(()=>{});
    return ()=>window.removeEventListener(courseChanged,receive);
  },[]);
  const localized=useMemo(()=>courseText(pack,contentLang),[pack,contentLang]);
  const {Zero,Practice,ModelGuide,localGuides}=useAiCourse(localized);
  const coaching=getCoaching(localized.msg);
  const lessons=useMemo(()=>pack.levels.flatMap(l=>l.lessons),[pack]);
  const lesson=lessons.find(l=>l.id===articleId);
  const articles=useMemo<LearningArticle[]>(()=>{
    const extra:LearningArticle[]=lessons.flatMap(l=>{
      if(!l.title||!l.body)return [];
      const meta=sessions.find(x=>x.id===l.id);
      return [{...localGuides[0]!,id:l.id,title:l.title,summary:{fa:meta?.summary.fa??l.body.fa.slice(0,100),en:l.body.en.slice(0,100),zh:l.body.zh.slice(0,60)},body:l.body}];
    });
    return [...extra,...catalogArticles.filter(x=>!extra.some(g=>g.id===x.id)),localGuides[1]!];
  },[lessons,catalogArticles,localGuides]);
  const course=lessons.map(l=>l.id);
  const workshop=fa && !!lesson;
  const legacyExtras=!lesson || contentLang==='en';
  const numberOf = (id:string) => isProject(id) ? Number(id.slice(-1)) : course.filter(k=>!isProject(k)).indexOf(id)+(fa ? 0 : 1);
  const { settings } = useSettings();
  const { done, mark } = useLessonProgress();
  const [params, setParams] = useSearchParams();
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshed, setRefreshed] = useState(false);
  const [query, setQuery] = useState('');
  const categoryId = params.get('category') ?? 'all';
  const article = articles.find(item => item.id === articleId);
  const helperCommand = article ? helperCommands[article.id] : undefined;
  const view = learningView(params, article);
  const referenceArticle = !!article && isReference(article);
  // Bundled bodies stream on demand (they are not in the entry chunk); remote-feed
  // bodies arrive inline. One load per article + language.
  const [body, setBody] = useState<string | null>(null);
  useEffect(() => {
    if (lesson?.workshop && contentLang!=='en') { setBody(lesson.workshop[contentLang]); return; }
    if (lesson?.body) { setBody(lesson.body[contentLang]); return; }
    if (!article) { setBody(null); return; }
    let live = true;
    setBody(null); setError(null);
    void articleBody(article, contentLang)
      .then(text => { if (live) setBody(text || null); })
      .catch(cause => { if (live) setError(cause); });
    return () => { live = false; };
    // The article object identity changes on every catalog revision; the id is the stable key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article?.id, contentLang, lesson]);
  const listed = useMemo(() => articles.filter(item => isReference(item) === (view === 'reference') &&
    !(view === 'reference' && item.id === 'skill-creator')), [articles, view]);
  const groups = useMemo(() => {
    const needle = normalizeSearch(query).trim();
    const matches = needle ? listed.filter(item => normalizeSearch([item.id, text(item.title), text(item.summary)].join(' ')).includes(needle)) : listed;
    return groupArticles(matches, categories, { category: categoryId, query: '', lang });
  }, [listed, categories, categoryId, lang, contentLang, query]);
  const levels = pack.levels.map(level => ({
    ...level, items: level.lessons.flatMap(({id}) => articles.find(item => item.id === id) ?? []),
  }));
  const path = levels.flatMap(level => level.items);
  const skip = !done['llm-zero'] && (done['zero-skipped'] || done['zero-legacy']);
  const active = skip ? path.filter(x=>x.id !== 'llm-zero') : path;
  const completed = active.filter(item => done[item.id]).length;
  const nextLesson = active.find(item => !done[item.id]);
  const step = path.findIndex(item => item.id === articleId);
  const formatNumber = new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US');
  const showPath = view === 'guides' && categoryId === 'all' && !query.trim();
  const searchWorkshop = view === 'reference' && categoryId === 'all';
  const workshopMatches = searchWorkshop && query.trim() ? searchWorkshopTools(query) : [];
  const showWorkshopTools = searchWorkshop && (!query.trim() || workshopMatches.length > 0);
  const shelves = showPath ? groups.map(group => ({
    ...group, items: group.items.filter(item => !course.includes(item.id)),
  })).filter(group => group.items.length) : workshopMatches.length ? groups.map(group => ({
    ...group, items: group.items.filter(item => !workshopMatches.some(tool => tool.path.split('?')[0] === item.id)),
  })).filter(group => group.items.length) : groups;

  const refresh = async () => {
    setRefreshing(true); setError(null); setRefreshed(false);
    const courseRefresh=syncCourse().then(value=>{update(old=>value.version>old.version?value:old);return null},cause=>cause);
    try {
      await ipc.feedSync(settings.feedBaseUrl);
      setRefreshed(true);
      const failure=await courseRefresh;
      if(failure)setError(failure);
    }
    catch (cause) { setError(cause); }
    finally { setRefreshing(false); }
  };
  const fromApp = article?.appId ? apps.find(item => item.id === article.appId) : undefined;
  const categoryLink = (category: string) => {
    const query = new URLSearchParams();
    if (view === 'reference' || (category !== 'all' && isReferenceCategory(category))) query.set('view', view);
    if (category !== 'all') query.set('category', category);
    return query;
  };
  const back = <Link to={categoryId === 'all' && !referenceArticle ? '/learning' : `/learning?${categoryLink(categoryId)}`} className="inline-flex min-h-11 items-center text-sm text-primary hover:underline">{t(referenceArticle ? 'backReference' : 'back')}</Link>;

  if (article) {
    return <CourseContext.Provider value={localized}><div ref={readerRef} className={embeddedArticleId ? 'space-y-4' : 'mx-auto max-w-4xl space-y-5'}>
      {!embeddedArticleId && back}
      {!embeddedArticleId && step >= 0 && <p className="text-sm text-muted">{workshop ? (isProject(article.id)?'جلسهٔ پروژه '+formatNumber.format(numberOf(article.id))+' از ۶':article.id === 'llm-zero' ? 'جلسهٔ صفر · آشنایی با مدل‌های زبانی' : 'درس '+formatNumber.format(numberOf(article.id))+' از '+formatNumber.format(course.filter(k=>!isProject(k)).length-1)) : t('stepPosition', {
        step: formatNumber.format(step + 1), total: formatNumber.format(path.length),
      })}</p>}
      {!embeddedArticleId && step >= 0 && <details className="rounded-xl border border-border bg-surface px-4 py-2">
        <summary className="min-h-8 cursor-pointer font-semibold">{lang === 'fa' ? 'فهرست درس‌ها' : contentLang==='zh'?'课程目录':'Course lessons'}</summary>
        <ol className="vh-course-steps mt-2 sm:grid-cols-2">
          {path.map((lesson, index) => <li key={lesson.id}>
            <Link aria-current={lesson.id === article.id ? 'page' : undefined}
              className="vh-course-lesson-link" to={articleLink(lesson)}>
              <span aria-hidden="true">{workshop && isProject(lesson.id)?'◆':formatNumber.format(workshop?numberOf(lesson.id):index+1)}</span>{text(lesson.title)}
            </Link>
          </li>)}
        </ol>
      </details>}
      {embeddedArticleId ? <header><h2 className="text-xl font-bold">{text(article.title)}</h2><p className="text-sm text-muted">{text(article.summary)}</p></header> : <PageHeader title={text(article.title)} description={text(article.summary)} />}
      {!embeddedArticleId && legacyExtras && curriculum.includes(article.id) && <LessonBrief id={article.id} fa={lang === 'fa'} position={step < 0 ? curriculum.indexOf(article.id)+1 : step+1} total={step<0?curriculum.length:path.length}
        nextTitle={path[step + 1] ? text(path[step + 1]!.title) : undefined} />}
      {!embeddedArticleId && fromApp && <Link className="vh-link" to={`/app/${fromApp.id}?tab=guide`}>{t('appGuide', { name: fromApp.name })}</Link>}
      {embeddedArticleId && <Link className="vh-link" to={articleLink(article)}>{t('openReference')}</Link>}
      {embeddedArticleId === 'claude-code' && <div><Link className="vh-link" to="/learning/claude-code-handbook">{t('claudeHandbook')}</Link></div>}
      {error != null && <ErrorNotice error={error} />}
      <article lang={contentLang === 'fa' ? 'fa-IR' : contentLang === 'zh' ? 'zh-CN' : 'en-US'} dir={lang === 'fa' ? 'rtl' : 'ltr'} className="vh-article-reader rounded-xl border border-border bg-surface p-5 sm:p-7">
        {!workshop && article.id !== 'model-atlas' && body && lang === 'fa' && <LessonExample key={article.id} id={article.id} />}
        {helperCommand && <div className="vh-guide-install"><InstallCommand {...helperCommand} /></div>}
        {article.id === 'llm-zero' ? <Zero skipped={!!skip} completed={!!done[article.id]} onSkip={()=>mark('zero-skipped',true)} /> :
        article.id === 'model-atlas' ? <ModelGuide /> :
        legacyExtras && body && article.id === 'desktop-agent-basics' ? (
          <OpenCodeLesson source={body} fa={lang === 'fa'} onError={setError} />
        ) : body ? <MarkdownContent showContents={!workshop} source={body} onError={setError} /> : <p role="status" className="text-sm text-muted">{t('common:loading')}</p>}
        {legacyExtras && <>
        {body && article.id === 'web-building-blocks' && <WebLayers fa={lang === 'fa'} />}
        {body && article.id === 'files-and-projects' && <FileExtensions fa={lang === 'fa'} />}
        {body && article.id === 'prompt-basics' && <PromptComparison fa={lang === 'fa'} />}
        {body && article.id === 'safe-agent-use' && <PermissionPractice fa={lang === 'fa'} />}
        {body && article.id === 'safe-agent-use' && <SecurityPractice fa={lang === 'fa'} />}
        {body && article.id === 'model-cost-context' && <ModelCostPractice fa={lang === 'fa'} />}
        {body && article.id === 'model-cost-context' && <ContextPractice fa={lang === 'fa'} />}
        {body && article.id === 'files-and-projects' && <TreePractice fa={lang === 'fa'} />}
        {body && article.id === 'data-storage' && <RecordPractice fa={lang === 'fa'} />}
        {body && article.id === 'config-deploy' && <AddressPractice fa={lang === 'fa'} />}
        {body && article.id === 'data-storage' && <StoragePractice fa={lang === 'fa'} />}
        {body && article.id === 'code-review' && <ReviewPractice fa={lang === 'fa'} />}
        {body && lessonPracticeFor(article.id, lang === 'fa')}
        {body && article.id === 'prompt-basics' && <SessionPractice fa={lang === 'fa'} />}
        {body && article.id === 'debugging-with-agent' && <FixPractice fa={lang === 'fa'} />}
        {body && article.id === 'testing-basics' && <FixPractice fa={lang === 'fa'} />}
        {body && article.id === 'safe-agent-use' && <SafetyPractice fa={lang === 'fa'} />}
        {body && article.id === 'git-first-commit' && <GitComparePractice fa={lang === 'fa'} />}
        {body && article.id === 'git-agent-github' && <GitComparePractice fa={lang === 'fa'} />}
        {body && article.id === 'vibe-intro' && <SoftwareTypes fa={lang === 'fa'} />}
        {body && article.id === 'vibe-intro' && <LessonDiagram fa={lang === 'fa'} />}
        {body && article.id === 'agent-model-basics' && <ChatVsAssistant fa={lang === 'fa'} />}
        {body && article.id === 'first-project' && <ProjectJourney fa={lang === 'fa'} />}
        {body && article.id === 'first-project' && <RunMethods fa={lang === 'fa'} />}
        {body && article.id === 'desktop-agent-basics' && <EnvironmentMap fa={lang === 'fa'} />}
        {body && article.id === 'programming-basics' && <RuntimeRows fa={lang === 'fa'} />}
        {body && article.id === 'web-building-blocks' && <ClickPath fa={lang === 'fa'} />}
        {body && article.id === 'config-deploy' && <ServerMap fa={lang === 'fa'} />}
        {body && article.id === 'config-deploy' && <SetupFacts fa={lang === 'fa'} />}
        {body && article.id === 'external-model-api' && <SetupFacts fa={lang === 'fa'} />}
        {body && article.id === 'external-model-api' && <ConnectionPaths fa={lang === 'fa'} />}
        {body && (article.id === 'config-deploy' || article.id === 'release-basics') && <MaintenancePractice fa={lang === 'fa'} />}
        {body && article.id === 'design-basics' && <GuidePoints fa={lang === 'fa'} />}
        {body && article.id === 'skill-basics' && <McpMap fa={lang === 'fa'} />}
        {body && article.id === 'cli-basics' && <FailureHelp fa={lang === 'fa'} />}
        </>}
        {lesson?.workshop && contentLang==="en" && <section className="mt-6 border-t border-border pt-4">
          <h2>Interactive workshop</h2>
          <MarkdownContent source={lesson.workshop[contentLang]} sectionPrefix="workshop" showContents={false} onError={setError}/>
        </section>}
        {lesson && body && <Practice key={article.id} id={article.id} exercise={lesson?.blocks.find(b=>b.type==='prompt-coach')?.text[contentLang]} />}
        {lesson && <Blocks key={article.id+contentLang+pack.version} lesson={coaching[article.id]?{...lesson,blocks:lesson.blocks.filter((b,i,all)=>i!==all.findIndex(x=>x.type==='prompt-coach'))}:lesson} lang={contentLang}/>}
        <footer className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-muted">
          {!workshop && !lesson?.body && article.id !== 'model-atlas' && <><span>{t('reviewed')}: {reviewedDate(article.checkedAt, lang)}</span>
          <button type="button" className="text-primary hover:underline" onClick={() => void openUrl(article.sourceUrl).catch(setError)}>{t('source')}</button></>}
          {!referenceArticle && <button type="button" aria-pressed={!!done[article.id]} data-testid="lesson-done-toggle" className="inline-flex items-center gap-1.5 text-primary hover:underline" onClick={() => mark(article.id, !done[article.id])}>
            {done[article.id] ? <CheckCircle2 size={15} aria-hidden="true" /> : <Circle size={15} aria-hidden="true" />}
            {t(done[article.id] ? 'markedDone' : 'markDone')}
          </button>}
        </footer>
      </article>
      {!embeddedArticleId && step >= 0 && <nav aria-label={t('guidesView')} className="vh-learning-step-nav">
        {[
          { item: path[step - 1], label: 'previousLesson' },
          { item: path[step + 1], label: 'nextLesson' },
        ].map(({ item, label }) => item && <Link key={label} to={articleLink(item)} className="vh-learning-step-link">
          <span>{t(label)}</span>
          <strong>{text(item.title)}</strong>
        </Link>)}
      </nav>}
      {!!article.relatedIds?.some(id => articles.some(item => item.id === id && isReference(item) === referenceArticle)) && <section className="space-y-2" aria-label={t(referenceArticle ? 'relatedReferences' : 'related')}>
        <h2 className="font-bold">{t(referenceArticle ? 'relatedReferences' : 'related')}</h2>
        <div className="flex flex-wrap gap-2">{article.relatedIds.map(id => {
          const related = articles.find(item => item.id === id);
          return related && isReference(related) === referenceArticle ? <Link key={id} to={articleLink(related)} className="vh-learning-filter">{text(related.title)}</Link> : null;
        })}</div>
      </section>}
    </div></CourseContext.Provider>;
  }

  const row = (item: LearningArticle, stepNumber?: number) => {
    const doneButton = view === 'guides' && <button type="button" className="vh-learning-done" aria-pressed={!!done[item.id]} data-testid="lesson-done-toggle" aria-label={t(done[item.id] ? 'markNotDoneAria' : 'markDoneAria', { title: text(item.title) })} onClick={() => mark(item.id, !done[item.id])}>
      {done[item.id] ? <CheckCircle2 size={19} aria-hidden="true" /> : <Circle size={19} aria-hidden="true" />}
    </button>;
    return <div key={item.id} className={view === 'reference' ? 'vh-learning-row vh-learning-reference-row' : 'vh-learning-row'} data-testid="learning-row" data-article={item.id}>
      {stepNumber === undefined ? doneButton :
        <span className="vh-learning-step-number" aria-hidden="true">{formatNumber.format(fa?numberOf(item.id):stepNumber)}</span>}
      <Link to={categoryId === 'all' ? articleLink(item) : `/learning/${item.id}?${categoryLink(categoryId)}`} className="vh-learning-row-copy">
        <h3>{fa && isProject(item.id)?<><span className="lab-tag">جلسهٔ پروژه</span>{text(item.title).split(' · ')[1]??text(item.title)}</>:text(item.title)}{item.id === "llm-zero" && skip && (done["zero-skipped"] ? {fa:" · رد شده",en:" · Skipped",zh:" · 已跳过"}[contentLang] : {fa:" · تازه و اختیاری",en:" · New and optional",zh:" · 新增选修课"}[contentLang])}</h3><p>{text(item.summary)}</p>
      </Link>
      {stepNumber === undefined ? <BookOpen size={17} aria-hidden="true" /> : doneButton}
    </div>;
  };

  if (params.get('view') === 'workshop') return <Navigate replace to="/learning/desktop-agent-basics" />;
  return <div className="vh-learning-home space-y-5">
    <PageHeader title={t(view === 'guides' ? 'guidesView' : view === 'reference' ? 'referenceView' : 'newsView')} actions={view !== 'news' ?
      <Button size="sm" variant="ghost" loading={refreshing} onClick={() => void refresh()}><RefreshCw size={16} aria-hidden="true" />{t('refresh')}</Button>
    : undefined} />
    {view === 'news' ? <NewsAndOffers embedded /> : <>
    {refreshed && <p role="status" className="text-sm text-success">{t('refreshed')}</p>}
    {error != null && <ErrorNotice error={error} onRetry={() => void refresh()} />}
    {import.meta.env.DEV && showPath && <><button className="vh-link" aria-expanded={editing} onClick={()=>setEditing(!editing)}>VibeHub Studio</button>{editing&&<Studio pack={pack}/>}</>}
    {showPath && <Link className="vh-link" to="/learning/model-atlas?view=reference">{fa?'راهنمای آفلاین مدل‌های هوش مصنوعی':localized.msg('AiCourse_3')}</Link>}
    {showPath && path.length > 0 && <section className="vh-learning-progress" aria-labelledby="learning-progress-title">
      <div className="vh-learning-progress-copy">
        <h2 id="learning-progress-title">{t('pathProgress')}</h2>
        <p>{fa ? 'درس‌ها '+formatNumber.format(active.filter(x=>!isProject(x.id)&&done[x.id]).length)+' از '+formatNumber.format(active.filter(x=>!isProject(x.id)).length)+' · پروژه '+formatNumber.format(path.filter(x=>isProject(x.id)&&done[x.id]).length)+' از ۶' : t('pathProgressCount', { completed: formatNumber.format(completed), total: formatNumber.format(active.length) })}</p>
        <progress value={completed} max={active.length} aria-label={t('pathProgress')} />
      </div>
      {nextLesson ? <Link className="vh-button vh-button-secondary" to={articleLink(nextLesson)}>{t(completed ? 'continueLearning' : 'startLearning')}<span className="sr-only">: {text(nextLesson.title)}</span></Link> : <span className="text-sm text-success">{t('pathComplete')}</span>}
    </section>}
    <div className={view === 'reference' ? 'vh-learning-controls vh-learning-reference-controls' : 'vh-learning-controls'}>
      <label className="vh-learning-search"><span>{t('search')}</span><Input type="search" dir={i18n.dir()} value={query} onChange={event => setQuery(event.target.value)} placeholder={t('searchHint')} /></label>
      <label className="vh-learning-level"><span>{t(view === 'reference' ? 'referenceCategories' : 'categories')}</span>
        <select value={categoryId} onChange={event => setParams(categoryLink(event.target.value))}>
          <option value="all">{t(view === 'reference' ? 'allReferences' : 'all')}</option>
          {categories.filter(item => listed.some(article => article.category === item.id)).map(item => <option key={item.id} value={item.id}>{text(item.title)}</option>)}
        </select>
      </label>
    </div>
      {showPath && path.length ? <section className="vh-learning-results" aria-label={t('guidesView')}>
        {levels.filter(level => level.items.length).map(level => <section key={level.id} className="vh-learning-group" aria-labelledby={`learning-${level.id}`}>
          <header className="vh-learning-level-heading">
            <h2 id={`learning-${level.id}`}>{level.title[contentLang]}</h2>
          </header>
          <ol start={path.findIndex(item => item.id === level.items[0]?.id) + 1}>
            {level.items.map(item => <li key={item.id}>{row(item, path.indexOf(item) + 1)}</li>)}
          </ol>
        </section>)}
      </section> : null}
      {shelves.length || showWorkshopTools ? <div className="vh-learning-results">
      {showPath && <h2 className="vh-learning-supplementary">{t('supplementary')}</h2>}
      {showWorkshopTools && <ToolGuide fa={lang === 'fa'} query={query} />}
      {shelves.map(group => <section key={group.category.id} className="vh-learning-group" aria-label={text(group.category.title)}>
        {categoryId === 'all' && <h2>{text(group.category.title)}</h2>}
        <div>{group.items.map(item => row(item))}</div>
      </section>)}
    </div> : (!showPath || !path.length) && <EmptyState title={t('empty')} sub={t('emptyHint')} />}
    </>}
  </div>;
}
