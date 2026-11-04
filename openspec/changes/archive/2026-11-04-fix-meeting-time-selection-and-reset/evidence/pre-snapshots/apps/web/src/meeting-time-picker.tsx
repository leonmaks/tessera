import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import type {KeyboardEvent} from 'react';
import type {MeetingTimeProps} from './lazy-meeting-time.js';
import {TimeInput24} from './time-input-24.js';
import {chooseTimePart,timePart} from './meeting-time-values.js';
import type {TimePart} from './meeting-time-values.js';
import {DirectionalArrowIcon} from './icons.js';
import {dayOffsetLabel} from './meeting-range-draft.js';

function TimeColumn({part,value,label,disabled,choose}:{part:TimePart;value:string;label:string;disabled:boolean;choose(choice:number):void}){
 const values=part==='hour'?Array.from({length:24},(_,n)=>n):[0,15,30,45],selected=timePart(value,part),selectedIndex=selected===null?-1:values.indexOf(selected),initial=selectedIndex>=0?selectedIndex:part==='hour'?9:0;
 const [cursor,setCursor]=useState(initial),options=useRef<(HTMLButtonElement|null)[]>([]),list=useRef<HTMLDivElement>(null),id=useId(),count=values.length;
 useLayoutEffect(()=>{
  const box=list.current;if(!box)return;let visible=false;
  const initialize=()=>{
   if(!box.clientHeight){visible=false;return;}if(visible)return;visible=true;setCursor(initial);
   if(selectedIndex<0){box.scrollTop=part==='hour'?8*28:0;return;}
   const top=selectedIndex*28;box.scrollTop=Math.max(0,Math.min(box.scrollTop,top));if(top+28>box.scrollTop+box.clientHeight)box.scrollTop=top+28-box.clientHeight;
  };
  initialize();const observer=new ResizeObserver(initialize);observer.observe(box);return()=>observer.disconnect();
 },[selectedIndex,initial,part]);
 const key=(event:KeyboardEvent<HTMLDivElement>)=>{
  let next=cursor;
  switch(event.key){
   case 'ArrowUp':next=Math.max(0,cursor-1);break;
   case 'ArrowDown':next=Math.min(count-1,cursor+1);break;
   case 'Home':next=0;break;
   case 'End':next=count-1;break;
   case 'Enter':case ' ':event.preventDefault();event.stopPropagation();if(!disabled)choose(values[cursor]!);return;
   default:return;
  }
  event.preventDefault();event.stopPropagation();setCursor(next);options.current[next]?.focus({preventScroll:true});const box=list.current;if(box){const top=next*28;if(top<box.scrollTop)box.scrollTop=top;else if(top+28>box.scrollTop+box.clientHeight)box.scrollTop=top+28-box.clientHeight;}
 };
 return <section className="tessera-time-column">
  <div id={id} className="tessera-time-column-label">{part==='hour'?'Часы':'Минуты'}</div>
  <div ref={list} className="tessera-time-options" data-type={part} role="listbox" aria-label={label} aria-disabled={disabled} onKeyDown={key}>
   {values.map((choice,index)=><button type="button" key={choice} ref={node=>{options.current[index]=node;}} role="option" aria-selected={choice===selected} className="tessera-time-option" data-value={choice} data-cursor={index===cursor} tabIndex={index===cursor?0:-1} disabled={disabled} onFocus={()=>setCursor(index)} onClick={()=>choose(choice)}>{String(choice).padStart(2,'0')}</button>)}
  </div>
 </section>;
}

