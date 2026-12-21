import {useReader} from './readerStore';
import {BookBody} from './BookBody';
import {AgentSteps} from './AgentSteps';
import {IntroGuide} from './IntroGuide';
import {CourseContext,courseText,type CourseText} from './CourseText';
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
import { groupArticles } from '@core';
import type { LearningArticle } from '@core';
import { articleBody } from '@/lib/catalog';
import { curriculum } from '@/lib/learning-curriculum';
import { Button, EmptyState, ErrorNotice, PageHeader } from '@/components/ui';
import { MarkdownContent } from '@/components/MarkdownContent';
import { InstallCommand } from '@/components/InstallCommand';
import { helperCommands } from '@/lib/helper-commands';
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
import { ToolGuide, Lab } from './ToolGuide';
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
  const requested = embeddedArticleId ?? routeArticleId;
  const readerRef = useRef<HTMLDivElement>(null);
  const exerciseRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (embeddedArticleId || !requested) return;
    readerRef.current?.closest('.vh-main')?.scrollTo({ top: 0, behavior: 'instant' });
  }, [requested, embeddedArticleId]);
  const { t, i18n } = useTranslation(['learning', 'common', 'prompts']);
  const lang = i18n.resolvedLanguage?.startsWith('fa') ? 'fa' : 'en';
  const contentLang = contentLanguage(i18n.resolvedLanguage);
  const text = (value: { fa: string; en: string }) => contentText(value, contentLang);
  const { articles: catalogArticles, categories, apps } = useCatalog();
  const fa = lang === 'fa';
  const [basePack,update]=useState(localCourse);
  const book=useReader(contentLang);
  const pack=useMemo(()=>book?{...basePack,levels:book.levels}:basePack,[book,basePack]);
  const [editing,setEditing]=useState(false);
  useEffect(()=>{
    const receive=()=>update(localCourse());
    window.addEventListener(courseChanged,receive);
    receive();
    void syncCourse(true).catch(()=>{});
    return ()=>window.removeEventListener(courseChanged,receive);
  },[]);
  const localized=useMemo(()=>courseText(pack,contentLang),[pack,contentLang]);
  const {Practice,localGuides}=useAiCourse(localized);
  const coaching=getCoaching(localized.msg);
  const allLessons=useMemo(()=>pack.levels.flatMap(l=>l.lessons),[pack]);
  // Older packs store the model example as a standalone introductory lesson.
  const intro=allLessons.find(l=>l.id==='llm-zero');
  const lessons=useMemo(()=>allLessons.filter(l=>l.id!=='llm-zero'),[allLessons]);
  const owners=useMemo(()=>new Map(lessons.flatMap(l=>(l.includes??[]).map(key=>[key,l.id] as const))),[lessons]);
  const articleId=requested && !embeddedArticleId ? book?.index.aliases[requested]??owners.get(requested)??requested : requested;
  const page=articleId?book?.pages.get(articleId):undefined;
  const label=(index:number)=>localized.msg('Path_'+index);
  const lesson=lessons.find(l=>l.id===articleId);
  const briefId=requested&&owners.has(requested)?requested:articleId;
  const topics=lesson?.includes??[];
  const articles=useMemo<LearningArticle[]>(()=>{
    const extra:LearningArticle[]=lessons.flatMap(l=>{
      if(!l.title||!l.body)return [];
      const meta=sessions.find(x=>x.id===l.id);
      const info=book?.pages.get(l.id);
      if(info)return [{...localGuides[0]!,category:catalogArticles.find(item=>item.id===l.id)?.category??'start',kind:'guide' as const,id:l.id,title:l.title,summary:{fa:info.summary,en:info.summary,zh:info.summary},body:l.body}];
      return [{...localGuides[0]!,id:l.id,title:l.title,summary:{fa:meta?.summary.fa??l.body.fa.slice(0,100),en:l.body.en.slice(0,100),zh:l.body.zh.slice(0,60)},body:l.body}];
    });
    return [...extra,...catalogArticles.filter(x=>x.id!=='llm-zero'&&!extra.some(g=>g.id===x.id))].map(item=>{
      const title=lessons.find(l=>l.id===item.id)?.heading;
      return title?{...item,title}:item;
    });
  },[lessons,catalogArticles,localGuides,book]);
  const course=lessons.filter(l=>!owners.has(l.id)).map(l=>l.id);
  const workshop=fa && !!lesson;
  const legacyExtras=!lesson || (!book && contentLang==='en');
  const { settings } = useSettings();
  const { done: history, mark: saveProgress } = useLessonProgress();
  const [seen,setSeen]=useState<Record<string,number>>(()=>{
    try{return JSON.parse(localStorage.getItem('vh.reader.revisions')||'{}')??{}}catch{return {}}
  });
  const [legacy]=useState<Record<string,boolean>>(()=>{
    try{
      const stored=localStorage.getItem('vh.reader.legacy');
      return stored?JSON.parse(stored)??{}:history;
    }catch{return history}
  });
  useEffect(()=>{
    if(book)try{localStorage.setItem('vh.reader.legacy',JSON.stringify(legacy))}catch{/* session only */}
  },[book,legacy]);
  const done={...history};
  const revision=(id:string)=>book?.index.revisions[id]??1;
  if(book)for(const [id,previous] of Object.entries(book.index.credit)){
    if(seen[id]===undefined&&previous.some(old=>legacy[old]))done[id]=true;
  }
  const changed=(id:string)=>book?.pages.has(id)&&done[id]&&(seen[id]??0)<revision(id)
    ? <small className="vh-book-update">{book.locale.updated}</small>:null;
  const merged=new Map<string,string[]>();
  for(const entry of lessons){
    const parts=entry.includes?.filter(key=>lessons.some(l=>l.id===key))??[];
    if(!parts.length)continue;
    merged.set(entry.id,parts);
    done[entry.id]=!!history[entry.id]&&parts.every(key=>history[key]);
  }
  function remember(key:string){
    const next={...seen,[key]:revision(key)};
    setSeen(next);
    try{localStorage.setItem('vh.reader.revisions',JSON.stringify(next))}catch{/* session only */}
  }
  function mark(key:string,value:boolean){
    if(book?.pages.has(key))remember(key);
    saveProgress(key,value,merged.get(key));
  }
  const [params, setParams] = useSearchParams();
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshed, setRefreshed] = useState(false);
  const categoryId = params.get('category') ?? 'all';
  const article = articles.find(item => item.id === articleId);
  const helperCommand = article ? helperCommands[article.id] : undefined;
  const view = learningView(params, article);
  const pathHidden = !settings.showLearningPath && !embeddedArticleId &&
    (requested ? !article || !isReference(article) || !!lesson : view !== 'reference');
  const selected=params.get('track');
  const track=view==='guides' && (selected==='cards'||selected==='modeling') ? selected : null;
  const modeling=track==='modeling';
  const pathLink=(item:LearningArticle)=>track && !isReference(item)
    ? articleLink(item)+'?track='+track : articleLink(item);
  function toggleProject(key:string){
    const next=new URLSearchParams(params);
    if(track===key)next.delete('track');
    else next.set('track',key);
    setParams(next);
  }
  const referenceArticle = !!article && isReference(article);
  // Bundled bodies stream on demand (they are not in the entry chunk); remote-feed
  // bodies arrive inline. One load per article + language.
  const [body, setBody] = useState<string | null>(null);
  useEffect(() => {
    if (pathHidden) return;
    if (lesson?.workshop && (contentLang!=='en'||lesson.id==='vibe-intro')) { setBody(lesson.workshop[contentLang]); return; }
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
  }, [article?.id, contentLang, lesson, pathHidden]);
  const listed = useMemo(() => articles.filter(item => !book?.index.aliases[item.id] && !owners.has(item.id) &&
    isReference(item) === (view === 'reference') &&
    !(view === 'reference' && item.id === 'skill-creator')), [articles, view, owners,book]);
  const groups = useMemo(() => groupArticles(listed, categories, {category:categoryId,query:'',lang}),
    [listed,categories,categoryId,lang]);
  const { levels, sequence } = useMemo(() => {
    const byId = new Map(articles.map(item => [item.id, item]));
    const levels = pack.levels.map(level => ({
        ...level, items: level.lessons.filter(l=>!owners.has(l.id)).flatMap(({id})=>byId.get(id)??[]),
      }));
    return { levels, sequence: levels.flatMap(level => level.items) };
  }, [pack, articles, owners]);
  // Placeholder sessions keep their chapter number but cannot be completed or opened.
  const position=(item:LearningArticle)=>book?.pages.get(item.id)?.position??sequence.indexOf(item)+1;
  const path=modeling ? sequence.filter(item=>!isProject(item.id)) : sequence;
  const { active, completed, nextLesson, step } = courseProgress(path, done, articleId);
  const formatNumber = new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US');
  const showPath = view === 'guides' && categoryId === 'all';
  const shelves = showPath ? groups.map(group => ({
    ...group, items: group.items.filter(item => !course.includes(item.id)),
  })).filter(group => group.items.length) : groups;

  const refresh = async () => {
    setRefreshing(true); setError(null); setRefreshed(false);
    const courseRefresh=syncCourse().then(value=>{update(old=>value.version>old.version?value:old);return null},cause=>cause);
    try {
      await ipc.feedSync(settings.feedBaseUrl);
      const failure=await courseRefresh;
      if(failure)throw failure;
      setRefreshed(true);
    }
    catch (cause) { setError(cause); }
    finally { setRefreshing(false); }
  };
  const fromApp = article?.appId ? apps.find(item => item.id === article.appId) : undefined;
  const categoryLink = (category: string) => {
    const query = new URLSearchParams();
    if(track)query.set('track',track);
    if (view === 'reference' || (category !== 'all' && isReferenceCategory(category))) query.set('view', view);
    if (category !== 'all') query.set('category', category);
    return query;
  };
  const back = <Link to={categoryId === 'all' && !referenceArticle ? (track?'/learning?track='+track:'/learning') : `/learning?${categoryLink(categoryId)}`} className="inline-flex min-h-11 items-center text-sm text-primary hover:underline">{t(referenceArticle ? 'backReference' : 'back')}</Link>;

  // Introduce file and terminal basics before the exercise that needs them.
  function renderTopics(before:boolean){
    return topics.map(key=>{
      if(before!==['getting-started','files-and-projects','cli-basics'].includes(key))return null;
      const target=articles.find(item=>item.id===key);
      if(!target)return null;
      return <LessonPart key={key+contentLang+pack.version} article={target} title={text(target.title)}
        selected={requested===key} completed={!!history[key]} course={localized}/>;
    });
  }

  if (pathHidden) return <div className="space-y-5">
    <PageHeader title={t('guidesView')} />
    <EmptyState title={t('prompts:learningHidden')} sub={t('prompts:learningHiddenHint')}
      action={<Link className="vh-button vh-button-primary" to="/settings?section=appearance">{t('prompts:openSettings')}</Link>} />
  </div>;
  if (!book && requested==='llm-zero') return <Navigate replace to="/learning/agent-model-basics"/>;
  if (article) {
    return <CourseContext.Provider value={localized}><div ref={readerRef} className={embeddedArticleId ? 'space-y-4' : 'vh-lesson-page space-y-5'}>
      {!embeddedArticleId && back}
      {!embeddedArticleId && step >= 0 && page && isProject(article.id) && <p className="text-sm text-muted">{label(1)} · {formatNumber.format(page.position)}</p>}
      {!embeddedArticleId && step >= 0 && !(page&&isProject(article.id)) && <p className="text-sm text-muted">{t('stepPosition', {
        step: formatNumber.format(position(article)), total: formatNumber.format(book?.total??sequence.length),
      })}</p>}
      {!embeddedArticleId && step >= 0 && <details className="rounded-xl border border-border bg-surface px-4 py-2">
        <summary className="min-h-8 cursor-pointer font-semibold">{lang === 'fa' ? 'فهرست درس‌ها' : contentLang==='zh'?'课程目录':'Course lessons'}</summary>
        <ol className="vh-course-steps mt-2 sm:grid-cols-2">
          {path.map((lesson) => <li key={lesson.id}>
            <Link aria-current={lesson.id === article.id ? 'page' : undefined}
              className="vh-course-lesson-link" to={pathLink(lesson)}>
              <span aria-hidden="true">{(book&&isProject(lesson.id)?label(1)+' · ':'')+formatNumber.format(position(lesson))}</span>{text(lesson.title)}
            </Link>
          </li>)}
        </ol>
      </details>}
      {embeddedArticleId ? <header><h2 className="text-xl font-bold">{text(article.title)}</h2><p className="text-sm text-muted">{text(article.summary)}</p></header> : <PageHeader title={text(article.title)} description={text(article.summary)} />}
      {!embeddedArticleId && !book && contentLang!=='zh' && briefId && (legacyExtras || owners.has(briefId)) && curriculum.includes(briefId) && <LessonBrief key={briefId} id={briefId} fa={lang === 'fa'} position={step < 0 ? curriculum.indexOf(article.id)+1 : step+1} total={step<0?curriculum.length:path.length}
        nextTitle={path[step + 1] ? text(path[step + 1]!.title) : undefined} />}
      {!embeddedArticleId && fromApp && <Link className="vh-link" to={`/app/${fromApp.id}?tab=guide`}>{t('appGuide', { name: fromApp.name })}</Link>}
      {embeddedArticleId && <Link className="vh-link" to={articleLink(article)}>{t('openReference')}</Link>}
      {embeddedArticleId === 'claude-code' && <div><Link className="vh-link" to="/learning/claude-code-handbook">{t('claudeHandbook')}</Link></div>}
      {lesson?.practice && <button className="vh-link" type="button" onClick={()=>{
        exerciseRef.current?.scrollIntoView({block:'start'});
      }}>{label(5)}</button>}
      {lesson?.related && <section className="flex flex-wrap items-center gap-2">
        <strong>{label(11)}</strong>
        {lesson.related.map(key=>{
          const target=articles.find(item=>item.id===key);
          return target&&<Link className="vh-learning-filter" key={key} to={pathLink(target)}>{text(target.title)}</Link>;
        })}
      </section>}
      {error != null && <ErrorNotice error={error} />}
      <article lang={contentLang === 'fa' ? 'fa-IR' : contentLang === 'zh' ? 'zh-CN' : 'en-US'} dir={lang === 'fa' ? 'rtl' : 'ltr'} className="vh-article-reader rounded-xl border border-border bg-surface">
        {book && page ? <BookBody key={article.id+contentLang+book.index.version} edition={book} body={page.body} onError={setError}/> : <>
        {!workshop && article.id !== 'workshop-tool-guide' && body && lang === 'fa' && <LessonExample key={'LessonExample-'+article.id} id={article.id} />}
        {merged.has(article.id) && history[article.id] && !done[article.id] &&
          <p className="text-sm text-muted">✓ {label(14)} · {text(catalogArticles.find(a=>a.id===article.id)?.title??article.title)}</p>}
        {renderTopics(true)}
        {helperCommand && <div className="vh-guide-install"><InstallCommand {...helperCommand} /></div>}
        {article.id === 'agent-model-basics' && intro?.body && <div className="vh-introduction">
          <MarkdownContent source={intro.body[contentLang]} showContents={false} onError={setError}/>
          <details><summary className="cursor-pointer font-semibold">{localized.msg('Intro_1')}</summary><IntroGuide/></details>
        </div>}
        {article.id === 'workshop-tool-guide' ? <>
          <ToolGuide course={localized} articles={articles}/>
          <details><summary>{localized.msg('Lab_23')}</summary>
            {body && <MarkdownContent source={body} onError={setError}/>}
          </details>
        </> :
        legacyExtras && body && article.id === 'desktop-agent-basics' ? (
          <OpenCodeLesson source={body} fa={lang === 'fa'} onError={setError} />
        ) : body ? <MarkdownContent showContents={!workshop} source={body} onError={setError} /> : <p role="status" className="text-sm text-muted">{t('common:loading')}</p>}
        {legacyExtras && body && <ArticleActivities key={'ArticleActivities-'+article.id} id={article.id} fa={fa} />}
        {lesson?.workshop && lesson.id!=="vibe-intro" && contentLang==="en" && <section className="mt-6 border-t border-border pt-4">
          <h2>Interactive workshop</h2>
          <MarkdownContent source={lesson.workshop[contentLang]} sectionPrefix="workshop" showContents={false} onError={setError}/>
        </section>}
        {renderTopics(false)}
        {lesson && <ToolGuide key={'ToolGuide-'+article.id} course={localized} articles={articles} id={lesson.id}/>}
        {lesson && <Lab key={'Lab-'+lesson.id} course={localized} id={lesson.id}/>}
        {lesson?.practice && <div ref={exerciseRef} key={'steps-'+lesson.id+contentLang+pack.version}>
          <AgentSteps chatOnly={lesson.id==='vibe-intro'} practice={lesson.practice} course={localized}/>
        </div>}
        {lesson && body && <Practice key={'Practice-'+article.id} id={article.id} exercise={lesson?.blocks.find(b=>b.type==='prompt-coach')?.text[contentLang]} />}
        {lesson && <Blocks key={'blocks-'+article.id+contentLang+pack.version} lesson={coaching[article.id]?{...lesson,blocks:lesson.blocks.filter((b,i,all)=>i!==all.findIndex(x=>x.type==='prompt-coach'))}:lesson} lang={contentLang}/>}
        </>}
        {changed(article.id)&&<button type="button" className="vh-link" onClick={()=>{saveProgress(article.id,true);remember(article.id)}}>{changed(article.id)} · {t('markedDone')}</button>}
        <footer className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-muted">
          {!workshop && !lesson?.body && <><span>{t('reviewed')}: {reviewedDate(article.checkedAt, lang)}</span>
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
        ].map(({ item, label }) => item && <Link key={label} to={pathLink(item)} className="vh-learning-step-link">
          <span>{t(label)}</span>
          <strong>{text(item.title)}</strong>
        </Link>)}
      </nav>}
      {!page && !!article.relatedIds?.some(id => !owners.has(id) && articles.some(item => item.id === id && isReference(item) === referenceArticle)) && <section className="space-y-2" aria-label={t(referenceArticle ? 'relatedReferences' : 'related')}>
        <h2 className="font-bold">{t(referenceArticle ? 'relatedReferences' : 'related')}</h2>
        <div className="flex flex-wrap gap-2">{article.relatedIds.map(id => {
          const related = articles.find(item => item.id === id);
          return !owners.has(id) && related && isReference(related) === referenceArticle ? <Link key={id} to={pathLink(related)} className="vh-learning-filter">{text(related.title)}</Link> : null;
        })}</div>
      </section>}
    </div></CourseContext.Provider>;
  }

  const row = (item: LearningArticle, stepNumber?: number) => {
    const doneButton = view === 'guides' && <button type="button" className="vh-learning-done" aria-pressed={!!done[item.id]} data-testid="lesson-done-toggle" aria-label={t(done[item.id] ? 'markNotDoneAria' : 'markDoneAria', { title: text(item.title) })} onClick={() => mark(item.id, !done[item.id])}>
      {done[item.id] ? <CheckCircle2 size={19} aria-hidden="true" /> : <Circle size={19} aria-hidden="true" />}
    </button>;
    return <div key={item.id} className={view === 'reference' ? 'vh-learning-row vh-learning-reference-row' : 'vh-learning-row'} data-project={isProject(item.id)?"cards":undefined} data-testid="learning-row" data-article={item.id}>
      {stepNumber === undefined ? doneButton :
        <span className="vh-learning-step-number" aria-hidden="true">{formatNumber.format(stepNumber)}</span>}
      <Link to={categoryId === 'all' ? pathLink(item) : `/learning/${item.id}?${categoryLink(categoryId)}`} className="vh-learning-row-copy">
        <h3>{isProject(item.id)?<><span className="lab-tag">{label(1)}</span>{text(item.title).split(' · ').at(-1)}</>:text(item.title)}{changed(item.id)}</h3><p>{text(item.summary)}</p>
      </Link>
      {stepNumber === undefined ? <BookOpen size={17} aria-hidden="true" /> : doneButton}
    </div>;
  };

  const modelingRow=(id:string,number:number)=><div key={id} className="vh-learning-row" data-project="modeling">
    <span className="vh-learning-step-number">{formatNumber.format(number)}</span>
    <div className="vh-learning-row-copy"><h3><span className="lab-tag">{label(2)}</span><span>{label(3)}</span></h3></div>
  </div>;

  if (params.get('view') === 'offers' || (params.get('view') === 'news' && params.has('offer'))) {
    return <Navigate replace to="/learning" />;
  }
  if (params.get('view') === 'workshop') return <Navigate replace to="/learning/desktop-agent-basics" />;
  return <div className="vh-learning-home space-y-5">
    <PageHeader title={t(view === 'reference' ? 'referenceView' : 'guidesView')} actions={
      <Button size="sm" variant="primary" loading={refreshing} onClick={() => void refresh()}><RefreshCw size={16} aria-hidden="true" />{t('refresh')}</Button>
    } />
    {refreshed && <p role="status" className="text-sm text-success">{t('refreshed')}</p>}
    {error != null && <ErrorNotice error={error} onRetry={() => void refresh()} />}
    {import.meta.env.DEV && params.get('studio')==='1' && showPath && <><button className="vh-link" aria-expanded={editing} onClick={()=>setEditing(!editing)}>VibeHub Studio</button>{editing&&<>
        <button type="button" className="vh-link" onClick={()=>{
          if(book)sessionStorage.setItem('vh.studio.source','course.json');
          else sessionStorage.removeItem('vh.studio.source');
          window.location.reload();
        }}>{book?'course.json':'book/index.json'}</button>
        <Studio pack={basePack}/></>}</>}
    {showPath && path.length > 0 && <section className="vh-learning-progress" aria-labelledby="learning-progress-title">
      <div className="vh-learning-progress-copy">
        <h2 id="learning-progress-title">{t('pathProgress')}</h2>
        <p>{t('pathProgressCount', { completed: formatNumber.format(completed), total: formatNumber.format(active.length) })}</p>
        <progress value={completed} max={active.length} aria-label={t('pathProgress')} />
      </div>
      {nextLesson ? <Link className="vh-button vh-button-secondary" to={pathLink(nextLesson)}>{t(completed ? 'continueLearning' : 'startLearning')}<span className="sr-only">: {text(nextLesson.title)}</span></Link> : <span className="text-sm text-success">{t('pathComplete')}</span>}
    </section>}
    <div className="flex flex-wrap items-end justify-between gap-3">
      {book && showPath && <small className="text-muted">v{book.index.version}</small>}
      {view==='guides' && <div role="group" aria-label={label(0)} className="flex flex-wrap gap-2" data-testid="course-tabs">
        {(['cards','modeling'] as const).map((key,i)=><Button key={key} aria-pressed={track===key}
          className="vh-project-filter" data-project-filter={key} onClick={()=>toggleProject(key)}>
          <span aria-hidden="true"/>{label(i+1)}
        </Button>)}
      </div>}
      <label className="vh-learning-level max-w-sm"><span>{t(view === 'reference' ? 'referenceCategories' : 'categories')}</span>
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
          <ol start={sequence.findIndex(item => item.id === level.items[0]?.id) + 1}>
            {level.items.map(item => <li key={item.id}>{(!modeling || !isProject(item.id)) && row(item, position(item))}
              {track!=='cards' && isProject(item.id) && modelingRow(item.id,position(item))}
            </li>)}
          </ol>
        </section>)}
      </section> : null}

      {shelves.length ? <div className="vh-learning-results">

      {shelves.map(group => <section key={group.category.id} className="vh-learning-group" aria-label={text(group.category.title)}>
        {categoryId === 'all' && <h2>{text(group.category.title)}</h2>}
        <div>{group.items.map(item => isProject(item.id)?<div key={item.id}>
          {!modeling && row(item)}
          {track!=='cards' && modelingRow(item.id,position(item))}
        </div>:row(item))}</div>
      </section>)}
    </div> : (!showPath || !path.length) && <EmptyState title={t('empty')} sub={t('emptyHint')} />}
  </div>;
}

