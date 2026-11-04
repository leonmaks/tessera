import {expect,it} from 'vitest';
import {BLOCK_ACTIONS,blockActionState,planBlockAction,resolveBlockShortcut} from '../../apps/web/src/block-actions.js';
const key=(code:string,extra:Record<string,unknown>={})=>({code,key:'я',altKey:true,shiftKey:false,ctrlKey:false,metaKey:false,...extra});
const blocks=[{uuid:'a',parent:'root',page:'page',order:'g'},{uuid:'ac',parent:'a',page:'page',order:'z'},{uuid:'b',parent:'root',page:'page',order:'m'},{uuid:'bc',parent:'b',page:'page',order:'x'},{uuid:'c',parent:'root',page:'page',order:'z'}];
it('BR01/04 maps exact Alt physical arrows independently from AltShift insertion',()=>{
 expect(resolveBlockShortcut(key('ArrowDown'))).toBe('moveDown');expect(resolveBlockShortcut(key('ArrowUp'))).toBe('moveUp');
 expect(resolveBlockShortcut(key('ArrowDown',{shiftKey:true}))).toBe('after');expect(resolveBlockShortcut(key('ArrowUp',{shiftKey:true}))).toBe('before');
 expect(BLOCK_ACTIONS.filter(a=>a.id==='moveDown'||a.id==='moveUp')).toEqual([{id:'moveDown',label:'Переместить вниз',shortcut:'Alt+↓'},{id:'moveUp',label:'Переместить вверх',shortcut:'Alt+↑'}]);
});
it('BR04 preserves IME repeat AltGraph extra modifier and plain-arrow guards',()=>{
 for(const code of ['ArrowDown','ArrowUp'])for(const extra of [{altKey:false},{ctrlKey:true},{metaKey:true},{repeat:true},{isComposing:true},{keyCode:229},{defaultPrevented:true},{getModifierState:(name:string)=>name==='AltGraph'}])expect(resolveBlockShortcut(key(code,extra))).toBeUndefined();
 expect(resolveBlockShortcut(key('ArrowRight'))).toBeUndefined();
});
it('BR02 plans one same-parent semantic move over whole adjacent subtrees',()=>{
 expect(planBlockAction('moveDown',blocks,'a','root')).toEqual({kind:'block.move',uuids:['a'],target:'b',placement:'after'});
 expect(planBlockAction('moveUp',blocks,'b','root')).toEqual({kind:'block.move',uuids:['b'],target:'a',placement:'before'});
 expect(blockActionState(blocks,'b','root')).toMatchObject({canMoveUp:true,canMoveDown:true});
});
it('BR03 boundary availability and explicit owned roots prevent escape',()=>{
 expect(blockActionState(blocks,'a','root')).toMatchObject({canMoveUp:false,canMoveDown:true});expect(blockActionState(blocks,'c','root')).toMatchObject({canMoveUp:true,canMoveDown:false});
 for(const action of ['moveUp','moveDown']as const){expect(planBlockAction(action,blocks,'ac','a')).toBeUndefined();expect(planBlockAction(action,blocks,'b','a')).toBeUndefined();expect(planBlockAction(action,blocks,'missing','root')).toBeUndefined();}
 expect(planBlockAction('moveUp',blocks,'a','root')).toBeUndefined();expect(planBlockAction('moveDown',blocks,'c','root')).toBeUndefined();
});
