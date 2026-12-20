import {useLayoutEffect,useRef} from 'react';
import {formatBlockTimestamp} from './block-timestamps.js';

export function BlockTimestamps({createdAt,updatedAt}:{createdAt?:number|undefined;updatedAt?:number|undefined}){
  const show=(value:number|undefined)=>{
    const text=formatBlockTimestamp(value);
    return value===undefined||text==='—'?'—':<time dateTime={new Date(value).toISOString()}>{text}</time>;
  };
  return <div className="basic-block-timestamps">
    <span>Создан: {show(createdAt)}</span><span>Изменен: {show(updatedAt)}</span>
  </div>;
}

export interface JournalTab {id:string;date:string;label:string}
export function JournalTabs({tabs,active,choose,close}:{
  tabs:readonly JournalTab[];active:string|undefined;
  choose:(tab:JournalTab)=>void;close:(tab:JournalTab)=>void;
}){
  const bar=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const node=bar.current?.querySelector<HTMLElement>('[aria-selected=true]')?.parentElement;
    if(node&&bar.current){
      const box=node.getBoundingClientRect(),strip=bar.current.getBoundingClientRect();
      if(box.left<strip.left)bar.current.scrollLeft=node.offsetLeft;
      else if(box.right>strip.right)bar.current.scrollLeft=node.offsetLeft+node.offsetWidth-bar.current.clientWidth;
    }
  },[active,tabs.length]);
  if(!tabs.length)return null;
  return <div className="journal-tabs" ref={bar} role="tablist" aria-label="Вкладки журнала" onMouseDown={e=>e.preventDefault()}>
    {tabs.map((tab,i)=><div className="journal-tab" key={tab.id}>
      <button type="button" role="tab" aria-selected={tab.id===active} title={tab.label} onClick={()=>choose(tab)}
        onKeyDown={e=>{
          if(e.key==='Delete'){e.preventDefault();close(tab);return;}
          const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:-1;
          if(next<0)return;
          e.preventDefault();bar.current?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();
          choose(tabs[next]!);
        }}>{tab.label}</button>
      <button type="button" aria-label={'Закрыть вкладку '+tab.label} onClick={()=>close(tab)}>×</button>
    </div>)}
  </div>;
}
