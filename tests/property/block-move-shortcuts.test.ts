import {expect,it} from 'vitest';import fc from 'fast-check';
import {resolveBlockShortcut} from '../../apps/web/src/block-actions.js';
it('UM03 arbitrary produced characters retain Alt movement and reject retired horizontal Shift gestures',()=>{
 const cases=[['ArrowDown','moveDown','after'],['ArrowUp','moveUp','before'],['ArrowRight','indent',undefined],['ArrowLeft','outdent',undefined]]as const;
 fc.assert(fc.property(fc.string(),fc.integer({min:0,max:3}),(key,index)=>{
  const [code,move,shift]=cases[index]!,event={code,key,altKey:true,shiftKey:false,ctrlKey:false,metaKey:false};
  expect(resolveBlockShortcut(event)).toBe(move);expect(resolveBlockShortcut({...event,shiftKey:true})).toBe(shift);
  expect(resolveBlockShortcut({...event,isComposing:true})).toBeUndefined();expect(resolveBlockShortcut({...event,ctrlKey:true})).toBeUndefined();
 }),{seed:20261018,numRuns:200});
});
