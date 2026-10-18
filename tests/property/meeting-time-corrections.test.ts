import {expect,it} from 'vitest';import fc from 'fast-check';
import {createMeetingRange,editMeetingTime} from '../../apps/web/src/meeting-range-draft.js';
import {chooseTimePart} from '../../apps/web/src/meeting-time-values.js';
const clock=(n:number)=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
const minutes=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3));
it('MT02 arbitrary saved valid end is shifted with the start and keeps exact elapsed duration',()=>{
 fc.assert(fc.property(fc.integer({min:0,max:1439}),fc.integer({min:0,max:1439}),fc.integer({min:0,max:1439}),(oldStart,duration,newStart)=>{
  const total=oldStart+duration,d=editMeetingTime(createMeetingRange(clock(oldStart),clock(total%1440),0,Math.floor(total/1440)),0,clock(newStart));
  expect(d.start.text).toBe(clock(newStart));expect(minutes(d.end.text)+1440*d.end.dayOffset-newStart).toBe(duration);expect(d.end.source).toBe('auto');
 }),{seed:20261018,numRuns:200});
});
it('MT01 every minute-first activation retains09 and a canonical clock',()=>{
 for(let m=0;m<60;m++)expect(chooseTimePart('','minute',m)).toBe(`09:${String(m).padStart(2,'0')}`);
});
