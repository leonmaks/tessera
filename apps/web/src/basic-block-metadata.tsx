import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {journalBlockMetadataSchema} from '@tessera-ts/domain';
import type {JournalBlockMetadata,JournalBlockMetadataPatch} from '@tessera-ts/domain';
import {LazyMeetingTime} from './lazy-meeting-time.js';
import {createMeetingRange,editMeetingTime,editMeetingDuration,durationError,dayOffsetLabel} from './meeting-range-draft.js';
import {clampPopoverPosition} from './popover-position.js';
import type {PopoverPosition} from './popover-position.js';
import {DirectionalArrowIcon} from './icons.js';

const durations=[10,15,30,45,60,90,120];
function DurationControl({value,active,disabled,onChange}:{value:string;active:boolean;disabled:boolean;onChange:(text:string)=>void}){
 const [open,setOpen]=useState(false),[cursor,setCursor]=useState(2),options=useRef<(HTMLButtonElement|null)[]>([]),button=useRef<HTMLButtonElement>(null),root=useRef<HTMLDivElement>(null),panel=useRef<HTMLDivElement>(null),keyboardOpen=useRef(false);
 useLayoutEffect(()=>{
  if(!active){setOpen(false);return;}if(!open)return;
  const popup=panel.current,anchor=root.current?.querySelector('.basic-duration-input');if(!popup||!anchor)return;
  const place=()=>{
   const rect=anchor.getBoundingClientRect(),zoom=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1;
   const width=Math.min(Math.max(96,rect.width/zoom),window.innerWidth/zoom-16),height=Math.min(184,Math.max(0,rect.top/zoom-12));
   popup.style.width=`${width}px`;popup.style.maxHeight=`${height}px`;
   popup.style.left=`${Math.max(8,Math.min(rect.left/zoom,window.innerWidth/zoom-width-8))}px`;
   popup.style.top=`${Math.max(8,rect.top/zoom-popup.getBoundingClientRect().height/zoom-4)}px`;
  };
  popup.showPopover();place();if(keyboardOpen.current){keyboardOpen.current=false;options.current[cursor]?.focus({preventScroll:true});}
  const observer=new ResizeObserver(place);observer.observe(anchor);observer.observe(popup);
  const mutation=new MutationObserver(place),parent=root.current?.closest('[role=dialog]');if(parent)mutation.observe(parent,{attributes:true,attributeFilter:['style']});mutation.observe(document.documentElement,{attributes:true,attributeFilter:['style']});
  const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false);};
  const escape=(event:globalThis.KeyboardEvent)=>{if(event.key!=='Escape')return;event.preventDefault();event.stopPropagation();setOpen(false);button.current?.focus();};
  window.addEventListener('resize',place);document.addEventListener('scroll',place,true);document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',escape,true);
  return()=>{observer.disconnect();mutation.disconnect();if(popup.matches(':popover-open'))popup.hidePopover();window.removeEventListener('resize',place);document.removeEventListener('scroll',place,true);document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape,true);};
 },[active,open]);
 return <div ref={root} className="basic-duration" onKeyDown={event=>{if(open&&event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false);button.current?.focus();}}}>
  <label><span className="basic-duration-input"><input type="number" aria-label="Длительность" min={1} max={1439} step={1} value={value} disabled={disabled} onChange={event=>onChange(event.target.value)}/><span>мин</span><button type="button" ref={button} aria-label="Выбрать длительность" aria-haspopup="listbox" aria-expanded={active&&open} disabled={disabled} onClick={()=>{setCursor(Math.max(0,durations.indexOf(Number(value))));setOpen(v=>!v);}} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();keyboardOpen.current=true;setCursor(Math.max(0,durations.indexOf(Number(value))));setOpen(true);}}}><DirectionalArrowIcon direction={open?'up':'down'} size={8}/></button></span></label>
  {active&&open&&<div ref={panel} popover="manual" role="listbox" aria-label="Длительность в минутах" className="basic-duration-options" onKeyDown={event=>{
   let next=cursor;switch(event.key){case 'ArrowDown':next=Math.min(durations.length-1,cursor+1);break;case 'ArrowUp':next=Math.max(0,cursor-1);break;case 'Home':next=0;break;case 'End':next=durations.length-1;break;case 'Enter':case ' ':event.preventDefault();event.stopPropagation();onChange(String(durations[cursor]));setOpen(false);button.current?.focus();return;case 'Escape':event.preventDefault();event.stopPropagation();setOpen(false);button.current?.focus();return;default:return;}event.preventDefault();event.stopPropagation();setCursor(next);options.current[next]?.focus();
  }}>{durations.map((n,index)=><button key={n} ref={node=>{options.current[index]=node;}} type="button" role="option" aria-selected={value===String(n)} tabIndex={cursor===index?0:-1} disabled={disabled} onFocus={()=>setCursor(index)} onClick={()=>{onChange(String(n));setOpen(false);button.current?.focus();}}>{n}</button>)}</div>}
 </div>;
}

