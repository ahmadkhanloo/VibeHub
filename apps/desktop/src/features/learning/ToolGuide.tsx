import {openUrl} from '@tauri-apps/plugin-opener';
import { contentText } from '@/lib/content-language';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { LearningArticle } from '@core';
import type { CourseText } from './CourseText';

const reference = '/learning/workshop-tool-guide?view=reference';
const button = 'vh-button vh-button-secondary';
const panel = 'my-5 space-y-3 rounded-xl border border-border p-4';

export function ToolGuide({course, articles, id}: {
  course: CourseText; articles: LearningArticle[]; id?: string;
}) {
  const {pack, lang, msg} = course;
  const [error,setError]=useState('');
  const end = id === pack.levels.at(-1)?.lessons.at(-1)?.id;
  const tools = pack.tools.filter(tool => !id || tool.lessons.includes(id));
  function lessonTitle(key:string) {
    const title=articles.find(item=>item.id===key)?.title;
    return title ? contentText(title,lang) : key;
  }
  if (end) return <section className={panel}><h2>{msg('Lab_5')}</h2>
    {['workshop-tool-guide','playwright'].map(key =>
      <Link key={key} className="vh-link block" to={'/learning/'+key+'?view=reference'}>
        {lessonTitle(key)}
      </Link>)}
  </section>;
  if (id && !tools.length) return null;
  return <section className={panel} data-testid="tool-practice">
    <h2>{msg('Lab_0')}</h2>
    {!tools.length && <p role="status">{msg('Lab_21')}</p>}
    {tools.map(tool => <details key={tool.id} open={!!id && !tool.optional} className="border-t border-border pt-2">
      <summary className="cursor-pointer font-semibold"><bdi>{tool.name[lang]}</bdi>
        {tool.optional && <small className="mx-2 text-muted">{msg('Lab_1')}</small>}
      </summary>
      <p>{tool.task[lang]}</p>
      <dl className="grid gap-2 sm:grid-cols-2">
        {([tool.input,tool.output]).map((value,i)=><div key={i}>
          <dt className="text-sm text-muted">{msg('Lab_'+(2+i))}</dt><dd><bdi>{value[lang]}</bdi></dd>
        </div>)}
      </dl>
      {!id && tool.lessons.map(key=>{
        return <Link key={key} className="vh-link block" to={'/learning/'+key}>{lessonTitle(key)}</Link>;
      })}
      {!id && <div className="flex flex-wrap gap-3">
        {[tool.docs,tool.download].map((url,i)=>url && <button key={url} className="vh-link"
          onClick={()=>{setError('');void openUrl(url).catch(reason=>setError(String(reason)))}}>
          {msg('Lab_'+(43+i))} · {new URL(url).hostname}
        </button>)}
      </div>}
      {tool.id==='playwright' && <Link className="vh-link" to="/learning/playwright?view=reference">Playwright</Link>}
    </details>)}
    {error && <p role="alert">{error}</p>}
    {!id && <details><summary>{msg('Lab_45')}</summary>
      <p className="whitespace-pre-line">{msg('Lab_46')}</p>
    </details>}
    {id && <Link className="vh-link" to={reference}>{msg('Lab_4')}</Link>}
  </section>;
}

export function Lab({course,id}:{course:CourseText;id:string}) {
  const label=(index:number)=>course.msg('Lab_'+index);
  if(id==='runtime-lab')return <Runtime label={label}/>;
  if(id==='storage-lab')return <Storage label={label}/>;
  return null;
}

type Labels={label:(index:number)=>string};
function Runtime({label}:Labels){
  const [answers,set]=useState<Record<number,number>>({});
  const commands=['index.html','python analysis.py','node server.js'];
  const outputs=[label(20),'8 − 5 = 3','Ready'];
  return <section className={panel} data-testid="runtime-lab">
    <h2>{label(6)}</h2><p>{label(25)}</p>
    {['index.html','analysis.py','server.js'].map((file,i)=>
      <fieldset key={file}><legend><code dir="ltr">{file}</code></legend>
        <div className="flex flex-wrap gap-2">
          {[label(7),'Python','Node.js'].map((name,j)=>
            <button key={j} className={button} aria-pressed={answers[i]===j}
              onClick={()=>set({...answers,[i]:j})}>{name}</button>)}
        </div>
        <p role="status">{answers[i]!==undefined && (answers[i]===i ?
          <>✓ <code dir="ltr">{commands[i]}</code> → <bdi>{outputs[i]}</bdi></> : label(8))}</p>
      </fieldset>)}
    <button className={button} onClick={()=>set({})}>{label(9)}</button>
  </section>;
}

function Storage({label}:Labels){
  const [local,setLocal]=useState(false);
  const [rows,setRows]=useState<string[]>([]);
  const [reopened,setReopened]=useState(false);
  function reset(){setRows([]);setReopened(false)}
  const csv=['round,choice',...rows.map((card,i)=>(i+1)+','+card)].join('\r\n');
  return <section className={panel} data-testid="storage-lab">
    <h2>{label(10)}</h2><p>{label(26)}</p>
    <div className="flex flex-wrap gap-2">{[false,true].map((mode,i)=>
      <button key={i} className={button} aria-pressed={local===mode} disabled={mode===local}
        onClick={()=>{reset();setLocal(mode)}}>{label(11+i)}</button>)}</div>
    <div className="flex flex-wrap gap-2">{['L','R'].map((card,i)=>
      <button key={card} className={button} onClick={()=>{setRows([...rows,card]);setReopened(false)}}>{label(13+i)}</button>)}
      <button className={button} disabled={!rows.length} onClick={()=>{
        if(!local)setRows([]);
        setReopened(true);
      }}>{label(15)}</button></div>
    <p role="status">{reopened && label(local?19:18)}</p>
    <div className="max-h-56 overflow-auto"><table><thead><tr><th>{label(16)}</th><th>{label(17)}</th></tr></thead>
      <tbody>{rows.map((card,i)=><tr key={i}><td>{i+1}</td><td>{card}</td></tr>)}</tbody>
    </table></div>
    <button className={button} onClick={reset}>{label(9)}</button>
    {!!rows.length && <a className="vh-link mx-3" download="cards.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)}>{label(24)}</a>}
  </section>;
}