export function MeetingTimePicker(props:MeetingTimeProps){
 const root=useRef<HTMLDivElement>(null),panel=useRef<HTMLDivElement>(null),inputs=useRef<(HTMLInputElement|null)[]>([]),skipFocusOpen=useRef(false);
 const [active,setActive]=useState<0|1>(0),[open,setOpen]=useState(props.autoFocus??false),disabled=props.disabled??false;
 const labels:readonly[string,string]=[props.single?props.label??'Время встречи':'Начало','Завершение'];
 useLayoutEffect(()=>{
  if(!props.single||!open)return;const popup=panel.current,input=inputs.current[0];if(!popup||!input)return;
  const place=()=>{
   const zoom=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1,rect=input.getBoundingClientRect(),width=Math.min(256,window.innerWidth/zoom-16);
   popup.style.width=`${width}px`;popup.style.maxHeight=`${window.innerHeight/zoom-16}px`;
   const height=popup.getBoundingClientRect().height;
   popup.style.left=`${Math.max(8,Math.min(rect.left/zoom,window.innerWidth/zoom-width-8))}px`;
   const top=(rect.bottom+height+10>window.innerHeight?rect.top-height-6:rect.bottom+6)/zoom;
   popup.style.top=`${Math.max(8,Math.min(top,window.innerHeight/zoom-height/zoom-8))}px`;
  };
  popup.showPopover();place();const observer=new ResizeObserver(place);observer.observe(popup);const zoomObserver=new MutationObserver(place);zoomObserver.observe(document.documentElement,{attributes:true,attributeFilter:['style']});
  window.addEventListener('resize',place);document.addEventListener('scroll',place,true);
  return()=>{observer.disconnect();zoomObserver.disconnect();if(popup.matches(':popover-open'))popup.hidePopover();window.removeEventListener('resize',place);document.removeEventListener('scroll',place,true);};
 },[props.single,open]);
 useEffect(()=>{
  if(!props.single||!open)return;
  const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false);};
  const escape=(event:globalThis.KeyboardEvent)=>{if(event.key!=='Escape')return;event.preventDefault();event.stopPropagation();setOpen(false);skipFocusOpen.current=true;inputs.current[0]?.focus();queueMicrotask(()=>{skipFocusOpen.current=false;});};
  document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',escape,true);
  return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape,true);};
 },[props.single,open]);
 const field=(index:0|1)=><label className="tessera-time-field" data-active={active===index}>
  {!props.single&&<span className="tessera-time-label">{labels[index]}</span>}
  <span className="tessera-time-input-wrap">
   <TimeInput24 ref={node=>{inputs.current[index]=node;}} className="tessera-time-input" aria-label={labels[index]} value={props.value[index]} disabled={disabled} autoFocus={index===0&&(props.autoFocus??false)} onFocus={()=>{setActive(index);if(!skipFocusOpen.current)setOpen(true);}} onClick={()=>setOpen(true)} onBlur={props.onBlur} onChange={event=>props.onChange(index,event.target.value)}/>
   {props.value[index]&&<button type="button" className="tessera-time-clear" aria-label={props.single?'Очистить время':index===0?'Очистить начало':'Очистить завершение'} disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={()=>{props.onChange(index,'');inputs.current[index]?.focus();}}>×</button>}
  </span>
  {!props.single&&!!props.dayOffsets?.[index]&&<span className="tessera-time-day">{dayOffsetLabel(props.dayOffsets[index])}</span>}
 </label>;
 const suffix=props.single?'встречи':active===0?'начала':'завершения';
 return <div ref={root} className="tessera-time-picker" data-single={props.single??false}>
  <div className="tessera-time-fields">{field(0)}{!props.single&&<><span className="tessera-time-separator"><DirectionalArrowIcon size={10}/></span>{field(1)}</>}</div>
  <div ref={panel} className="tessera-time-popup" popover={props.single?'manual':undefined}>
   <div className="tessera-time-columns"><TimeColumn key={`hour-${active}`} part="hour" value={props.value[active]} label={`Часы ${suffix}`} disabled={disabled} choose={choice=>props.onChange(active,chooseTimePart(props.value[active],'hour',choice))}/><TimeColumn key={`minute-${active}`} part="minute" value={props.value[active]} label={`Минуты ${suffix}`} disabled={disabled} choose={choice=>props.onChange(active,chooseTimePart(props.value[active],'minute',choice))}/></div>
  </div>
 </div>;
}
