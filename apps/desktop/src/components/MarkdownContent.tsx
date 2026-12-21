import {Sketch} from '../features/learning/Sketch';
import {SessionPart} from '../features/learning/SessionPart';
import { createContext, useContext, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './MarkdownContent.css';
import { openUrl } from '@tauri-apps/plugin-opener';
import { useTranslation } from 'react-i18next';
import screenshots from '../lib/tutorial-screenshots.json';
import { RunTerminalButton } from './RunTerminalButton';
import { CopyButton } from './ui';
import { CourseFigure } from '../features/learning/CourseFigure';

const CodeBlockContext = createContext(false);

function CopyableCode({ children, className }: { children: React.ReactNode; className?: string }) {
  const inBlock = useContext(CodeBlockContext);
  const value = typeof children === 'string' ? children : Array.isArray(children) ? children.join('') : '';
  const prose = !inBlock && /[\u0590-\u08ff]/u.test(value);
  return <><code dir={prose ? 'rtl' : 'ltr'} className={className} style={{ unicodeBidi: 'isolate' }}>{children}</code>{!inBlock && value && <CopyButton text={value} />}</>;
}

function TutorialImage({ asset, alt, onError, credits }: { credits:boolean; asset: string; alt: string; onError: (error: unknown) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const { i18n } = useTranslation();
  const fa = i18n.resolvedLanguage?.startsWith('fa');
  const zh = i18n.resolvedLanguage?.startsWith('zh');
  const metadata = screenshots.find(item => item.file === asset);
  if (!metadata) return null;
  const src = `${import.meta.env.BASE_URL}tutorials/${asset}`;
  const diagram = metadata.kind === 'diagram';
  const label = zh ? '放大：' + alt : fa ? `بزرگ‌نمایی: ${alt}` : `Enlarge: ${alt}`;
  return <figure className="vh-lesson-figure">
    {failed ? <p role="status" className="text-sm text-muted">{fa ? 'تصویر در دسترس نیست؛ توضیح و منبع را در زیر ببینید.' : 'Image unavailable; see the description and source below.'}</p> :
      <button type="button" className="vh-lesson-image-button cursor-zoom-in rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" aria-label={label} onClick={() => dialog.current?.showModal()}>
        <img src={src} alt={alt} width={metadata.width} height={metadata.height} loading="lazy" decoding="async" onError={() => setFailed(true)} className="vh-lesson-image" />
      </button>}
    <figcaption className="space-y-1 text-sm leading-6 text-muted">
      <span className="block">{alt}</span>
      {credits && <>
      {diagram ? <span className="block">{fa ? 'شکل از وایب‌هاب · ' : zh ? 'VibeHub 绘制 · ' : 'Diagram by VibeHub · '}
        <button type="button" className="text-primary underline underline-offset-4" onClick={() => void openUrl(metadata.sourcePage).catch(onError)}>{fa ? 'منبع آموزشی' : zh ? '参考资料' : 'Reference'}</button>
      </span> : <span className="block">{metadata.kind === 'local-screenshot' ? (fa ? 'اسکرین‌شات محیط واقعی؛ ثبت: ' : 'Real app screenshot; captured: ') : metadata.kind === 'maintainer-screenshot' ? (fa ? 'تصویر سازندهٔ افزونه؛ دریافت: ' : 'Plugin maintainer screenshot; retrieved: ') : (fa ? 'تصویر رسمی؛ دریافت: ' : 'Official image; retrieved: ')}<bdi>{metadata.retrievedAt}</bdi>{' · '}
        <button type="button" className="text-primary underline underline-offset-4" onClick={() => void openUrl(metadata.sourcePage).catch(onError)}>{metadata.kind === 'local-screenshot' ? (fa ? 'راهنمای رسمی برنامه' : 'Official app guide') : (fa ? 'منبع تصویر' : 'Image source')}</button>
      </span>}
      {metadata.sourceVersion && <span className="block">{metadata.kind === 'local-screenshot' ? (fa ? 'نسخهٔ برنامهٔ ثبت‌شده: ' : 'Captured app version: ') : (fa ? 'نسخهٔ نمونهٔ منبع: ' : 'Source example version: ')}<bdi>{metadata.sourceVersion}</bdi></span>}
      </>}
    </figcaption>
    <dialog ref={dialog} aria-label={alt} className="max-h-[95vh] max-w-[95vw] overflow-auto rounded-xl border border-border bg-surface p-4 text-text backdrop:bg-black/70">
      <form method="dialog" className="sticky top-0 flex justify-end"><button autoFocus className="min-h-11 min-w-11 rounded-lg bg-surface px-3 text-sm">{fa ? 'بستن' : zh ? '关闭' : 'Close'} ×</button></form>
      <img src={src} alt={alt} width={metadata.width} height={metadata.height} className="h-auto max-w-none" />
    </dialog>
  </figure>;
}

export function MarkdownContent({ source, onError, sectionPrefix = 'lesson', showContents = true, readOnlyExamples=false }: { readOnlyExamples?:boolean; showContents?: boolean;  source: string; onError: (error: unknown) => void; sectionPrefix?: string }) {
  const { i18n } = useTranslation();
  const markdown = source.replace(/^# [^\n]+\n+/, '');
  const headings = [...markdown.matchAll(/^## (.+)$/gm)];
  return <div className="guide vh-article-body break-words text-base leading-8">
    {showContents && headings.length >= 4 && <details className="my-4 rounded-lg border border-border p-3">
      <summary className="cursor-pointer font-semibold">{i18n.resolvedLanguage?.startsWith('fa') ? 'بخش‌های این آموزش' : 'In this lesson'}</summary>
      <ol className="mt-2">{headings.map((heading, index) => <li key={index}>
        <a className="vh-link" href={'#' + sectionPrefix + '-' + heading.index} onClick={event => {
          event.preventDefault();
          const target = document.getElementById(sectionPrefix + '-' + heading.index);
          target?.scrollIntoView({ block: 'start' });
          target?.focus({ preventScroll: true });
        }}>{heading[1]}</a>
      </li>)}</ol>
    </details>}
    <Markdown skipHtml remarkPlugins={[remarkGfm]} components={{
      table: ({ children }) => <div className="vh-lesson-table" tabIndex={0}><table>{children}</table></div>,
      p: ({ children, node }) => node?.children.some(child => child.type === 'element' && child.tagName === 'img') ? <div>{children}</div> : <p>{children}</p>,
      h2: ({ children, node }) => <h2 id={sectionPrefix + '-' + node?.position?.start.offset} tabIndex={-1} className="mb-3 mt-8 scroll-mt-4 text-lg font-bold">{children}</h2>,
      h3: ({ children }) => <h3 className="mb-2 mt-6 text-base font-semibold">{children}</h3>,
      code: ({ children, className }) => <CopyableCode className={className}>{children}</CopyableCode>,
      pre: ({ children, node }) => {
        const code = node?.children.find(child => child.type === 'element' && child.tagName === 'code');
        if (!code || code.type !== 'element') return <pre dir="ltr" className="my-4 max-w-full overflow-x-auto rounded-lg border border-border bg-surface-alt p-3 text-left">{children}</pre>;
        const classes = code?.properties.className;
        if (!readOnlyExamples && Array.isArray(classes) && classes.includes('language-vh-sketch')) {
          const label=code?.children[0]
          return label?.type==='text'?<Sketch index={Number(label.value)}/>:null
        }
        if (!readOnlyExamples && Array.isArray(classes) && classes.includes('language-vh-project')) {
          const line=node?.children[0];
          const value=line && 'children' in line ? line.children[0] : null;
          return value?.type==='text'?<SessionPart name={value.value.trim()}/>:null;
        }
        if (!readOnlyExamples && Array.isArray(classes) && classes.includes('language-vh-figure')) {
          const label = code.children[0];
          return label?.type === 'text' ? <CourseFigure name={label.value.trim()} /> : null;
        }
        const shell = Array.isArray(classes) && classes.some(value => typeof value === 'string' && /^language-(powershell|pwsh|ps1|bash|sh)$/.test(value));
        const command = code?.children.map(child => child.type === 'text' ? child.value : '').join('').trim();
        const plainText = !classes || (Array.isArray(classes) && classes.includes('language-text'));
        if (plainText && /[\u0590-\u08ff]/u.test(command ?? '')) {
          return <div dir="rtl" className="vh-lesson-prompt"><div>{command}</div><CopyButton text={command ?? ''} /></div>;
        }
        return <div className="my-4 space-y-2"><pre dir="ltr" className="max-w-full overflow-x-auto rounded-lg border border-border bg-surface-alt p-3 text-left"><CodeBlockContext.Provider value>{children}</CodeBlockContext.Provider></pre><CopyButton text={code.children.map(child => child.type === 'text' ? child.value : '').join('')} />{!readOnlyExamples && shell && command && <RunTerminalButton command={command} />}</div>;
      },
      em: ({ children }) => <em className="text-muted">{children}</em>,
      a: ({ href, children }) => href === '/tutorials/opencode-starter.html' ? <a className="vh-link" href={href} download="index.html">{children}</a> : href?.startsWith('/') && !href.startsWith('//')
        ? <Link className="text-primary underline underline-offset-4" to={href}>{children}</Link>
        : <button type="button" className="inline text-primary underline underline-offset-4" onClick={() => { if (href && /^https:\/\//i.test(href)) void openUrl(href).catch(onError); }}>{children}</button>,
      img: ({ src, alt }) => {
        const asset = src?.match(/(?:^|\/)tutorials\/([a-z0-9-]+(?:\/[a-z0-9-]+)*\.(?:png|webp))$/i)?.[1];
        return asset ? <TutorialImage credits={showContents} asset={asset} alt={alt ?? ''} onError={onError} /> : null;
      },
    }}>{markdown}</Markdown>
  </div>;
}
