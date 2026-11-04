import {expect,it} from 'vitest';import fc from 'fast-check';import {journalBlockMetadataSchema} from '@tessera-ts/domain';
const clock=(n:number)=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
it('validates each positive sub-day range in either journal-relative midnight direction',()=>{
 fc.assert(fc.property(fc.integer({min:0,max:1439}),fc.integer({min:1,max:1439}),fc.boolean(),(anchor,d,start)=>{
 const a=start?anchor:anchor-d,b=start?anchor+d:anchor,offset=(n:number)=>Math.floor(n/1440),time=(n:number)=>clock((n%1440+1440)%1440);
 expect(journalBlockMetadataSchema.safeParse({kind:'meeting',meetingStart:time(a),meetingEnd:time(b),meetingStartDayOffset:offset(a),meetingEndDayOffset:offset(b)}).success).toBe(true);
 }),{numRuns:300});
});
