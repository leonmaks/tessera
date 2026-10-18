import {useEffect,useRef,useState} from 'react';
import {meetingTimeLoader} from './meeting-time-loader.js';
import {TimeInput24} from './time-input-24.js';
import {dayOffsetLabel} from './meeting-range-draft.js';

export interface MeetingTimeProps {
 value:readonly[string,string];
 dayOffsets?:readonly[number,number];
 onChange(index:0|1,value:string):void;
 single?:boolean;
 label?:string;
 disabled?:boolean;
 autoFocus?:boolean;
 onBlur?:()=>void;
}
export function LazyMeetingTime({active,onActivate,...props}:MeetingTimeProps&{active:boolean;onActivate?:()=>void}){
 const root=useRef<HTMLDivElement>(null),focusOnReady=useRef(false);
 const [module,setModule]=useState(meetingTimeLoader.peek),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{
  if(!active||module)return;let mounted=true;setError(false);
  void meetingTimeLoader.load().then(loaded=>{
   if(!mounted)return;focusOnReady.current=!!root.current?.contains(document.activeElement);setModule(loaded);
  },()=>{if(mounted)setError(true);});
  return()=>{mounted=false;};
 },[active,module,attempt]);
 const Picker=module?.MeetingTimePicker;
 const input=(index:0|1)=><TimeInput24 aria-label={props.single?props.label:index===0?'Начало':'Завершение'} value={props.value[index]} disabled={props.disabled} onFocus={()=>{focusOnReady.current=true;onActivate?.();}} onBlur={props.onBlur} onChange={event=>props.onChange(index,event.target.value)}/>;
 return <div className={`tessera-time-control${props.single?' tessera-time-single':''}`} ref={root}>
  {active&&Picker?<Picker {...props} autoFocus={focusOnReady.current}/>:props.single?input(0):<>{([0,1]as const).map(index=><label key={index}>{index===0?'Начало':'Завершение'}{input(index)}{!!props.dayOffsets?.[index]&&<span className="tessera-time-day">{dayOffsetLabel(props.dayOffsets[index])}</span>}</label>)}</>}
  {active&&!Picker&&(error?<div className="tessera-time-load-error"><span role="status">Не удалось загрузить выбор времени. Можно продолжать ввод.</span><button type="button" onClick={()=>setAttempt(n=>n+1)}>Повторить загрузку</button></div>:<span role="status" className="tessera-time-loading">Загрузка выбора времени…</span>)}
 </div>;
}
