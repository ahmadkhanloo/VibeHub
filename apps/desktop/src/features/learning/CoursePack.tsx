import {useState} from 'react';
import type {CoursePack} from '@core';
import {MarkdownContent} from '@/components/MarkdownContent';

type Lang='fa'|'en'|'zh';
type Lesson=CoursePack['levels'][number]['lessons'][number];
function Block({b,lang}:{b:Lesson['blocks'][number],lang:Lang}){
  const [index,set]=useState(-1);
  const title=b.text[lang];
  const [error,report]=useState<unknown>();
  const button='vh-button vh-button-secondary';
  if(b.type==='table')return <div className="my-4 overflow-x-auto">
    <table className="w-full text-start">
      <caption>{title}</caption>
      <thead><tr>{b.rows[0]!.map((cell,i)=><th key={i} scope="col" className="p-2 text-start">{cell[lang]}</th>)}</tr></thead>
      <tbody>{b.rows.slice(1).map((row,i)=><tr key={i} className="border-t border-border">
        <th scope="row" className="p-2 text-start">{row[0]![lang]}</th>
        {row.slice(1).map((cell,j)=><td key={j} className="p-2">{cell[lang]}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
  if(b.type==='markdown')return <MarkdownContent source={title} onError={report}/>;
  return <section className="my-4 space-y-3 rounded-xl border border-border p-4">
    <strong>{title}</strong>
    {'choices' in b && <><div className="flex flex-wrap gap-2">{b.choices.map((choice,i)=><button className={button} aria-pressed={index===i} key={i} onClick={()=>set(i)}>{choice[lang]}</button>)}</div>
    {index>=0&&<p role="status">{index===b.answer?'✓':'✗'} {b.choices[b.answer]![lang]} · {b.feedback[lang]}</p>}</>}
    {'detail' in b && <details><summary>{({fa:'نمایش',en:'Reveal',zh:'查看'})[lang]}</summary>{b.detail[lang]}</details>}
    {'items' in b && <ol>{b.items.map((item,i)=><li key={i}>{b.type==='checklist'?<label><input type="checkbox"/> {item[lang]}</label>:b.type==='flowchart'?<span>{i?'↓ ':''}{item[lang]}</span>:<button className={button} onClick={()=>set(i)}>{i+1} {index===i&&item[lang]}</button>}</li>)}</ol>}
    {'src' in b && <figure><img src={b.src} alt={title}/>{b.notes?.map((note,i)=><figcaption key={i}>{i+1}. {note[lang]}</figcaption>)}</figure>}
    {'rate' in b && <label><input type="number" aria-label={title} min="0" onChange={e=>set(e.target.valueAsNumber)}/> × {b.rate} = {index>=0&&index*b.rate}</label>}
    {b.type==='prompt-coach' && <div><button className={button} onClick={()=>navigator.clipboard.writeText(title).then(()=>set(1)).catch(report)}>{index===1?'✓ ':''}{({fa:'کپی پرامپت',en:'Copy prompt',zh:'复制提示词'})[lang]}</button></div>}
    {!!error&&<p role="alert">{String(error)}</p>}
  </section>
}
export function Blocks({lesson,lang}:{lesson:Lesson,lang:Lang}){
  return <>{lesson.blocks.map((b,i)=><Block key={i} b={b} lang={lang}/>)}</>
}