export interface BasicBlockMetadataProps {value:JournalBlockMetadata;onChange:(patch:JournalBlockMetadataPatch)=>Promise<void>;}
const dateText=(value:string|undefined)=>value?`${value.slice(8)}.${value.slice(5,7)}.${value.slice(0,4)}`:'…';
export function BasicBlockMetadata({value,onChange}:BasicBlockMetadataProps){
 const root=useRef<HTMLDivElement>(null),popover=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[actionError,setActionError]=useState('');
 const [draft,setDraft]=useState({start:'',end:''});
 const [range,setRange]=useState(()=>createMeetingRange()),manualPosition=useRef<PopoverPosition|null>(null),placeRef=useRef<()=>void>(()=>{}),drag=useRef<{pointerId:number;x:number;y:number;left:number;top:number;zoom:number}|null>(null);
 const retained=useRef<Partial<Record<JournalBlockMetadata['kind'],{draft:typeof draft;range:typeof range;error:string}>>>({});
 const focusAfterReset=useRef(false);
 const restoreKindFocus=useRef(false);
 useLayoutEffect(()=>{
  if(busy||!restoreKindFocus.current)return;
  restoreKindFocus.current=false;
  // Temporarily disabling the select while saving moves keyboard focus to body.
  if(document.activeElement===document.body&&root.current?.closest(':popover-open')){
   root.current.querySelector('select')?.focus({preventScroll:true});
  }
 },[busy]);
 useLayoutEffect(()=>{if(!busy&&!open&&focusAfterReset.current){focusAfterReset.current=false;trigger.current?.focus();}},[busy,open]);
 const pending=useRef(false),current=useRef({value,draft,range,open,onChange});current.current={value,draft,range,open,onChange};
 const pair=(v:JournalBlockMetadata)=>v.kind==='meeting'?{start:v.meetingStart??'',end:v.meetingEnd??''}:{start:v.taskFrom??'',end:v.taskTo??''};
 const patchFor=(v:JournalBlockMetadata,d:typeof draft,r:typeof range):JournalBlockMetadataPatch=>v.kind==='meeting'?{meetingStart:r.start.text||null,meetingEnd:r.end.text||null,meetingStartDayOffset:r.start.dayOffset||null,meetingEndDayOffset:r.end.dayOffset||null}:{taskFrom:d.start||null,taskTo:d.end||null};
 const submit=async(kind?:JournalBlockMetadata['kind'])=>{
  if(pending.current)return;const c=current.current;
  const report=(message:string)=>{if(c.open)setError(message);else setActionError(message);};
  if(c.open&&c.value.kind==='meeting'&&durationError(c.range)){setError(durationError(c.range));return;}
  const patch:JournalBlockMetadataPatch={...(c.open?patchFor(c.value,c.draft,c.range):{}),...(kind?{kind}:{})};
  const candidate:Record<string,unknown>={...c.value};for(const[k,v]of Object.entries(patch)){if(v===null)delete candidate[k];else if(v!==undefined)candidate[k]=v;}
  const result=journalBlockMetadataSchema.safeParse(candidate);
  if(!result.success){report(result.error.issues.map(issue=>issue.message).join('. '));return;}
  restoreKindFocus.current=!!kind&&document.activeElement===root.current?.querySelector('select');
  pending.current=true;setBusy(true);setError('');setActionError('');
  try{if(Object.keys(patch).length)await c.onChange(patch);if(c.open)delete retained.current[c.value.kind];setOpen(false);if(!kind)trigger.current?.focus();}
  catch(e){report(e instanceof Error?e.message:'Не удалось сохранить. Повторите.');}
  finally{pending.current=false;setBusy(false);}
 };
 const submitRef=useRef(submit);submitRef.current=submit;
 const close=()=>{if(pending.current)return;const c=current.current;retained.current[c.value.kind]={draft:c.draft,range:c.range,error};setOpen(false);trigger.current?.focus();};
 const resetTime=async()=>{
  if(pending.current)return;pending.current=true;setBusy(true);setActionError('');
  try{
   await current.current.onChange({meetingStart:null,meetingEnd:null,meetingStartDayOffset:null,meetingEndDayOffset:null});
   delete retained.current.meeting;setRange(createMeetingRange());setError('');focusAfterReset.current=true;setOpen(false);
  }catch(e){setActionError(`Не удалось сбросить время: ${e instanceof Error?e.message:'Повторите попытку.'}`);}
  finally{pending.current=false;setBusy(false);}
 };
 useLayoutEffect(()=>{
  if(!open)return;const popup=popover.current,button=trigger.current;if(!popup||!button)return;
  const place=()=>{
   const rect=button.getBoundingClientRect(),zoom=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1;
   const width=Math.min(300,window.innerWidth/zoom-16);popup.style.width=`${width}px`;popup.style.maxHeight=`${window.innerHeight/zoom-16}px`;
   const height=popup.getBoundingClientRect().height||180;
   const top=(rect.bottom+height+10>window.innerHeight?rect.top-height-6:rect.bottom+6)/zoom;
   const position=clampPopoverPosition(manualPosition.current??{left:rect.left/zoom,top},width,height/zoom,window.innerWidth/zoom,window.innerHeight/zoom);
   popup.style.left=`${position.left}px`;popup.style.top=`${position.top}px`;if(manualPosition.current)manualPosition.current=position;
  };
  placeRef.current=place;
  popup.showPopover();place();popup.querySelector('input')?.focus();
  const observer=new ResizeObserver(place);observer.observe(popup);
  const zoomObserver=new MutationObserver(place);zoomObserver.observe(document.documentElement,{attributes:true,attributeFilter:['style']});
  window.addEventListener('resize',place);document.addEventListener('scroll',place,true);
  return()=>{observer.disconnect();zoomObserver.disconnect();drag.current=null;manualPosition.current=null;placeRef.current=()=>{};if(popup.matches(':popover-open'))popup.hidePopover();window.removeEventListener('resize',place);document.removeEventListener('scroll',place,true);};
 },[open]);
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(event.button!==0||!(event.target instanceof Node)||root.current?.contains(event.target))return;event.preventDefault();event.stopPropagation();void submitRef.current();};
  const click=(event:globalThis.MouseEvent)=>{if(current.current.open&&event.target instanceof Node&&!root.current?.contains(event.target)){event.preventDefault();event.stopPropagation();}};
  const key=(event:globalThis.KeyboardEvent)=>{if(event.key==='Escape'){if(popover.current?.querySelector('.basic-duration-options:popover-open'))return;event.preventDefault();event.stopPropagation();void submitRef.current();}};
  document.addEventListener('pointerdown',outside,true);document.addEventListener('click',click,true);document.addEventListener('keydown',key,true);
  return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('click',click,true);document.removeEventListener('keydown',key,true);};
 },[open]);
 const boundText=(text:string|undefined,offset:number|undefined)=>`${text??'…'}${offset?` (${dayOffsetLabel(offset)})`:''}`;
 const meeting=value.kind==='meeting',summary=meeting?(value.meetingStart||value.meetingEnd?`${boundText(value.meetingStart,value.meetingStartDayOffset)} — ${boundText(value.meetingEnd,value.meetingEndDayOffset)}`:'Указать время'):(value.taskFrom||value.taskTo?`${dateText(value.taskFrom)} — ${dateText(value.taskTo)}`:'Указать даты');
 return <div className="basic-block-metadata" ref={root}>
  <select aria-label="Тип блока" value={value.kind} disabled={busy} onChange={event=>{const kind=event.target.value;if(kind==='note'||kind==='meeting'||kind==='task')void submit(kind);}}><option value="note">Заметка</option><option value="meeting">Встреча</option><option value="task">Задача</option></select>
  {value.kind!=='note'&&<><button type="button" ref={trigger} className="basic-metadata-summary" aria-label={meeting?'Время встречи':'Даты задачи'} aria-expanded={open} disabled={busy} onClick={()=>{if(open){void submit();return;}const saved=retained.current[value.kind];setDraft(saved?.draft??pair(value));setRange(saved?.range??createMeetingRange(value.meetingStart,value.meetingEnd,value.meetingStartDayOffset,value.meetingEndDayOffset));setError(saved?.error??'');setActionError('');setOpen(true);}}>{summary}</button>{meeting&&(value.meetingStart||value.meetingEnd)&&<button type="button" className="basic-metadata-reset" aria-label="Сбросить время встречи" title="Сбросить время" disabled={busy} onMouseDown={event=>event.preventDefault()} onClick={()=>void resetTime()}><span aria-hidden="true">×</span></button>}
   <div ref={popover} popover="manual" role="dialog" aria-label={meeting?'Время встречи':'Даты задачи'} className="basic-metadata-popover" onPointerDown={event=>{
    const popup=event.currentTarget;if(event.button!==0||busy||!(event.target instanceof Element)||(event.target!==popup&&!event.target.closest('.basic-metadata-heading')))return;
    const rect=popup.getBoundingClientRect(),zoom=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1;
    if(popup.scrollHeight>popup.clientHeight&&event.clientX>=rect.left+(popup.clientLeft+popup.clientWidth)*zoom)return;
    event.preventDefault();popup.setPointerCapture(event.pointerId);drag.current={pointerId:event.pointerId,x:event.clientX,y:event.clientY,left:rect.left/zoom,top:rect.top/zoom,zoom};popup.dataset.dragging='true';
   }} onPointerMove={event=>{const d=drag.current;if(!d||d.pointerId!==event.pointerId)return;manualPosition.current={left:d.left+(event.clientX-d.x)/d.zoom,top:d.top+(event.clientY-d.y)/d.zoom};placeRef.current();}} onPointerUp={event=>{if(drag.current?.pointerId!==event.pointerId)return;drag.current=null;delete event.currentTarget.dataset.dragging;if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}} onPointerCancel={event=>{drag.current=null;delete event.currentTarget.dataset.dragging;}} onLostPointerCapture={event=>{drag.current=null;delete event.currentTarget.dataset.dragging;}}>
    <div className="basic-metadata-heading" title="Перетащите, чтобы переместить окно">{meeting?'Время встречи':'Даты задачи'}</div>
    {meeting?<LazyMeetingTime active={open} value={[range.start.text,range.end.text]} dayOffsets={[range.start.dayOffset,range.end.dayOffset]} disabled={busy} onChange={(index,text)=>{setError('');setRange(d=>editMeetingTime(d,index,text));}}/>:<><label>С даты<input type="date" value={draft.start} disabled={busy} onChange={event=>{setError('');setDraft(d=>({...d,start:event.target.value}));}}/></label><label>По дату<input type="date" value={draft.end} disabled={busy} onChange={event=>{setError('');setDraft(d=>({...d,end:event.target.value}));}}/></label></>}
    {open&&error&&<div role="alert" className="basic-metadata-error">{error}</div>}
    <div className="basic-metadata-footer"><button type="button" className="basic-metadata-close" disabled={busy} onClick={close}>Закрыть</button>{meeting&&<DurationControl active={open} value={range.duration} disabled={busy} onChange={text=>{setError('');setRange(d=>editMeetingDuration(d,text));}}/>}<button type="button" className="basic-metadata-done" disabled={busy} onClick={()=>void submit()}>{busy?'Сохранение…':'Готово'}</button></div>
   </div>
  </>}
  {actionError&&<span role="alert" className="basic-metadata-error">{actionError}</span>}
 </div>;
}
