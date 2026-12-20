import {AgentSteps} from './AgentSteps';
import {Lab, ToolGuide} from './ToolGuide';
import {IntroGuide} from './IntroGuide';
import {useEffect,useMemo,useState} from 'react';
import {translationGaps,type CoursePack} from '@core';
import {MarkdownContent} from '@/components/MarkdownContent';
import {Blocks} from './CoursePack';
import {parsePack} from './courseStore';
import {CourseContext,courseText} from './CourseText';
import {useAiCourse} from './AiCourse';
import {getCoaching} from './coaching';

type Lang='fa'|'en'|'zh';
type Lesson=CoursePack['levels'][number]['lessons'][number];
const languages=['fa','en','zh'] as const;
const initial=()=>({fa:'متن تازه',en:'New text',zh:'新文本'});
const field='w-full rounded-lg border border-border bg-surface p-2';
const button='vh-button vh-button-secondary';
const serialize=(value:unknown)=>JSON.stringify(value,null,2);
type Revision={time:number,raw:string};

async function revisions(add?:string):Promise<Revision[]>{
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('vibehub.studio',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('history',{keyPath:'time'});
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      const tx=db.transaction('history','readwrite');
      const store=tx.objectStore('history');
      if(add)store.put({time:Date.now(),raw:add});
      const all=store.getAll();
      all.onsuccess=()=>{for(const r of all.result.slice(0,-10))store.delete(r.time)};
      tx.oncomplete=()=>{db.close();resolve(all.result.slice(-10).reverse())};
      tx.onabort=()=>{db.close();reject(tx.error)};
    };
  });
}
function Preview({pack,lang,id}:{pack:CoursePack,lang:Lang,id:string}){
  const text=useMemo(()=>courseText(pack,lang),[pack,lang]);
  const {Practice}=useAiCourse(text);
  const item=pack.levels.flatMap(l=>l.lessons).find(l=>l.id===id);
  const [issue,report]=useState<unknown>();
  const prompt=item?.blocks.find(b=>b.type==='prompt-coach');
  return <CourseContext.Provider value={text}><article dir={lang==='fa'?'rtl':'ltr'} lang={lang} className="vh-article-reader space-y-3">
    {item&&<>
      <h2>{item.heading?.[lang]??item.title?.[lang]??id}</h2>
      {<MarkdownContent source={(item.workshop??item.body)?.[lang]??''} onError={report} showContents={false}/>}
      {id==='agent-model-basics' && <IntroGuide/>}
      <ToolGuide course={text} articles={[]} id={id}/>
      <Lab key={id} course={text} id={id}/>
      {item.practice&&<AgentSteps chatOnly={item.id==='vibe-intro'} course={text} practice={item.practice}/>}
      <Practice id={id} exercise={prompt?.text[lang]}/>
      <Blocks lesson={{...item,blocks:item.blocks.filter(b=>b!==prompt||!getCoaching(text.msg)[id])}} lang={lang}/>
    </>}
    {!!issue&&<p role="alert">{String(issue)}</p>}
  </article></CourseContext.Provider>
}
function Translation({text,commit,label}:{text:Record<Lang,string>,commit:()=>void,label:string}){
  return <fieldset><legend>{label}</legend>{languages.map(l=><label key={l}>{l}
    <textarea className={field} dir={l==='fa'?'rtl':'ltr'} lang={l} rows={text[l].length>300?7:2} value={text[l]} onChange={e=>{text[l]=e.target.value;commit()}}/>
  </label>)}</fieldset>
}
export function Studio({pack}:{pack:CoursePack}){
  const [raw,setRaw]=useState(()=>serialize({...pack,version:pack.version+1}));
  const [lang,change]=useState<Lang>('fa');
  const [id,select]=useState('vibe-intro');
  const [key,pick]=useState('AiCourse_1');
  const [history,save]=useState<Revision[]>([]);
  const [notice,report]=useState<unknown>();
  useEffect(()=>{void revisions().then(save).catch(report)},[]);
  const [form,setForm]=useState<CoursePack>();
  const edit=(value:string)=>{setForm(undefined);setRaw(value)};
  let draft:CoursePack|undefined=form,issue='';
  let valid:CoursePack|undefined;
  try{valid=parsePack(raw);draft??=JSON.parse(raw) as CoursePack}catch(e){issue=String(e)}
  const current=draft?structuredClone(draft):undefined;
  draft=current;
  const level=draft?.levels.find(l=>l.lessons.some(x=>x.id===id));
  const lesson=level?.lessons.find(x=>x.id===id);
  const commit=()=>{setForm(draft);setRaw(serialize(draft))};
  const stale=draft?translationGaps(pack,draft):[];
  const move=(items:unknown[],index:number,delta:number)=>{
    if(index+delta<0||index+delta>=items.length)return;
    const [item]=items.splice(index,1);
    items.splice(index+delta,0,item);commit();
  };
  function addImage(item:Lesson,file?:File){
    if(!file)return;
    if(file.size>370000||!['image/png','image/jpeg','image/webp'].includes(file.type)){report('PNG, JPEG or WebP up to 370 KB');return}
    const reader=new FileReader();
    reader.onerror=()=>report(reader.error);
    reader.onload=()=>{setForm(undefined);setRaw(current=>{
      try{
        const next=parsePack(current);
        next.levels.flatMap(l=>l.lessons).find(l=>l.id===item.id)!.blocks.push({type:'image',text:initial(),src:String(reader.result)});
        return serialize(next)
      }catch{return current}
    })};
    reader.readAsDataURL(file);
  }
  function exportFile(){
    const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='course.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  return <section className="space-y-4 rounded-xl border border-border bg-surface p-4" dir="ltr" aria-label="Course editor">
    <div className="flex flex-wrap gap-3">
      <button className={button} onClick={()=>revisions(raw).then(save).catch(report)}>Save snapshot</button>
      <select aria-label="History" value="" onChange={e=>{if(e.target.value)edit(history[Number(e.target.value)]!.raw)}}>
        <option value="">Restore snapshot</option>{history.map((v,i)=><option key={v.time} value={i}>{new Date(v.time).toLocaleString()}</option>)}
      </select>
      <button className={button} disabled={!valid||valid.version<=pack.version||!!stale.length} onClick={exportFile}>Export course.json</button>
      <label>Import <input type="file" accept=".json" onChange={e=>e.target.files?.[0]?.text().then(edit).catch(report)}/></label>
    </div>
    {!!notice&&<p role="alert">{String(notice)}</p>}
    {issue&&<pre className="whitespace-pre-wrap" role="alert">{issue.slice(0,1200)}</pre>}
    {stale.length>0&&<p role="alert">Check translations · {stale.join(', ')}</p>}
    <details open={!draft||undefined}><summary>Package JSON · {raw.length.toLocaleString()} characters</summary>
      <textarea aria-label="course.json" spellCheck={false} className={field+' font-mono'} rows={12} value={raw} onChange={e=>edit(e.target.value)}/>
    </details>
    {draft&&<>
      <div className="flex flex-wrap gap-3">
        <label>Version <input className="w-24" type="number" value={draft.version} onChange={e=>{draft!.version=e.target.valueAsNumber;commit()}}/></label>
        <select aria-label="Lesson" value={id} onChange={e=>select(e.target.value)}>
          {draft.levels.map(l=><optgroup key={l.id} label={l.title[lang]}>{l.lessons.map(x=><option key={x.id}>{x.id}</option>)}</optgroup>)}
        </select>
        <select aria-label="Language" value={lang} onChange={e=>change(e.target.value as Lang)}>{languages.map(x=><option key={x}>{x}</option>)}</select>
        <button className={button} onClick={()=>{
          const uid=Date.now();const item={id:'lesson-'+uid,title:initial(),body:initial(),blocks:[]};
          draft!.levels.push({id:'chapter-'+uid,title:initial(),lessons:[item]});select(item.id);commit()
        }}>New chapter</button>
      </div>
      {draft.tools.some(tool=>tool.lessons.includes(id)) && <details>
        <summary>Lesson tools</summary>
        {draft.tools.filter(tool=>tool.lessons.includes(id)).map(tool=><fieldset key={tool.id}>
          <legend>{tool.name[lang]}</legend>
          {(['name','task','input','output'] as const).map(key=>
            <Translation key={key} label={key} text={tool[key]} commit={commit}/>)}
          <label><input type="checkbox" checked={tool.optional} onChange={event=>{
            tool.optional=event.target.checked;commit();
          }}/> Optional</label>
        </fieldset>)}
      </details>}
      <details><summary>Project tabs and modeling placeholder</summary>
        {[0,1,2,3,4].map(i=><Translation key={i} label={'Path_'+i} text={draft!.messages['Path_'+i]!} commit={commit}/>)}
      </details>
      {lesson?.practice&&<details><summary>Agent practice</summary>
        {lesson.heading&&<Translation label="Lesson title" text={lesson.heading} commit={commit}/>}
        {lesson.practice.steps.map((step,i)=><Translation key={i} label={'Step '+(i+1)} text={step} commit={commit}/>)}
        <Translation label="Expected result" text={lesson.practice.check} commit={commit}/>
      </details>}
      {level&&lesson&&<details><summary>Chapter and lesson</summary>
        <Translation label="Chapter" text={level.title} commit={commit}/>
        <div className="flex flex-wrap gap-2">
          {[-1,1].map(delta=><button key={delta} className={button} onClick={()=>move(draft!.levels,draft!.levels.indexOf(level),delta)}>Chapter {delta<0?'↑':'↓'}</button>)}
          {[-1,1].map(delta=><button key={delta} className={button} onClick={()=>move(level.lessons,level.lessons.indexOf(lesson),delta)}>Lesson {delta<0?'↑':'↓'}</button>)}
          <button className={button} onClick={()=>{const item={id:'lesson-'+Date.now(),title:initial(),body:initial(),blocks:[]};level.lessons.push(item);select(item.id);commit()}}>New lesson</button>
        </div>
        {lesson.title&&<Translation label="Title" text={lesson.title} commit={commit}/>}
        {lesson.body&&<Translation label="Body" text={lesson.body} commit={commit}/>}
        {lesson.workshop&&<Translation label="Workshop" text={lesson.workshop} commit={commit}/>}
      </details>}
      {lesson&&<details><summary>Activities and images</summary>
        {lesson.blocks.map((b,i)=><div key={i} className="my-4 border-b border-border">
          <Translation text={b.text} label={b.type} commit={commit}/>
          {'rows' in b&&b.rows.map((row,r)=>row.map((cell,j)=>
            <Translation key={r+'-'+j} text={cell} label={'Cell '+(r+1)+', '+(j+1)} commit={commit}/>))}
          {'choices' in b&&<>{b.choices.map((choice,j)=><Translation key={j} text={choice} label={'Option '+(j+1)} commit={commit}/>)}
            <label>Correct option <select value={b.answer} onChange={e=>{b.answer=Number(e.target.value);commit()}}>{b.choices.map((_,j)=><option key={j} value={j}>{j+1}</option>)}</select></label>
            <Translation text={b.feedback} label="Feedback" commit={commit}/></>}
          <button className={button} onClick={()=>{lesson.blocks.splice(i,1);commit()}}>Remove activity</button>
        </div>)}
        <button className={button} onClick={()=>{lesson.blocks.push({type:'quiz',text:initial(),choices:[initial(),initial()],answer:0,feedback:initial()});commit()}}>New quiz</button>
        <button className={button} onClick={()=>{lesson.blocks.push({type:'prompt-coach',text:initial()});commit()}}>New prompt</button>
        <input aria-label="Add image" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>addImage(lesson,e.target.files?.[0])}/>
      </details>}
      <details><summary>Translations and simulations</summary>
        <select aria-label="Message" value={key} onChange={e=>pick(e.target.value)}>{Object.keys(draft.messages).map(k=><option key={k}>{k}</option>)}</select>
        {draft.messages[key]&&<Translation text={draft.messages[key]!} label={key} commit={commit}/>}
        {draft.scenarios.map((s,i)=><div key={i}>{s.q} {(['model','min','max','tool','evidence'] as const).map(f=><label key={f}>{f} <input className="w-14" type="number" value={s[f]} onChange={e=>{s[f]=Number(e.target.value);commit()}}/></label>)}</div>)}
      </details>
      {valid&&<Preview pack={valid} id={id} lang={lang}/>}
    </>}
  </section>
}
