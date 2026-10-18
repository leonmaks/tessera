import {isOptionalTime24} from './time-input-24.js';
type Source='empty'|'manual'|'auto';
export interface MeetingBound {text:string;dayOffset:number;source:Source;}
export interface MeetingRangeDraft {start:MeetingBound;end:MeetingBound;duration:string;durationEdited:boolean;anchor:0|1|null;}
const minutes=(text:string)=>text&&isOptionalTime24(text)?Number(text.slice(0,2))*60+Number(text.slice(3)):null;
const durationValue=(text:string)=>/^\d+$/.test(text)&&Number(text)>=1&&Number(text)<=1439?Number(text):null;
export function createMeetingRange(start='',end='',startDayOffset=0,endDayOffset=0):MeetingRangeDraft{
 const a=minutes(start),b=minutes(end),difference=a===null||b===null?null:b+endDayOffset*1440-a-startDayOffset*1440;
 return {start:{text:start,dayOffset:start?startDayOffset:0,source:start?'manual':'empty'},end:{text:end,dayOffset:end?endDayOffset:0,source:end?'manual':'empty'},duration:difference!==null&&difference>=0&&difference<1440?String(difference):'30',durationEdited:false,anchor:null};
}
export function durationError(draft:MeetingRangeDraft):string{
 return durationValue(draft.duration)!==null||(!draft.durationEdited&&draft.duration==='0')?'':'Длительность: введите целое число от1 до1439 минут';
}
function calculate(draft:MeetingRangeDraft,shiftEnd=false):MeetingRangeDraft{
 if(draft.anchor===null)return draft;const key=draft.anchor===0?'start':'end',opposite=draft.anchor===0?'end':'start',bound=draft[key],other=draft[opposite],n=minutes(bound.text),duration=durationValue(draft.duration)??(!draft.durationEdited&&draft.duration==='0'?0:null);
 if(n===null||duration===null||(other.source==='manual'&&!(shiftEnd&&minutes(other.text)!==null)))return draft;
 const total=n+bound.dayOffset*1440+(draft.anchor===0?duration:-duration),dayOffset=Math.floor(total/1440);if(dayOffset< -1||dayOffset>1)return draft;
 const time=(total%1440+1440)%1440,text=`${String(Math.floor(time/60)).padStart(2,'0')}:${String(time%60).padStart(2,'0')}`;
 return {...draft,[opposite]:{text,dayOffset,source:'auto'}};
}
export function editMeetingTime(draft:MeetingRangeDraft,index:0|1,text:string):MeetingRangeDraft{
 const key=index===0?'start':'end',bound:MeetingBound={text,dayOffset:text?draft[key].dayOffset:0,source:text?'manual':'empty'},next={...draft,[key]:bound,anchor:index};
 return text?calculate(next,index===0):next;
}
export function editMeetingDuration(draft:MeetingRangeDraft,duration:string):MeetingRangeDraft{return calculate({...draft,duration,durationEdited:true});}
export const dayOffsetLabel=(offset:number)=>offset===1?'следующий день':offset===-1?'предыдущий день':'';
