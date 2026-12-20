import {useEffect,useLayoutEffect,useRef,useState,type ReactNode,type MutableRefObject} from 'react';
import {createPortal} from 'react-dom';
import type {RichEditorInstance} from '@tessera-ts/editor-ui';
import {intersectRects,placeTableView,placeTableWorkspace,naturalPanelHeight,type Rect,type TableViewGeometry,type TableViewPlacement} from './rich-table-view-placement.js';

interface Props {readonly status:ReactNode;readonly sessionIdentity:string|undefined;readonly currentSession:()=>boolean;readonly block:string;readonly index:number;readonly ordinal:number;readonly host:()=>HTMLElement|null;readonly editor:MutableRefObject<RichEditorInstance|null>;readonly active:boolean;readonly empty:boolean;readonly onReveal:()=>void;readonly children:ReactNode;}
const rect=(r:DOMRect,z:number):Rect=>({left:r.left/z,top:r.top/z,width:r.width/z,height:r.height/z});
const sameRect=(a:Rect|undefined,b:Rect)=>a?.left===b.left&&a.top===b.top&&a.width===b.width&&a.height===b.height;
const scrollOwners=new WeakMap<HTMLElement,object>();
function forwardWorkspaceWheel(event:WheelEvent,body:HTMLElement,pane:HTMLElement,openingTop:number):void{
 if(!event.cancelable||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||
    Math.abs(event.deltaY)<=Math.abs(event.deltaX))return;
 const target=event.target;
 if(!(target instanceof Element)||target.closest('select,textarea,input[type="number"]'))return;
 const top=pane.scrollTop;
 const returning=event.deltaY<0&&top>openingTop+0.5;
 if(!returning){
  if(event.deltaY<0)return;
  const insideBody=body.contains(target);
  if(insideBody&&body.scrollTop+body.clientHeight<body.scrollHeight-0.5)return;
 }
 const zoom=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1;
 const line=Number.parseFloat(getComputedStyle(body).lineHeight)||16;
 const delta=event.deltaY*(event.deltaMode===WheelEvent.DOM_DELTA_LINE?line:
  event.deltaMode===WheelEvent.DOM_DELTA_PAGE?pane.clientHeight:1/zoom);
 const limit=pane.scrollHeight-pane.clientHeight;
 const next=returning?Math.max(openingTop,top+delta):Math.min(limit,top+delta);
 if(next===top)return;
 event.preventDefault();
 pane.scrollTop=next;
}
function removeReserveFromScroll(top:number,original:number,space:number):number{
 return top<=original?top:Math.max(original,top-space);
}
function exactPath(target:HTMLElement):string|undefined{
 const parts:string[]=[];
 for(let element:Element|null=target;element!==document.body;element=element.parentElement){
  const parent:Element|null=element?.parentElement??null;if(!element||!parent)return;
  parts.unshift(`${element.localName}:nth-child(${Array.from(parent.children).indexOf(element)+1})`);
 }
 const path=['body',...parts].join(' > ');
 return document.querySelector(path)===target?path:undefined;
}
/** Presentation-only portal. Its table session never owns or writes graph content. */
export function TableViewOverlay({status,sessionIdentity,currentSession,block,index,ordinal,host,editor,active,empty,onReveal,children}:Props){
 const [open,setOpen]=useState(false),[hover,setHover]=useState(false),[triggerFocused,setTriggerFocused]=useState(false),[selected,setSelected]=useState(false),[geometry,setGeometry]=useState<TableViewGeometry>();
 const form=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),layer=useRef<HTMLDivElement>(null),previous=useRef<TableViewPlacement|undefined>(undefined),bookmark=useRef<ReturnType<RichEditorInstance['state']['selection']['getBookmark']>|undefined>(undefined);
 const openRef=useRef(open);openRef.current=open;const frame=useRef(0),delay=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const pointer=useRef<{x:number;y:number}|undefined>(undefined),hoverExit=useRef<(()=>void)|undefined>(undefined);
 const [paneBounds,setPaneBounds]=useState<Rect>();
 const lastBounds=useRef<Rect|undefined>(undefined),lastGeometry=useRef<TableViewGeometry|undefined>(undefined);
 const natural=useRef<HTMLDivElement>(null),heading=useRef<HTMLElement>(null),footer=useRef<HTMLButtonElement>(null);
 const [spaceStyle,setSpaceStyle]=useState(''),spaceRef=useRef(0),layoutKey=useRef(''),returnCell=useRef(false);
 const scrollSession=useRef<{pane:HTMLElement;top:number;left:number;changed:boolean;token:object;anchor:number}|undefined>(undefined);
 const pendingScroll=useRef<{pane:HTMLElement;top:number;left:number;token:object}|undefined>(undefined);
 const pendingComposition=useRef<{element:HTMLElement;listener:()=>void}|undefined>(undefined);
 const cancelComposition=()=>{const pending=pendingComposition.current;if(pending){pending.element.removeEventListener('compositionend',pending.listener);pendingComposition.current=undefined;}};
 useEffect(()=>()=>cancelComposition(),[]);
 const restoreFocus=useRef(false);
 const release=()=>{const s=scrollSession.current;if(s){pendingScroll.current={pane:s.pane,top:s.changed?removeReserveFromScroll(s.pane.scrollTop,s.top,spaceRef.current):s.top,left:s.pane.scrollLeft,token:s.token};scrollSession.current=undefined;}spaceRef.current=0;layoutKey.current='';setSpaceStyle('');};
 const restoreScroll=()=>{const s=pendingScroll.current;pendingScroll.current=undefined;if(s&&s.pane.isConnected&&scrollOwners.get(s.pane)===s.token){s.pane.scrollTop=s.top;s.pane.scrollLeft=s.left;scrollOwners.delete(s.pane);}};
 const close=(restore=false)=>{release();restoreFocus.current=restore;setTriggerFocused(restore);setOpen(false);previous.current=undefined;};
 useLayoutEffect(()=>{if(open)return;restoreScroll();if(returnCell.current){returnCell.current=false;const live=editor.current;if(currentSession()&&live&&!live.isDestroyed&&bookmark.current){try{live.view.dispatch(live.state.tr.setSelection(bookmark.current.resolve(live.state.doc)).setMeta('addToHistory',false));live.view.focus();}catch{/* Lost target. */}}}if(!restoreFocus.current)return;restoreFocus.current=false;const button=trigger.current,bounds=layer.current?.getBoundingClientRect(),target=button?.getBoundingClientRect();
  if(button&&target&&bounds&&getComputedStyle(button).visibility!=='hidden'&&target.top>=bounds.top-1&&target.bottom<=bounds.bottom+1&&target.left>=bounds.left-1&&target.right<=bounds.right+1)button.focus({preventScroll:true});
  else{setTriggerFocused(false);const pane=host()?.closest<HTMLElement>('main');if(pane){if(!pane.hasAttribute('tabindex'))pane.tabIndex=-1;pane.focus({preventScroll:true});}}
 });
 useEffect(()=>()=>{const s=scrollSession.current;if(s&&scrollOwners.get(s.pane)===s.token){const top=s.changed?removeReserveFromScroll(s.pane.scrollTop,s.top,spaceRef.current):s.top;queueMicrotask(()=>{if(scrollOwners.get(s.pane)===s.token){s.pane.scrollTop=top;scrollOwners.delete(s.pane);}});}},[]);
 const observedSession=useRef(sessionIdentity);
 useLayoutEffect(()=>{if(observedSession.current!==undefined&&observedSession.current!==sessionIdentity){cancelComposition();close(!!form.current?.contains(document.activeElement));bookmark.current=undefined;}observedSession.current=sessionIdentity;},[sessionIdentity]);
 const show=()=>{
  if(sessionIdentity!==undefined&&!currentSession())return;
  const live=editor.current;if(live?.view.composing){cancelComposition();const listener=()=>{cancelComposition();if(currentSession())trigger.current?.click();};pendingComposition.current={element:live.view.dom,listener};live.view.dom.addEventListener('compositionend',listener,{once:true});return;}
  if(live&&!live.isDestroyed)bookmark.current=live.state.selection.getBookmark();
  const pane=host()?.closest<HTMLElement>('main');pane?.dispatchEvent(new CustomEvent('tessera:table-view-open',{detail:{block,index}}));if(pane){const token={};scrollOwners.set(pane,token);scrollSession.current={pane,top:pane.scrollTop,left:pane.scrollLeft,changed:false,token,anchor:NaN};}layoutKey.current='';setTriggerFocused(false);setOpen(true);
 };
 useLayoutEffect(()=>{
  const root=host();if(!root)return;const pane=root.closest<HTMLElement>('main')??document.body;
  const other=(e:Event)=>{if(!(e instanceof CustomEvent))return;const v:unknown=e.detail;if(v&&typeof v==='object'&&('block'in v&&v.block!==block||'index'in v&&v.index!==index))close();};
  const focusFallback=(e:Event)=>{if(e instanceof CustomEvent&&e.detail===ordinal-1)(form.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')??trigger.current)?.focus({preventScroll:true});};
  pane.addEventListener('tessera:table-view-open',other);root.addEventListener('tessera:table-focus-controls',focusFallback);
  const find=()=>{
   const live=editor.current;
   if(live&&!live.isDestroyed&&live.state.doc.maybeChild(index)?.type.name==='table'){
    let position=0;for(let i=0;i<index;i++)position+=live.state.doc.child(i).nodeSize;
    const native=live.view.nodeDOM(position);if(native instanceof HTMLElement&&native.isConnected&&root.contains(native))return native.closest<HTMLElement>('.tableWrapper')??native;
   }
   const candidate=root.querySelector<HTMLElement>(`[data-rich-table-index="${index}"]`);return candidate?.closest<HTMLElement>('.tableWrapper')??candidate;
  };
  const measure=()=>{
   frame.current=0;const table=find();if(!table){lastGeometry.current=undefined;setGeometry(undefined);if(openRef.current)close(true);return;}
   table.classList.toggle('rich-table-empty-result',empty);
   const z=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1,vv=window.visualViewport;
   const viewport:Rect={left:(vv?.offsetLeft??0)/z,top:(vv?.offsetTop??0)/z,width:(vv?.width??window.innerWidth)/z,height:(vv?.height??window.innerHeight)/z};
   const lane=rect(pane.getBoundingClientRect(),z),tableRect=rect(table.getBoundingClientRect(),z);
   const boundaries=[viewport,lane];
   for(let parent=root.parentElement;parent&&parent!==document.body;parent=parent.parentElement){const style=getComputedStyle(parent);if(/hidden|clip|auto|scroll/.test(style.overflow+style.overflowY+style.overflowX))boundaries.push(rect(parent.getBoundingClientRect(),z));}
   const header=document.querySelector<HTMLElement>('.topbar');if(header){const box=header.getBoundingClientRect();if(box.top<=0&&box.bottom>0){const top=Math.max(viewport.top,box.bottom/z);boundaries.push({left:viewport.left,top,width:viewport.width,height:Math.max(0,viewport.top+viewport.height-top)});}}
   const tableClips=[tableRect];
   // Inner block disclosure clips table visibility, while the controls may float
   // outside that block within their application pane.
   for(let parent=table.parentElement;parent&&parent!==root.parentElement;parent=parent.parentElement){const style=getComputedStyle(parent);if(/hidden|clip|auto|scroll/.test(style.overflow+style.overflowY+style.overflowX))tableClips.push(rect(parent.getBoundingClientRect(),z));}
   const bounds=intersectRects(boundaries),t=intersectRects(tableClips);
   const grid=table instanceof HTMLTableElement?table:table.querySelector('table');
   let contextHeight=0,visibleRows=0;
   for(const row of grid?.rows??[]){
    if(row.style.display==='none')continue;
    contextHeight+=row.getBoundingClientRect().height/z;
    if(++visibleRows===2)break;
   }
   const reserve=Math.max(44,contextHeight);
   let next=placeTableView({pane:bounds,table:t,panel:{width:320,height:320},reserve,previous:previous.current,buttonSize:matchMedia('(pointer:coarse)').matches?44:30});
   let layerBounds=bounds,layoutChanged=false;
   if(openRef.current){
    const escaped=CSS.escape(block),reader=`[data-block="${escaped}"].rich-readonly > .tableWrapper[data-rich-table-index="${index}"]`,native=`[data-block="${escaped}"].rich-block[contenteditable="true"] > .tableWrapper:nth-child(${index+1})`;
    const row=`[data-testid="block-row"][data-uuid="${escaped}"]`;let selector=`${row} ${reader},${row} ${native}`;
    // A selector must name this exact native node/reader wrapper, never another occurrence.
    const targets=document.querySelectorAll<HTMLElement>(selector);if(targets.length!==1||targets[0]!==table){
     // Embedded panes can render the same UUID twice. Resolve the actual owned DOM
     // path rather than allowing a UUID selector to reserve space in both panes.
     const path=exactPath(table);if(!path||!root.contains(table)){close(true);return;}
     selector=path;
    }
    const panePath=exactPath(pane),rootPath=exactPath(root);if(!panePath||!rootPath){close(true);return;}
    const tableCSS=getComputedStyle(table),applied=Number.parseFloat(tableCSS.getPropertyValue('--rich-table-space'))||0,baseline={...tableRect,top:tableRect.top-applied};
    const body=form.current?.querySelector<HTMLElement>('.rich-table-view-dialog-body'),bodyCSS=body?getComputedStyle(body):undefined,formCSS=form.current?getComputedStyle(form.current):undefined;
    const padding=(parseFloat(bodyCSS?.paddingTop??'0')||0)+(parseFloat(bodyCSS?.paddingBottom??'0')||0),border=(parseFloat(formCSS?.borderTopWidth??'0')||0)+(parseFloat(formCSS?.borderBottomWidth??'0')||0),headerHeight=(heading.current?.getBoundingClientRect().height??35)/z,footerHeight=(footer.current?.getBoundingClientRect().height??25)/z,contentHeight=(natural.current?.getBoundingClientRect().height??258)/z;
    const height=naturalPanelHeight({content:contentHeight,padding,header:headerHeight,footer:footerHeight,border}),minimumHeight=headerHeight+footerHeight+border+Math.min(120,contentHeight+padding),key=JSON.stringify([viewport.width,viewport.height,viewport.top,lane.width,height,minimumHeight,reserve]);
    const session=scrollSession.current;if(session&&!Number.isFinite(session.anchor))session.anchor=Math.max(baseline.top,lane.top,viewport.top);
    layoutChanged=layoutKey.current!==key;
    const placed=placeTableWorkspace({window:viewport,lane,table:baseline,panel:{width:320,height,minimumHeight},reserve,...(layoutKey.current===key?{space:spaceRef.current}:{}),...(session?{anchorTop:session.anchor-(pane.scrollTop-session.top)}:{})});
    layoutKey.current=key;spaceRef.current=placed.space;
    const margin=parseFloat(tableCSS.marginTop)||0,prior=table.previousElementSibling,previousMargin=prior?parseFloat(getComputedStyle(prior).marginBottom)||0:0,baseMargin=Math.max(margin-applied,previousMargin);
    const fixed='.basic-block-view:not([data-basic-mode="full"]) .basic-content-slot .rich-block';
    const css=`${panePath}{overflow-anchor:none}${selector}{--rich-table-space:${placed.space}px;margin-block-start:${baseMargin+placed.space}px!important}${rootPath} ${fixed},${rootPath}${fixed}{height:calc(var(--basic-height) + ${placed.space}px)!important}`;
    setSpaceStyle(old=>old===css?old:css);
    layerBounds=intersectRects([{...viewport,left:Math.max(viewport.left,lane.left),width:Math.max(0,Math.min(viewport.left+viewport.width,lane.left+lane.width)-Math.max(viewport.left,lane.left))}]);
    const workspace={left:tableRect.left,top:placed.panel.top,width:tableRect.width,height:Math.max(placed.panel.height,tableRect.top+tableRect.height-placed.panel.top)};
    const projected={...tableRect,top:baseline.top+placed.space};
    const resizing=layoutChanged||Math.abs(placed.space-applied)>1;
    const visible=placed.mode==='workspace'?intersectRects([viewport,lane,workspace]).height>0:
     next.visible||resizing&&intersectRects([bounds,projected]).height>0;
    next={...next,...placed,visible};
    if(resizing&&!frame.current)frame.current=requestAnimationFrame(measure);
   }
   if(openRef.current)previous.current=next.mode;
   if(!sameRect(lastBounds.current,layerBounds)){lastBounds.current=layerBounds;setPaneBounds(layerBounds);}
   const prior=lastGeometry.current;
   if(prior?.mode!==next.mode||prior.visible!==next.visible||prior.space!==next.space||!sameRect(prior.button,next.button)||!sameRect(prior.panel,next.panel)){
    lastGeometry.current=next;setGeometry(next);
   }
   const live=editor.current;setSelected(!!live&&!live.isDestroyed&&live.state.selection.$from.index(0)===index);
   if(openRef.current&&!next.visible)close(true);
   if(openRef.current&&!layoutChanged&&form.current?.contains(document.activeElement)){
    const focus=document.activeElement?.getBoundingClientRect();
    if(focus&&(focus.bottom/z<=layerBounds.top||focus.top/z>=layerBounds.top+layerBounds.height)){
     if(next.mode==='workspace')layer.current?.focus({preventScroll:true});
     else close(true);
    }
   }
  };
  const schedule=()=>{if(!frame.current)frame.current=requestAnimationFrame(measure);};
  const scroll=(e:Event)=>{const s=scrollSession.current;if(s&&e.target===s.pane&&s.pane.scrollTop!==s.top)s.changed=true;schedule();};
  const move=(e:PointerEvent)=>{pointer.current={x:e.clientX,y:e.clientY};};
  const leave=()=>{clearTimeout(delay.current);delay.current=setTimeout(()=>{const point=pointer.current,hit=point?document.elementFromPoint(point.x,point.y):null;setHover(!!hit&&(!!find()?.contains(hit)||!!layer.current?.contains(hit)));},200);};hoverExit.current=leave;
  const over=(e:PointerEvent)=>{move(e);if(e.target instanceof Element&&find()?.contains(e.target)){clearTimeout(delay.current);setHover(true);}};
  const out=(e:PointerEvent)=>{move(e);const next=e.relatedTarget;if(next instanceof Node&&(find()?.contains(next)||layer.current?.contains(next))){clearTimeout(delay.current);return;}leave();};
  const emptyNavigation=(event:KeyboardEvent)=>{
   if(!empty||!(event.ctrlKey||event.metaKey)||event.shiftKey||event.altKey||!['Home','End'].includes(event.key))return;
   const live=editor.current;if(!live||live.isDestroyed||live.view.composing||!(event.target instanceof Node)||!live.view.dom.contains(event.target))return;
   const rows=find()?.querySelectorAll('tr');if(!rows?.length||Array.from(rows).some(row=>getComputedStyle(row).display!=='none'))return;
   const external:number[]=[];live.state.doc.forEach((node,position)=>{if(node.isTextblock)external.push(position+1);});
   event.preventDefault();event.stopPropagation();const target=event.key==='Home'?external[0]:external.at(-1);
   if(target!==undefined){live.commands.setTextSelection(target);live.view.focus();}
   else{live.commands.selectAll();(form.current?.querySelector<HTMLButtonElement>('button')??trigger.current)?.focus({preventScroll:true});}
  };
  root.addEventListener('pointerover',over);root.addEventListener('pointerout',out);document.addEventListener('pointermove',move,true);document.addEventListener('scroll',scroll,true);window.addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);
  const observer=new ResizeObserver(schedule);observer.observe(root);observer.observe(pane);const table=find();if(table)observer.observe(table);if(natural.current)observer.observe(natural.current);if(heading.current)observer.observe(heading.current);if(footer.current)observer.observe(footer.current);
  const mutations=new MutationObserver(schedule);mutations.observe(root,{subtree:true,childList:true});mutations.observe(document.documentElement,{attributes:true,attributeFilter:['style']});
  // The reader may mount this controller before the native editor instance exists.
  document.addEventListener('selectionchange',schedule);root.addEventListener('focusin',schedule);root.addEventListener('keyup',schedule);root.addEventListener('keydown',emptyNavigation,true);
  const live=editor.current;
  // The native editor already maps its inactive selection through row permutations,
  // visibility changes and Undo. Reuse that selection instead of a stale position.
  const transaction=()=>{if(openRef.current&&live&&!live.isDestroyed)bookmark.current=live.state.selection.getBookmark();schedule();};
  live?.on('selectionUpdate',schedule);live?.on('transaction',transaction);measure();
  return()=>{cancelAnimationFrame(frame.current);frame.current=0;clearTimeout(delay.current);if(hoverExit.current===leave)hoverExit.current=undefined;document.removeEventListener('pointermove',move,true);observer.disconnect();mutations.disconnect();root.removeEventListener('pointerover',over);root.removeEventListener('pointerout',out);root.removeEventListener('focusin',schedule);root.removeEventListener('keyup',schedule);root.removeEventListener('keydown',emptyNavigation,true);document.removeEventListener('selectionchange',schedule);pane.removeEventListener('tessera:table-view-open',other);root.removeEventListener('tessera:table-focus-controls',focusFallback);document.removeEventListener('scroll',scroll,true);window.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('scroll',schedule);live?.off('selectionUpdate',schedule);live?.off('transaction',transaction);};
 },[host,index,ordinal,block,editor,empty,open]);
 useLayoutEffect(()=>{if(open)form.current?.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true});},[open]);
 const workspace=open&&geometry?.mode==='workspace';
 useEffect(()=>{
  const dialog=form.current,body=dialog?.querySelector<HTMLElement>('.rich-table-view-dialog-body');
  if(!workspace||!dialog||!body)return;
  const onWheel=(event:WheelEvent)=>{
   const session=scrollSession.current;
   if(session&&session.pane.isConnected&&scrollOwners.get(session.pane)===session.token){
    forwardWorkspaceWheel(event,body,session.pane,session.top);
   }
  };
  dialog.addEventListener('wheel',onWheel,{passive:false});
  return()=>dialog.removeEventListener('wheel',onWheel);
 },[workspace]);
 useEffect(()=>{if(!open)return;const root=host(),pane=root?.closest<HTMLElement>('main');
  const outside=(e:PointerEvent)=>{if(!(e.target instanceof Node))return;const targetPane=e.target instanceof Element?e.target.closest('main'):e.target.parentElement?.closest('main');if(targetPane&&targetPane!==pane)return;if(!layer.current?.contains(e.target))close();};document.addEventListener('pointerdown',outside,true);
  const separate=geometry?.mode==='separate',inerted:HTMLElement[]=[];
  if(separate&&pane)for(const child of Array.from(pane.children)){if(child instanceof HTMLElement&&!child.contains(layer.current)&&!child.inert){child.inert=true;inerted.push(child);}}
  return()=>{document.removeEventListener('pointerdown',outside,true);for(const child of inerted)child.inert=false;};
 },[open,geometry?.mode,host]);
 if(!geometry||!paneBounds||!geometry.visible)return null;
 const visible=hover||triggerFocused||selected||active||empty||open||matchMedia('(pointer:coarse)').matches;
 const relative=(r:Rect)=>({left:r.left-paneBounds.left,top:r.top-paneBounds.top,width:r.width,height:r.height});
 return createPortal(<div ref={layer} className="rich-table-view-layer" data-rich-table-view-controls data-table-owner-block={block} data-table-owner-index={index} tabIndex={open&&geometry.mode==='workspace'?-1:undefined} style={{left:paneBounds.left,top:paneBounds.top,width:paneBounds.width,height:paneBounds.height}} onKeyDown={e=>{if(e.target===e.currentTarget&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}}} onMouseDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} onPointerEnter={e=>{pointer.current={x:e.clientX,y:e.clientY};clearTimeout(delay.current);setHover(true);}} onPointerLeave={e=>{pointer.current={x:e.clientX,y:e.clientY};hoverExit.current?.();}}>
  {open&&<style data-table-space={block+':'+index}>{spaceStyle}</style>}
  {!open&&<button ref={trigger} className="rich-table-view-trigger" data-table-view-trigger aria-label={`Вид таблицы ${ordinal}`} aria-haspopup="dialog" aria-describedby={`table-view-status-${block}-${index}`} aria-expanded={false} onFocus={()=>setTriggerFocused(true)} onBlur={()=>setTriggerFocused(false)} style={{...relative(geometry.button),visibility:visible?'visible':'hidden'}} onPointerDown={e=>{if(editor.current?.view.composing)e.preventDefault();}} onClick={show}>⋯{active&&<span aria-label="Личный вид активен">•</span>}</button>}
  {!open&&<div id={`table-view-status-${block}-${index}`} className="rich-table-view-live-status--closed">{status}</div>}
  {empty&&!open&&<div className="rich-table-view-recovery" style={{left:geometry.button.left-paneBounds.left,top:Math.max(0,geometry.button.top-paneBounds.top+geometry.button.height)}}><button type="button" onClick={onReveal}>Показать всё</button></div>}
  {open&&<div ref={form} className="rich-table-view-dialog" role="dialog" aria-label={`${geometry.mode==='separate'?'Настройки':'Вид'} таблицы ${ordinal}`} aria-modal={geometry.mode==='separate'||undefined} style={relative(geometry.panel)} onKeyDown={e=>{
   e.stopPropagation();if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();close(true);}
   if(e.key==='Tab'&&geometry.mode==='separate'){const controls=Array.from(form.current?.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled),input:not(:disabled),textarea:not(:disabled)')??[]).filter(el=>el.getClientRects().length);const at=controls.indexOf(document.activeElement as HTMLElement);if(e.shiftKey&&at<=0){e.preventDefault();controls.at(-1)?.focus();}else if(!e.shiftKey&&at===controls.length-1){e.preventDefault();controls[0]?.focus();}}
  }}>
   <header ref={heading}><span>Вид таблицы {ordinal}</span><button type="button" aria-label={geometry.mode==='separate'?'Вернуться к таблице':'Закрыть вид таблицы'} onClick={()=>close(true)}>×</button></header>
   <div className="rich-table-view-dialog-body"><div ref={natural}>{children}<div id={`table-view-status-${block}-${index}`}>{status}</div></div></div>
   <button ref={footer} type="button" onClick={()=>{returnCell.current=true;close();}}>Вернуться к ячейке</button>
  </div>}
 </div>,open?document.body:host()?.closest('main')??document.body);
}
