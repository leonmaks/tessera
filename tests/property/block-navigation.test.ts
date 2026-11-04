import {expect,it} from 'vitest';import fc from 'fast-check';import * as actions from '../../apps/web/src/block-actions.js';
it('BN01–03 arbitrary immutable forests retain sibling/preorder identity and exact physical navigation',()=>{
 fc.assert(fc.property(fc.array(fc.tuple(fc.nat(),fc.string()),{minLength:1,maxLength:35}),fc.nat(),fc.string(),(seeds,pick,key)=>{
  const blocks=Object.freeze(seeds.map(([n,order],i)=>Object.freeze({uuid:`id${i}`,parent:n%(i+1)===i?'root':`id${n%(i+1)}`,page:'page',order}))),before=JSON.stringify(blocks),selected=blocks[pick%blocks.length]!;
  const siblings=(parent:string)=>blocks.filter(b=>b.parent===parent).sort((a,b)=>a.order<b.order?-1:a.order>b.order?1:a.uuid.localeCompare(b.uuid));
  const full:typeof selected[]=[];const visit=(parent:string)=>{for(const b of siblings(parent)){full.push(b);visit(b.uuid);}};visit('root');
  const fn:unknown=Reflect.get(actions,'planBlockNavigation');if(typeof fn!=='function')throw Error('Missing navigation planner');
  for(const [action,list,delta]of [['nextSibling',siblings(selected.parent),1],['previousSibling',siblings(selected.parent),-1],['nextBlock',full,1],['previousBlock',full,-1]]as const){const target=list[list.findIndex(x=>x.uuid===selected.uuid)+delta],actual=fn(action,blocks,selected.uuid,'root') as {uuid:string;ancestors:readonly string[]}|undefined;expect(actual?.uuid).toBe(target?.uuid);if(actual){let p=target!.parent;const ancestors:string[]=[];while(p!=='root'){ancestors.push(p);p=blocks.find(x=>x.uuid===p)!.parent;}expect(actual.ancestors).toEqual(ancestors);}}
  const event={code:'PageDown',key,ctrlKey:true,shiftKey:false,altKey:false,metaKey:false};expect(actions.resolveBlockShortcut(event)).toBe('nextSibling');expect(actions.resolveBlockShortcut({...event,shiftKey:true})).toBe('nextBlock');expect(JSON.stringify(blocks)).toBe(before);
 }),{seed:20261019,numRuns:200});
});