type PracticeMap = Record<string, Array<React.ComponentType<{ fa: boolean }>>>;
const introductoryActivities: PracticeMap = {
  'web-building-blocks': [WebLayers],
  'files-and-projects': [FileExtensions, TreePractice],
  'prompt-basics': [PromptComparison],
  'safe-agent-use': [PermissionPractice, SecurityPractice],
  'model-cost-context': [ModelCostPractice, ContextPractice],
  'data-storage': [RecordPractice, StoragePractice],
  'config-deploy': [AddressPractice],
  'code-review': [ReviewPractice],
};
const followupActivities: PracticeMap = {
  'prompt-basics': [SessionPractice],

  'testing-basics': [FixPractice],
  'safe-agent-use': [SafetyPractice],
  'git-first-commit': [GitComparePractice],

  'vibe-intro': [SoftwareTypes, LessonDiagram],
  'agent-model-basics': [ChatVsAssistant],
  'first-project': [ProjectJourney, RunMethods],
  'desktop-agent-basics': [EnvironmentMap],
  'programming-basics': [RuntimeRows],
  'web-building-blocks': [ClickPath],
  'config-deploy': [ServerMap, SetupFacts],
  'external-model-api': [ConnectionPaths],
  'release-basics': [MaintenancePractice],
  'design-basics': [GuidePoints],
  'skill-basics': [McpMap],
  'cli-basics': [FailureHelp],
};

