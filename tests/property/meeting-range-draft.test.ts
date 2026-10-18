import {expect,it} from 'vitest';import fc from 'fast-check';
import {createMeetingRange,editMeetingTime,editMeetingDuration} from '../../apps/web/src/meeting-range-draft.js';
import {isOptionalTime24} from '../../apps/web/src/time-input-24.js';
const clock=(n:number)=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
const minutes=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3));
it('either direction keeps exact elapsed duration and HH24 for arbitrary midnight crossings',()=>{
 fc.assert(fc.property(fc.integer({min:0,max:1439}),fc.integer({min:1,max:1439}),fc.boolean(),(n,duration,start)=>{
 const r=editMeetingTime(editMeetingDuration(createMeetingRange(),String(duration)),start?0:1,clock(n));
 expect(minutes(r.end.text)+r.end.dayOffset*1440-minutes(r.start.text)-r.start.dayOffset*1440).toBe(duration);
 expect(r.start.text).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);expect(r.end.text).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
 }),{numRuns:300});
});
it('invalid opposite drafts remain raw while valid saved ends follow the new start anchor',()=>{
 fc.assert(fc.property(fc.string({minLength:1}),fc.integer({min:1,max:1439}),(raw,d)=>{
 const r=editMeetingDuration(editMeetingTime(createMeetingRange('',raw),0,'09:00'),String(d));
 if(isOptionalTime24(raw)){expect(r.end.text).toBe(clock((540+d)%1440));expect(r.end.dayOffset).toBe(Math.floor((540+d)/1440));}else expect(r.end.text).toBe(raw);
 }),{numRuns:150});
});
