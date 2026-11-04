import {createContext,forwardRef,useContext,useId,useRef} from 'react';
import type {InputHTMLAttributes} from 'react';
import {ConfigProvider,TimePicker} from 'antd';
import ruRU from 'antd/es/locale/ru_RU.js';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat.js';
import 'dayjs/locale/ru.js';
import type {MeetingTimeProps} from './lazy-meeting-time.js';
import {isOptionalTime24,TimeInput24} from './time-input-24.js';
import {DirectionalArrowIcon} from './icons.js';

dayjs.extend(customParseFormat);
const DraftContext=createContext<MeetingTimeProps|null>(null);
/** rc-picker owns keyboard/column navigation; the caller retains exact editable text. */
const DraftInput=forwardRef<HTMLInputElement,InputHTMLAttributes<HTMLInputElement>&{'date-range'?:string}>((props,ref)=>{
 const draft=useContext(DraftContext);if(!draft)throw new Error('Missing time draft context');
 const index=props['date-range']==='end'?1:0,value=draft.value[index];
 return <TimeInput24 {...props} ref={ref} value={value} aria-label={draft.single?draft.label:index===0?'Время начала':'Время завершения'} onChange={event=>{
  draft.onChange(index,event.target.value);
  if(isOptionalTime24(event.target.value))props.onChange?.(event);
 }} onBlur={event=>{props.onBlur?.(event);draft.onBlur?.();}}/>;
});
const components={input:DraftInput};
// NodeNext sees Ant's CJS declaration wrapper; Vite consumes the ESM locale directly.
const locale=ruRU.default??ruRU;
const theme={token:{fontFamily:'Inter',fontSize:12,colorPrimary:'rgb(89, 122, 97)',colorText:'#29372b',colorTextPlaceholder:'#7c8b71',colorBgContainer:'#f1f4ee',colorBgElevated:'#fafbf8',colorBorder:'#dce4d7',colorSplit:'#dce4d7',controlItemBgHover:'#eef2ea',controlItemBgActive:'rgb(231, 236, 228)',borderRadius:3,controlHeight:28,lineWidth:1},components:{DatePicker:{timeColumnHeight:168,timeCellHeight:28,activeBorderColor:'rgb(89, 122, 97)',hoverBorderColor:'rgb(89, 122, 97)',cellActiveWithRangeBg:'rgb(231, 236, 228)'}}};
const parse=(value:string)=>value&&isOptionalTime24(value)?dayjs(value,'HH:mm',true):null;
export function MeetingTimePicker(props:MeetingTimeProps){
 const root=useRef<HTMLDivElement>(null),ids=useId();
 const common={format:'HH:mm',use12Hours:false,needConfirm:false,preserveInvalidOnBlur:true,showNow:false,minuteStep:1 as const,disabled:props.disabled??false,autoFocus:props.autoFocus??false,defaultOpen:props.autoFocus??false,components,
  getPopupContainer:()=>root.current!,classNames:{popup:{root:'tessera-time-popup'}}};
 return <ConfigProvider locale={locale} theme={theme}><DraftContext value={props}><div ref={root} className="tessera-time-picker">
  {!props.single&&<div className="tessera-time-labels"><label htmlFor={`${ids}-start`}>Время начала</label><label htmlFor={`${ids}-end`}>Время завершения</label></div>}
  {props.single?<TimePicker {...common} value={parse(props.value[0])} placeholder="ЧЧ:ММ" aria-label={props.label} onCalendarChange={date=>{if(!Array.isArray(date))props.onChange(0,date?.format('HH:mm')??'');}} onChange={date=>{if(!date)props.onChange(0,'');}}/>:<TimePicker.RangePicker {...common} id={{start:`${ids}-start`,end:`${ids}-end`}} allowEmpty={[true,true]} order={false} separator={<DirectionalArrowIcon size={10}/>} value={[parse(props.value[0]),parse(props.value[1])]} placeholder={['ЧЧ:ММ','ЧЧ:ММ']} onCalendarChange={(dates,_text,info)=>{const index=info.range==='start'?0:1;props.onChange(index,dates[index]?.format('HH:mm')??'');}} onChange={dates=>{if(!dates){props.onChange(0,'');props.onChange(1,'');}}}/>}
 </div></DraftContext></ConfigProvider>;
}
