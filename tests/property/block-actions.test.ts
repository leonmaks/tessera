import {expect,it} from 'vitest';import fc from 'fast-check';
import {planBlockAction,resolveBlockShortcut} from '../../apps/web/src/block-actions.js';
it('BA07 every produced character/layout retains physical command identity',()=>{
 fc.assert(fc.property(fc.string(),fc.constantFrom('ArrowDown','ArrowUp','Home','End','ArrowRight','ArrowLeft','Backspace'),(key,code)=>{
  const base={code,altKey:true,shiftKey:true,ctrlKey:false,metaKey:false};expect(resolveBlockShortcut({...base,key})).toBe(resolveBlockShortcut({...base,key:'English'}));expect(resolveBlockShortcut({...base,key,isComposing:true})).toBeUndefined();
  expect(resolveBlockShortcut({...base,key,code:'KeyZ',ctrlKey:true,altKey:false,shiftKey:false})).toBe('undo');
 }),{seed:20261018,numRuns:200});
});
it('BA04 planning never mutates projections or manufactures order tokens',()=>{
 fc.assert(fc.property(fc.array(fc.string(),{minLength:1,maxLength:40}),keys=>{
  const blocks=keys.map((order,i)=>Object.freeze({uuid:String(i),parent:'root',page:'page',order}));const before=JSON.stringify(blocks);
  for(const action of ['after','before','first','last','indent','outdent','delete','undo']as const){const plan=planBlockAction(action,blocks,'0','root');if(plan)expect(JSON.stringify(plan)).not.toContain('"order"');}
  expect(JSON.stringify(blocks)).toBe(before);expect(planBlockAction('outdent',blocks,'0','root')).toBeUndefined();
 }),{seed:20261018,numRuns:200});
});