function ArticleActivities({ id, fa }: { id: string; fa: boolean }) {
  return <>
    {introductoryActivities[id]?.map((Activity, index) => <Activity key={index} fa={fa} />)}
    {lessonPracticeFor(id, fa)}
    {followupActivities[id]?.map((Activity, index) => <Activity key={index} fa={fa} />)}
  </>;
}


function courseProgress(path: LearningArticle[], done: Record<string, boolean>, articleId?: string) {
  const active = path;
  return {
    active,
    completed: active.filter(item => done[item.id]).length,
    nextLesson: active.find(item => !done[item.id]),
    step: path.findIndex(item => item.id === articleId),
  };
}


// Keep older links useful without mounting another reader or its progress controls.
function LessonPart({article,title,selected,completed,course}:{
  article:LearningArticle;title:string;selected:boolean;completed:boolean;course:CourseText;
}){
  const [expanded,setExpanded]=useState(selected);
  const [source,setSource]=useState('');
  const [error,setError]=useState<unknown>();
  const ref=useRef<HTMLDetailsElement>(null);
  const {lang,pack}=course;
  const entry=pack.levels.flatMap(level=>level.lessons).find(item=>item.id===article.id);
  const {Practice}=useAiCourse(course);
  useEffect(()=>{
    if(selected){
      setExpanded(true);
      const frame=requestAnimationFrame(()=>ref.current?.scrollIntoView({block:'start'}));
      return ()=>cancelAnimationFrame(frame);
    }
  },[selected,source]);
  useEffect(()=>{
    if(!expanded||source)return;
    const inline=(entry?.workshop??entry?.body)?.[lang];
    if(inline){setSource(inline);return}
    let live=true;
    void articleBody(article,lang).then(body=>{if(live)setSource(body??'')}).catch(e=>{if(live)setError(e)});
    return ()=>{live=false};
  },[expanded,source,entry,article,lang]);
  return <details ref={ref} open={expanded} onToggle={event=>setExpanded(event.currentTarget.open)}
    className="my-3 rounded-xl border border-border p-3" data-topic={article.id}>
    <summary className="cursor-pointer font-semibold">{title} {completed && <small>✓ {course.msg('Path_14')}</small>}</summary>
    {error!=null && <ErrorNotice error={error}/>}
    {source && <>
      {!entry&&lang==='fa'&&<LessonExample id={article.id}/> }
      <MarkdownContent source={source} sectionPrefix={article.id} showContents={false} onError={setError}/>
      {lang!=='zh'&&<ArticleActivities id={article.id} fa={lang==='fa'}/>}
      {entry&&<>
        <ToolGuide course={course} articles={[article]} id={article.id}/>
        <Practice id={entry.id} exercise={entry.blocks.find(b=>b.type==='prompt-coach')?.text[lang]}/>
        <Blocks lesson={{...entry,blocks:entry.blocks.filter(b=>b.type!=='prompt-coach')}} lang={lang}/>
      </>}
    </>}
  </details>;
}
