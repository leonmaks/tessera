import {expect,it} from 'vitest';
import {BLOCK_ACTIONS} from '../../apps/web/src/block-actions.js';
import {SHORTCUTS,filterShortcuts,helpBounds} from '../../apps/web/src/keyboard-shortcuts.js';
const reading={screen:'Журнал',blocks:true,editing:false};
it('KS02 every block definition and four navigation commands have distinct discoverable effective conditions',()=>{
 for(const action of BLOCK_ACTIONS)expect(SHORTCUTS.find(row=>row.id===`block.${action.id}`)).toMatchObject({label:action.label,chord:action.shortcut});
 expect(new Set(SHORTCUTS.map(row=>row.id)).size).toBe(SHORTCUTS.length);
 for(const id of ['nextSibling','previousSibling','nextBlock','previousBlock'])expect(SHORTCUTS.find(row=>row.id===`block.${id}`)).toBeDefined();
 expect(SHORTCUTS.every(row=>row.label&&row.chord&&row.when&&row.category)).toBe(true);
 expect(SHORTCUTS.some(row=>row.chord==='Ctrl+Tab'||row.chord==='Ctrl+Shift+↑'||row.id==='format.underline')).toBe(false);
 expect(SHORTCUTS.find(row=>row.id==='format.strike')?.when).toContain('сохранение');
 expect(SHORTCUTS.find(row=>row.id==='edit.enter')?.label).toContain('строка');
});
it('KS02/03 current/all filters use the originating context and support command key and condition search',()=>{
 expect(filterShortcuts(reading,'',false).some(row=>row.id==='format.bold')).toBe(false);
 expect(filterShortcuts({...reading,editing:true},'',false).some(row=>row.id==='format.bold')).toBe(true);
 expect(filterShortcuts({...reading,blocks:false},'',false).every(row=>row.scope==='global')).toBe(true);
 expect(filterShortcuts(reading,'',true)).toHaveLength(SHORTCUTS.length);
 expect(filterShortcuts(reading,'ctrl + shift + pgdown',true).map(row=>row.id)).toEqual(['block.nextBlock']);
 expect(filterShortcuts(reading,'ПЕРЕМЕСТИТЬ ВВЕРХ',false).map(row=>row.id)).toEqual(['block.moveUp']);
 expect(filterShortcuts(reading,'ячейка',true).some(row=>row.scope==='table')).toBe(true);
 expect(filterShortcuts(reading,'несуществующая операция',true)).toEqual([]);
});
it('KS04 help is clamped to CSS viewport including non-default zoom',()=>{
 const rect=helpBounds({width:800,height:600,zoom:1.5},{left:900,top:-100});
 expect(rect.left).toBeGreaterThanOrEqual(0);expect(rect.top).toBeGreaterThanOrEqual(0);
 expect(rect.left+rect.width).toBeLessThanOrEqual(800/1.5);
 expect(rect.top+rect.height).toBeLessThanOrEqual(600/1.5);
});
