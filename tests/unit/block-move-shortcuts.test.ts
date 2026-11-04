import {expect,it} from 'vitest';
import {BLOCK_ACTIONS,resolveBlockShortcut} from '../../apps/web/src/block-actions.js';
const key=(code:string,extra:Record<string,unknown>={})=>({code,key:'я',altKey:true,shiftKey:false,ctrlKey:false,metaKey:false,...extra});
it('UM01/03 all four Alt arrows move blocks while Shift remains creation only',()=>{
 for(const [code,action]of [['ArrowDown','moveDown'],['ArrowUp','moveUp'],['ArrowRight','indent'],['ArrowLeft','outdent']]as const)expect(resolveBlockShortcut(key(code))).toBe(action);
 expect(BLOCK_ACTIONS.filter(a=>a.id==='indent'||a.id==='outdent')).toEqual([{id:'indent',label:'Вложить в предыдущий соседний блок',shortcut:'Alt+→'},{id:'outdent',label:'Вывести на уровень выше',shortcut:'Alt+←'}]);
 for(const code of ['ArrowRight','ArrowLeft'])expect(resolveBlockShortcut(key(code,{shiftKey:true}))).toBeUndefined();
 for(const [code,action]of [['ArrowDown','after'],['ArrowUp','before'],['Home','first'],['End','last'],['Backspace','delete']]as const)expect(resolveBlockShortcut(key(code,{shiftKey:true}))).toBe(action);
 expect(resolveBlockShortcut(key('F10',{shiftKey:true,altKey:false}))).toBe('menu');expect(resolveBlockShortcut(key('KeyZ',{ctrlKey:true,altKey:false}))).toBe('undo');
});
it('UM03 every Alt movement preserves protected modifier and native caret guards',()=>{
 for(const code of ['ArrowDown','ArrowUp','ArrowRight','ArrowLeft'])for(const extra of [{altKey:false},{ctrlKey:true},{metaKey:true},{repeat:true},{isComposing:true},{keyCode:229},{defaultPrevented:true},{getModifierState:(name:string)=>name==='AltGraph'}])expect(resolveBlockShortcut(key(code,extra))).toBeUndefined();
 expect(BLOCK_ACTIONS).toHaveLength(10);
});
