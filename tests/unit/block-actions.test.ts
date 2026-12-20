import {describe,expect,it} from 'vitest';
import {BLOCK_ACTIONS,blockActionState,planBlockAction,resolveBlockShortcut,isPageRedoShortcut} from '../../apps/web/src/block-actions.js';
const blocks=[{uuid:'a',parent:'page',page:'page',order:'a'},{uuid:'b',parent:'a',page:'page',order:'a'},{uuid:'c',parent:'page',page:'page',order:'b'}];
const key=(code:string,extra:Record<string,unknown>={})=>({code,key:'я',altKey:true,shiftKey:true,ctrlKey:false,metaKey:false,...extra});
describe('BA physical shortcut contract',()=>{
 it('matches page redo by physical KeyZ and rejects repeats, composition and extra modifiers',()=>{
  const redo=key('KeyZ',{altKey:false,ctrlKey:true});
  expect(isPageRedoShortcut(redo)).toBe(true);
  for(const extra of [{shiftKey:false},{ctrlKey:false},{altKey:true},{metaKey:true},{repeat:true},{isComposing:true},{keyCode:229},{defaultPrevented:true},{getModifierState:(name:string)=>name==='AltGraph'}])expect(isPageRedoShortcut({...redo,...extra})).toBe(false);
 });
 it('maps insertion and nesting physical tuples and localized KeyZ',()=>{
  for(const [code,action]of [['ArrowDown','after'],['ArrowUp','before'],['Home','first'],['End','last'],['Backspace','delete']]as const)expect(resolveBlockShortcut(key(code))).toBe(action);
  for(const [code,action]of [['ArrowRight','indent'],['ArrowLeft','outdent']]as const)expect(resolveBlockShortcut(key(code,{shiftKey:false}))).toBe(action);
  expect(resolveBlockShortcut(key('F10',{altKey:false}))).toBe('menu');expect(resolveBlockShortcut(key('KeyZ',{key:'я',altKey:false,shiftKey:false,ctrlKey:true}))).toBe('undo');
  expect(BLOCK_ACTIONS).toHaveLength(10);
 });
 it('rejects IME repeats AltGraph extra modifiers and retired bindings',()=>{
  for(const extra of [{isComposing:true},{repeat:true},{keyCode:229},{defaultPrevented:true},{ctrlKey:true},{metaKey:true},{getModifierState:(name:string)=>name==='AltGraph'}])expect(resolveBlockShortcut(key('ArrowDown',extra))).toBeUndefined();
  expect(resolveBlockShortcut(key('ArrowDown',{ctrlKey:true,altKey:false}))).toBeUndefined();expect(resolveBlockShortcut(key('Tab',{ctrlKey:true,altKey:false,shiftKey:false}))).toBeUndefined();
 });
});
describe('BA semantic planning',()=>{
 it('derived availability follows each immutable snapshot without cross-revision stale counts',()=>{
  const many=Object.freeze(Array.from({length:800},(_,i)=>Object.freeze({uuid:String(i),parent:'root'+i%20,page:'page',order:String(i).padStart(8,'0')})));
  for(const block of many)expect(blockActionState(many,block.uuid,block.parent).descendants).toBe(0);
  const newer=Object.freeze([...many,{uuid:'nested',parent:'0',page:'page',order:'a'}]);
  expect(blockActionState(newer,'0','root0').descendants).toBe(1);expect(blockActionState(many,'0','root0').descendants).toBe(0);expect(planBlockAction('outdent',newer,'nested','0')).toBeUndefined();
 });
 it('after stays a sibling and endpoints use explicit content root',()=>{
  expect(planBlockAction('after',blocks,'a','page')).toEqual({kind:'block.insert',parent:'page',content:'',anchor:{block:'a',placement:'after'}});
  expect(planBlockAction('before',blocks,'b','page')).toEqual({kind:'block.insert',parent:'a',content:'',anchor:{block:'b',placement:'before'}});
  expect(planBlockAction('first',blocks,'b','page')).toEqual({kind:'block.insert',parent:'page',content:'',anchor:{block:'a',placement:'before'}});
  expect(planBlockAction('last',blocks,'b','page')).toEqual({kind:'block.insert',parent:'page',content:''});
  expect(planBlockAction('first',blocks,'b','a')).toMatchObject({parent:'a',anchor:{block:'b',placement:'before'}});
 });
 it('preserves root boundaries and never plans for deleted/foreign targets',()=>{
  expect(blockActionState(blocks,'a','page')).toEqual({canIndent:false,canOutdent:false,canMoveUp:false,canMoveDown:true,descendants:1});
  expect(blockActionState(blocks,'b','a').canOutdent).toBe(false);expect(planBlockAction('outdent',blocks,'b','a')).toBeUndefined();
  expect(planBlockAction('indent',blocks,'a','page')).toBeUndefined();expect(planBlockAction('delete',blocks,'missing','page')).toBeUndefined();expect(planBlockAction('first',blocks,'c','a')).toBeUndefined();
  expect(planBlockAction('delete',blocks,'a','page')).toEqual({kind:'block.delete',uuids:['a']});expect(planBlockAction('undo',blocks,'a','page')).toEqual({kind:'history.undo'});
 });
});
