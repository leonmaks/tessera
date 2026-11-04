import {expect,it} from 'vitest';import fc from 'fast-check';
import {planBlockAction,resolveBlockShortcut} from '../../apps/web/src/block-actions.js';
it('BR04 arbitrary produced characters retain exact Alt direction and insertion distinction',()=>{
 fc.assert(fc.property(fc.string(),fc.boolean(),(key,down)=>{const event={code:down?'ArrowDown':'ArrowUp',key,altKey:true,shiftKey:false,ctrlKey:false,metaKey:false};expect(resolveBlockShortcut(event)).toBe(down?'moveDown':'moveUp');expect(resolveBlockShortcut({...event,shiftKey:true})).toBe(down?'after':'before');expect(resolveBlockShortcut({...event,isComposing:true})).toBeUndefined();}),{seed:20261018,numRuns:200});
});
it('BR02/03 arbitrary forests reorder only adjacent same-parent members without manufacturing order',()=>{
 fc.assert(fc.property(fc.array(fc.tuple(fc.nat(),fc.string()),{minLength:1,maxLength:35}),fc.nat(),(seeds,pick)=>{
  const blocks=Object.freeze(seeds.map(([parentSeed,order],i)=>{const parent=parentSeed%(i+1);return Object.freeze({uuid:`id${i}`,parent:parent===i?'root':`id${parent}`,page:'page',order});}));const before=JSON.stringify(blocks),current=blocks[pick%blocks.length]!,siblings=blocks.filter(b=>b.parent===current.parent).sort((a,b)=>a.order<b.order?-1:a.order>b.order?1:a.uuid.localeCompare(b.uuid)),index=siblings.findIndex(b=>b.uuid===current.uuid);
  for(const [action,delta,placement]of [['moveUp',-1,'before'],['moveDown',1,'after']]as const){const neighbor=siblings[index+delta],plan=planBlockAction(action,blocks,current.uuid,current.parent);expect(plan).toEqual(neighbor?{kind:'block.move',uuids:[current.uuid],target:neighbor.uuid,placement}:undefined);if(plan)expect(JSON.stringify(plan)).not.toContain('"order"');}
  expect(JSON.stringify(blocks)).toBe(before);
 }),{seed:20261018,numRuns:200});
});
