import {useState} from 'react';
import {MarkdownContent} from '@/components/MarkdownContent';
import type {Edition} from './readerStore';
import survey from './samples/survey.html?raw';
import './book.css';

function save(name:string,source:string){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([source],{type:'application/octet-stream'}));
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

// Each output port has one destination. Trace only after the learner wires the graph.
function BudgetFlow({labels:l,lang}:{labels:string[];lang:string}){
  const [edges,setEdges]=useState<number[]>(Array(6).fill(-1));
  const [trial,choose]=useState(0);
  const [trace,run]=useState<number[]>([]);
  const cases=[250,1000,1200,-1];
  const cost=cases[trial]!;
  const expected=[1,4,2,3,5,6];
  const nodes=[0,1,2,3,4,5,6];
  const points=[[365,25],[365,103],[365,181],[365,259],[105,103],[105,343],[435,343]] as const;
  const ports=[[0],[1,2],[3],[4,5],[],[],[]];
  const format=(n:number)=>n.toLocaleString(lang);
  function check(){
    const visited=[0];
    for(const port of cost<0?[0,1]:[0,2,3,cost>1000?4:5]){
      if(edges[port]!==expected[port])break;
      visited.push(edges[port]!);
    }
    run(visited);
  }
  const last=trace.at(-1)??-1;
  return <section className="book-flow" aria-label={l[14]}>
    <h3>{l[14]}</h3>
    <svg viewBox="0 0 540 372" role="img" aria-label={l[14]} className="budget-diagram">
      <defs><marker id="flow-end" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
        <path fill="currentColor" d="M0 0L6 3L0 6Z"/>
      </marker></defs>
      {edges.map((to,j)=>{
        if(to<0)return null;
        const from=[0,1,1,2,3,3][j]!;
        const [x,y]=points[from]!, [a,b]=points[to]!;
        const active=trace.includes(from)&&trace[trace.indexOf(from)+1]===to;
        const side=y===b;
        const start=side?x!+Math.sign(a!-x!)*100:x;
        const end=side?a!-Math.sign(a!-x!)*101:a;
        const delta=side?0:Math.sign(b!-y!)*24;
        return <g key={j} className={active?'is-active':''}>
          <line x1={start} y1={y!+delta} x2={end} y2={b!-delta} stroke="currentColor" strokeWidth="2" markerEnd="url(#flow-end)"/>
          {(from===1||from===3)&&<text x={(start!+end!)/2+15} y={(y!+b!)/2-5}>{l[j===1||j===4?7:8]}</text>}
        </g>
      })}
      {points.map(([x,y],i)=><g key={i} transform={'translate('+x+' '+y+')'} className={trace.includes(i)?'is-active':''}>
        {i===1||i===3?<polygon points="-100,0 0,-24 100,0 0,24" />:<rect x="-100" y="-22" width="200" height="44" rx="12"/>}
        <text y="5">{l[i]}</text>
      </g>)}
    </svg>
    {nodes.map(i=><div key={i} data-active={trace.includes(i)} className="flow-node">
      <strong>{i===1||i===3?'◇ ':''}{l[i]}</strong>
      {ports[i]!.map(port=><label key={port}>
        {l[port===1||port===4?7:port===2||port===5?8:9]}
        <select aria-label={l[i]+' '+l[port===1||port===4?7:port===2||port===5?8:9]} value={edges[port]} onChange={e=>{
          setEdges(edges.map((x,j)=>j===port?Number(e.target.value):x));run([]);
        }}>
          <option value="-1">…</option>
          {nodes.filter(n=>n!==0&&n!==i).map(n=><option key={n} value={n}>{l[n]}</option>)}
        </select>
      </label>)}
    </div>)}
    <div className="flow-controls"><label>{l[10]} <select value={trial} onChange={e=>{choose(Number(e.target.value));run([])}}>
      {cases.map((x,i)=><option key={x} value={i}>{format(x)}</option>)}
    </select></label>
    <button className="vh-button vh-button-primary" onClick={check}>{l[11]}</button>
    <button className="vh-link" onClick={()=>{setEdges(Array(6).fill(-1));run([])}}>{l[12]}</button></div>
    <output aria-live="polite">{trace.length>0&&<>
      {trace.map(i=>l[i]).join(lang==='fa'?' ← ':' → ')} · {last<4?l[13]:last===4?l[4]:format(Math.abs(1000-cost))}
      {last>=4&&edges.every((x,j)=>x===expected[j])&&<strong> · {l[15]}</strong>}
    </>}</output>
  </section>
}

export function BookBody({edition,body,onError}:{edition:Edition;body:string;onError:(e:unknown)=>void}){
  return <div className="book-reader">{body.split(/^(::[^\n]+)$/gm).map((part,i)=>{
    if(!part.trim())return null;
    if(!part.startsWith('::'))return <MarkdownContent readOnlyExamples key={i} source={part} sectionPrefix={'book-'+i} showContents={false} onError={onError}/>;
    const [type,arg='',...rest]=part.slice(2).split('|');
    const data=edition.files[edition.lang+'/'+arg]!;
    if(type==='flow')return <BudgetFlow key={i} labels={JSON.parse(data)} lang={edition.lang}/>;
    if(type==='file'||type==='survey')return <button key={i} className="vh-button vh-button-secondary" onClick={()=>type==='survey'?save('survey.html',survey):save(arg,data)}>{type==='survey'?arg:rest[0]} ↓</button>;
    if(type==='path')return <ol key={i} className="book-path">{[arg,...rest].map((s,j)=><li key={j}><b>{(j+1).toLocaleString(edition.lang)}</b>{s}</li>)}</ol>;
    return <figure key={i} className="vh-lesson-figure">
      <img className="vh-lesson-image" loading="lazy" decoding="async" src={type==='figure'?import.meta.env.BASE_URL+'project/fig'+arg+'.png':data} alt={rest[0]}/>
      <figcaption>{rest[0]}</figcaption>
    </figure>
  })}</div>
}
