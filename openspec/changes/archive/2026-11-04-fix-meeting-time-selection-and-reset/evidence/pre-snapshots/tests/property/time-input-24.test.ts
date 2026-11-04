import {expect,it} from 'vitest';
import fc from 'fast-check';
import {journalBlockMetadataSchema} from '@tessera-ts/domain';
it('accepts every canonical minute and only empty or exact24-hour HH:mm drafts',async()=>{
 const modulePath='../../apps/web/src/time-input-24.js';
 const {isOptionalTime24}=await import(modulePath) as {isOptionalTime24(value:string):boolean};
 expect(isOptionalTime24('')).toBe(true);
 for(let hour=0;hour<24;hour++)for(let minute=0;minute<60;minute++){
  const value=`${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`;expect(isOptionalTime24(value)).toBe(true);expect(journalBlockMetadataSchema.safeParse({kind:'meeting',meetingStart:value}).success).toBe(true);
 }
 for(const value of ['1','13:','24:00','12:60','9:30','13:05 PM','13:05\n','-1:00',' 00:00'])expect(isOptionalTime24(value)).toBe(false);
 fc.assert(fc.property(fc.string({maxLength:12}),value=>{
  const hour=Number(value.slice(0,2)),minute=Number(value.slice(3));
  const expected=value===''||(value.length===5&&value[2]===':'&&[...value.slice(0,2),...value.slice(3)].every(char=>char>='0'&&char<='9')&&hour<24&&minute<60);
  expect(isOptionalTime24(value)).toBe(expected);
 }),{numRuns:200});
});
