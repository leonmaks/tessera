import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {journalBlockMetadataSchema} from '@tessera-ts/domain';
import type {JournalBlockMetadata,JournalBlockMetadataPatch} from '@tessera-ts/domain';
import {LazyMeetingTime} from './lazy-meeting-time.js';

export interface BasicBlockMetadataProps {value:JournalBlockMetadata;onChange:(patch:JournalBlockMetadataPatch)=>Promise<void>;}
const dateText=(value:string|undefined)=>value?`${value.slice(8)}.${value.slice(5,7)}.${value.slice(0,4)}`:'…';
export function BasicBlockMetadata({value,onChange}:BasicBlockMetadataProps){
 const root=useRef<HTMLDivElement>(null),popover=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [draft,setDraft]=useState({start:'',end:''});
 const pending=useRef(false),current=useRef({value,draft,open,onChange});current.current={value,draft,open,onChange};
 const pair=(v:JournalBlockMetadata)=>v.kind==='meeting'?{start:v.meetingStart??'',end:v.meetingEnd??''}:{start:v.taskFrom??'',end:v.taskTo??''};
 const patchFor=(v:JournalBlockMetadata,d:typeof draft):JournalBlockMetadataPatch=>v.kind==='meeting'?{meetingStart:d.start||null,meetingEnd:d.end||null}:{taskFrom:d.start||null,taskTo:d.end||null};
 const submit=async(kind?:JournalBlockMetadata['kind'])=>{
  if(pending.current)return;const c=current.current;
  const patch:JournalBlockMetadataPatch={...(c.open?patchFor(c.value,c.draft):{}),...(kind?{kind}:{})};
  const candidate:Record<string,unknown>={...c.value};for(const[k,v]of Object.entries(patch)){if(v===null)delete candidate[k];else if(v!==undefined)candidate[k]=v;}
  const result=journalBlockMetadataSchema.safeParse(candidate);
  if(!result.success){setError(result.error.issues.map(issue=>issue.message).join('. '));return;}
  pending.current=true;setBusy(true);setError('');
  try{if(Object.keys(patch).length)await c.onChange(patch);setOpen(false);if(!kind)trigger.current?.focus();}
  catch(e){setError(e instanceof Error?e.message:'Не удалось сохранить. Повторите.');}
  finally{pending.current=false;setBusy(false);}
 };
 const submitRef=useRef(submit);submitRef.current=submit;
 useLayoutEffect(()=>{
  if(!open)return;const popup=popover.current,button=trigger.current;if(!popup||!button)return;
  const place=()=>{
   const rect=button.getBoundingClientRect(),zoom=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1;
   const width=Math.min(300,window.innerWidth/zoom-16);popup.style.width=`${width}px`;popup.style.maxHeight=`${window.innerHeight/zoom-16}px`;
   const height=popup.getBoundingClientRect().height||180;
   popup.style.left=`${Math.max(8,Math.min(rect.left/zoom,window.innerWidth/zoom-width-8))}px`;
   const top=(rect.bottom+height+10>window.innerHeight?rect.top-height-6:rect.bottom+6)/zoom;
   popup.style.top=`${Math.max(8,Math.min(top,window.innerHeight/zoom-height/zoom-8))}px`;
  };
  popup.showPopover();place();popup.querySelector('input')?.focus();
  const observer=new ResizeObserver(place);observer.observe(popup);
  const zoomObserver=new MutationObserver(place);zoomObserver.observe(document.documentElement,{attributes:true,attributeFilter:['style']});
  window.addEventListener('resize',place);document.addEventListener('scroll',place,true);
  return()=>{observer.disconnect();zoomObserver.disconnect();if(popup.matches(':popover-open'))popup.hidePopover();window.removeEventListener('resize',place);document.removeEventListener('scroll',place,true);};
 },[open]);
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(event.button!==0||!(event.target instanceof Node)||root.current?.contains(event.target))return;event.preventDefault();event.stopPropagation();void submitRef.current();};
  const click=(event:globalThis.MouseEvent)=>{if(current.current.open&&event.target instanceof Node&&!root.current?.contains(event.target)){event.preventDefault();event.stopPropagation();}};
  const key=(event:globalThis.KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();void submitRef.current();}};
  document.addEventListener('pointerdown',outside,true);document.addEventListener('click',click,true);document.addEventListener('keydown',key,true);
  return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('click',click,true);document.removeEventListener('keydown',key,true);};
 },[open]);
 const meeting=value.kind==='meeting',summary=meeting?(value.meetingStart||value.meetingEnd?`${value.meetingStart??'…'} — ${value.meetingEnd??'…'}`:'Указать время'):(value.taskFrom||value.taskTo?`${dateText(value.taskFrom)} — ${dateText(value.taskTo)}`:'Указать даты');
 return <div className="basic-block-metadata" ref={root}>
  <select aria-label="Тип блока" value={value.kind} disabled={busy} onChange={event=>{const kind=event.target.value;if(kind==='note'||kind==='meeting'||kind==='task')void submit(kind);}}><option value="note">Заметка</option><option value="meeting">Встреча</option><option value="task">Задача</option></select>
  {value.kind!=='note'&&<><button type="button" ref={trigger} className="basic-metadata-summary" aria-label={meeting?'Время встречи':'Даты задачи'} aria-expanded={open} disabled={busy} onClick={()=>{if(open){void submit();return;}setDraft(pair(value));setError('');setOpen(true);}}>{summary}</button>
   <div ref={popover} popover="manual" role="dialog" aria-label={meeting?'Время встречи':'Даты задачи'} className="basic-metadata-popover">
    <div className="basic-metadata-heading">{meeting?'Время встречи':'Даты задачи'}</div>
    {meeting?<LazyMeetingTime active={open} value={[draft.start,draft.end]} disabled={busy} onChange={(index,text)=>setDraft(d=>({...d,[index===0?'start':'end']:text}))}/>:<><label>С даты<input type="date" value={draft.start} disabled={busy} onChange={event=>setDraft(d=>({...d,start:event.target.value}))}/></label><label>По дату<input type="date" value={draft.end} disabled={busy} onChange={event=>setDraft(d=>({...d,end:event.target.value}))}/></label></>}
    {error&&<div role="alert" className="basic-metadata-error">{error}</div>}
    <button type="button" className="basic-metadata-done" disabled={busy} onClick={()=>void submit()}>{busy?'Сохранение…':'Готово'}</button>
   </div>
  </>}
  {error&&!open&&<span role="alert" className="basic-metadata-error">{error}</span>}
 </div>;
}
