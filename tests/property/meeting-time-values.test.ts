import {expect,it} from 'vitest';
import fc from 'fast-check';
import {chooseTimePart} from '../../apps/web/src/meeting-time-values.js';
import {isOptionalTime24} from '../../apps/web/src/time-input-24.js';
const pad=(value:number)=>String(value).padStart(2,'0');
it('preserves either companion for all1440 canonical times without dates or timezones',()=>{
 for(let hour=0;hour<24;hour++)for(let minute=0;minute<60;minute++){
  const value=`${pad(hour)}:${pad(minute)}`;expect(chooseTimePart(value,'hour',hour)).toBe(value);expect(chooseTimePart(value,'minute',minute)).toBe(value);
  expect(chooseTimePart(value,'hour',23)).toBe(`23:${pad(minute)}`);expect(chooseTimePart(value,'minute',59)).toBe(`${pad(hour)}:59`);
 }
});
it('a deliberate option always yields canonical HH24 even from an invalid or empty draft',()=>{
 fc.assert(fc.property(fc.string(),fc.integer({min:0,max:23}),fc.integer({min:0,max:59}),(draft,hour,minute)=>{
  expect(isOptionalTime24(chooseTimePart(draft,'hour',hour))).toBe(true);expect(isOptionalTime24(chooseTimePart(draft,'minute',minute))).toBe(true);
 }),{numRuns:200});
});
