import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {filterShortcuts,helpBounds,type HelpRect,type ShortcutContext} from './keyboard-shortcuts.js';

export function KeyboardShortcutsDialog({context,onClose}:{context:ShortcutContext;onClose():void}){
 const dialog=useRef<HTMLDialogElement>(null),search=useRef<HTMLInputElement>(null);
 const [query,setQuery]=useState(''),[all,setAll]=useState(false),[rect,setRect]=useState<HelpRect>(()=>helpBounds(viewport()));
 const position=useRef<{left:number;top:number}|undefined>(undefined),drag=useRef<{id:number;x:number;y:number;left:number;top:number}|undefined>(undefined);
 const rows=filterShortcuts(context,query,all);
 function viewport(){return{width:window.innerWidth,height:window.innerHeight,zoom:Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1};}
 useLayoutEffect(()=>{const node=dialog.current!;node.showModal();search.current?.focus({preventScroll:true});const place=()=>{drag.current=undefined;setRect(helpBounds(viewport(),position.current));};const observer=new MutationObserver(place);observer.observe(document.documentElement,{attributes:true,attributeFilter:['style']});window.addEventListener('resize',place);return()=>{observer.disconnect();window.removeEventListener('resize',place);drag.current=undefined;node.close();};},[]);
 useEffect(()=>{const node=dialog.current!;const isolate=(event:KeyboardEvent)=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose();return;}
  event.stopPropagation();
  if(event.key==='Tab'){
   const controls=[...node.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]')].filter(element=>element.getClientRects().length>0);
   const first=controls[0],last=controls.at(-1);
   if(event.shiftKey&&document.activeElement===first||!event.shiftKey&&document.activeElement===last){event.preventDefault();(event.shiftKey?last:first)?.focus({preventScroll:true});}
   return;
  }
  // Browser-native undo can otherwise reach the last contenteditable even
  // when the focused search input has no undo history of its own.
  if(event.altKey||((event.ctrlKey||event.metaKey)&&!['KeyA','KeyC','KeyX','KeyV'].includes(event.code)))event.preventDefault();
 };node.addEventListener('keydown',isolate);return()=>node.removeEventListener('keydown',isolate);},[onClose]);
 return <dialog ref={dialog} data-shortcut-help className="shortcut-help" aria-labelledby="shortcut-help-title" style={{left:rect.left,top:rect.top,width:rect.width,height:rect.height}} onCancel={event=>{event.preventDefault();onClose();}} onPointerDown={event=>{
  if(event.button!==0||!(event.target instanceof Element)||event.target.closest('button,input,select,.shortcut-help-results,.shortcut-help-tools,.shortcut-help-footer'))return;
  if(event.target!==event.currentTarget&&!event.target.closest('.shortcut-help-heading'))return;
  event.preventDefault();const zoom=viewport().zoom;drag.current={id:event.pointerId,x:event.clientX/zoom,y:event.clientY/zoom,left:rect.left,top:rect.top};event.currentTarget.setPointerCapture(event.pointerId);
 }} onPointerMove={event=>{const start=drag.current;if(!start||start.id!==event.pointerId)return;const v=viewport(),next=helpBounds(v,{left:start.left+event.clientX/v.zoom-start.x,top:start.top+event.clientY/v.zoom-start.y});position.current={left:next.left,top:next.top};setRect(next);}} onPointerUp={event=>{drag.current=undefined;if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}} onPointerCancel={()=>{drag.current=undefined;}} onLostPointerCapture={()=>{drag.current=undefined;}}>
  <header className="shortcut-help-heading"><div><h2 id="shortcut-help-title">Сочетания клавиш</h2><p>{context.screen} <span>·</span> {context.editing?'Редактирование':'Просмотр'}</p></div><button type="button" onClick={onClose} aria-label="Закрыть" title="Закрыть · Escape">×</button></header>
  <div className="shortcut-help-tools"><div className="shortcut-help-search"><input ref={search} type="search" aria-label="Поиск сочетаний клавиш" placeholder="Найти команду, сочетание или условие…" value={query} onChange={event=>setQuery(event.target.value)}/>{query&&<button type="button" aria-label="Очистить поиск" onClick={()=>{setQuery('');search.current?.focus();}}>×</button>}</div><select aria-label="Область сочетаний" value={all?'all':'current'} onChange={event=>setAll(event.target.value==='all')}><option value="current">Текущий контекст</option><option value="all">Все сочетания</option></select></div>
  <div className="shortcut-help-results" tabIndex={0} aria-label="Список сочетаний"><table><thead><tr><th scope="col">Команда</th><th scope="col">Сочетание клавиш</th><th scope="col">Когда действует</th></tr></thead><tbody>{rows.map(entry=><tr key={entry.id} data-shortcut={entry.id}><td><span className="shortcut-help-category">{entry.category}</span>{entry.label}</td><td><kbd>{entry.chord}</kbd></td><td>{entry.when}</td></tr>)}</tbody></table>{!rows.length&&<p className="shortcut-help-empty">Ничего не найдено</p>}</div>
  <footer className="shortcut-help-footer"><span role="status">Команд: {rows.length}</span><span>Назначения клавиш сохраняются. Перемещайте окно за заголовок.</span></footer>
 </dialog>;
}
