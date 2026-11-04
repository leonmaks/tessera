import {expect,it} from 'vitest';import * as actions from '../../apps/web/src/block-actions.js';
type Nav='nextSibling'|'previousSibling'|'nextBlock'|'previousBlock';
const blocks=[{uuid:'a',parent:'root',page:'page',order:'a'},{uuid:'a1',parent:'a',page:'page',order:'a'},{uuid:'a11',parent:'a1',page:'page',order:'a'},{uuid:'a2',parent:'a',page:'page',order:'b'},{uuid:'b',parent:'root',page:'page',order:'b'}];
function plan(action:Nav,uuid:string,root='root'):{uuid:string;ancestors:readonly string[]}|undefined{const fn:unknown=Reflect.get(actions,'planBlockNavigation');if(typeof fn!=='function')throw Error('Missing pure navigation planner');return fn(action,blocks,uuid,root) as {uuid:string;ancestors:readonly string[]}|undefined;}
it('BN03 exact physical Ctrl Page tuples ignore layout and retain IME/modifier guards',()=>{
 for(const [code,shiftKey,expected]of [['PageDown',false,'nextSibling'],['PageUp',false,'previousSibling'],['PageDown',true,'nextBlock'],['PageUp',true,'previousBlock']]as const){const event={code,key:'任意',ctrlKey:true,shiftKey,altKey:false,metaKey:false};expect(actions.resolveBlockShortcut(event)).toBe(expected);for(const extra of [{ctrlKey:false},{altKey:true},{metaKey:true},{repeat:true},{isComposing:true},{keyCode:229},{defaultPrevented:true},{getModifierState:(key:string)=>key==='AltGraph'}])expect(actions.resolveBlockShortcut({...event,...extra})).toBeUndefined();}
 expect(actions.BLOCK_ACTIONS).toHaveLength(10);
});
it('BN01 same-parent neighbors skip descendants without wrapping or escaping explicit roots',()=>{
 expect(plan('nextSibling','a')).toEqual({uuid:'b',ancestors:[]});expect(plan('previousSibling','b')).toEqual({uuid:'a',ancestors:[]});expect(plan('nextSibling','a1')).toEqual({uuid:'a2',ancestors:['a']});expect(plan('nextSibling','a2')).toBeUndefined();expect(plan('previousSibling','a1')).toBeUndefined();expect(plan('nextSibling','missing')).toBeUndefined();expect(plan('nextBlock','b','a')).toBeUndefined();
});
it('BN02 full preorder includes hidden descendants and returns only necessary reveal ancestors',()=>{
 expect(plan('nextBlock','a')).toEqual({uuid:'a1',ancestors:['a']});expect(plan('nextBlock','a1')).toEqual({uuid:'a11',ancestors:['a1','a']});expect(plan('previousBlock','a2')).toEqual({uuid:'a11',ancestors:['a1','a']});expect(plan('previousBlock','b')).toEqual({uuid:'a2',ancestors:['a']});expect(plan('previousBlock','a')).toBeUndefined();expect(plan('nextBlock','b')).toBeUndefined();expect(plan('nextBlock','a2','a')).toBeUndefined();
 const fn:unknown=Reflect.get(actions,'blockNavigationPath');if(typeof fn!=='function')throw Error('Missing target path validator');expect(fn(blocks,'a11','a')).toEqual(['a1']);expect(fn(blocks,'b','a')).toBeUndefined();expect(fn(blocks,'missing','root')).toBeUndefined();expect(fn([{uuid:'x',parent:'y',page:'p',order:'a'},{uuid:'y',parent:'x',page:'p',order:'a'}],'x','root')).toBeUndefined();
});
