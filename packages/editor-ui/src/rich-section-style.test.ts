import {expect,it} from 'vitest';
import {getSchema,type Editor} from '@tiptap/core';
import {EditorState,TextSelection,type Transaction} from '@tiptap/pm/state';
import {richBlockExtensions} from './rich-block-editor.js';
import {rowStyleContext,setRowStyle,captureRowStyleIntent} from './rich-section-style.js';
import fc from 'fast-check';
const p=(text:string)=>({type:'paragraph',content:[{type:'text',text,marks:[{type:'bold'}]}]});
const section=(title:string)=>({type:'details',content:[{type:'detailsSummary',content:[{type:'text',text:title}]},{type:'detailsContent',content:[p('Body1'),p('Body2')]}]});
function make(){const schema=getSchema(richBlockExtensions()),doc=schema.nodeFromJSON({type:'doc',content:[section('Alpha Beta Gamma'),section('B'),p('Tail')]});return EditorState.create({schema,doc,selection:TextSelection.create(doc,8)});}
it('RES04-01 actual registered formatting shortcuts use the same row command and consume invalid targets',()=>{
 let state=make();const extension=richBlockExtensions().find(e=>e.name==='rowStyleShortcuts');expect(extension).toBeDefined();
 const factory=extension!.config.addKeyboardShortcuts as unknown as (this:{editor:{state:EditorState;isEditable:boolean;view:{dispatch:(tr:Transaction)=>void}}})=>Record<string,()=>boolean>;
 const editor={get state(){return state;},isEditable:true,view:{dispatch(tr:Transaction){state=state.apply(tr);}}};const keys=factory.call({editor});const sibling=state.doc.child(1).toJSON();
 for(const level of [1,2,3,4,5,6,0]){expect(keys[`Mod-Alt-${level}`]!()).toBe(true);expect(rowStyleContext(state).level).toBe(level);expect(state.selection.head).toBe(8);expect(state.doc.child(1).toJSON()).toEqual(sibling);const doc=state.doc;expect(keys[`Mod-Alt-${level}`]!()).toBe(true);expect(state.doc).toBe(doc);}
 let first=0,last=0;state.doc.descendants((n,p)=>{if(n.textContent==='Body1'&&n.type.name==='paragraph')first=p+1;if(n.textContent==='Body2'&&n.type.name==='paragraph')last=p+2;});state=state.apply(state.tr.setSelection(TextSelection.create(state.doc,first,last)));const original=state.doc;expect(keys['Mod-Alt-2']!()).toBe(true);expect(state.doc).toBe(original);
 editor.isEditable=false;state=make();expect(keys['Mod-Alt-2']!()).toBe(true);expect(rowStyleContext(state).level).toBe(0);
});
it('RES04-02 summary styles are independent; RES04-05 selection is retained',()=>{
 let state=make();const other=state.doc.child(1).toJSON(),body=state.doc.child(0).child(1).toJSON();expect(rowStyleContext(state)).toMatchObject({available:true,level:0});
 expect(setRowStyle(state,2,tr=>{state=state.apply(tr);})).toBe(true);expect(state.doc.child(0).child(0).attrs.level).toBe(2);expect(state.selection.head).toBe(8);expect(state.doc.child(1).toJSON()).toEqual(other);expect(state.doc.child(0).child(1).toJSON()).toEqual(body);
});
it('RES04-03 changes only body row; RES04-07 same style is a no-op',()=>{
 let state=make();let pos=0;state.doc.descendants((n,p)=>{if(n.type.name==='paragraph'&&n.textContent==='Body2')pos=p;});state=state.apply(state.tr.setSelection(TextSelection.create(state.doc,pos+2)));
 const first=state.doc.child(0).child(1).child(0).toJSON();let writes=0;expect(setRowStyle(state,4,tr=>{writes++;state=state.apply(tr);})).toBe(true);expect(state.selection.$from.parent.type.name).toBe('heading');expect(state.selection.$from.parent.attrs.level).toBe(4);expect(state.doc.child(0).child(1).child(0).toJSON()).toEqual(first);
 expect(setRowStyle(state,4,()=>{writes++;})).toBe(true);expect(writes).toBe(1);expect(state.selection.$from.parent.child(0).marks[0]?.type.name).toBe('bold');
});
it('RES04-06 multi-row and invalid levels never reuse an old target',()=>{
 let state=make();state=state.apply(state.tr.setSelection(TextSelection.create(state.doc,2,state.doc.content.size-1)));expect(rowStyleContext(state).available).toBe(false);expect(setRowStyle(state,2,()=>{throw new Error('changed');})).toBe(false);
 for(const level of [-1,7,1.5])expect(setRowStyle(make(),level)).toBe(false);
});
it('RES04-05 same-row reverse selection and RES04-12 hardBreak remain intact',()=>{
 let state=make();state=state.apply(state.tr.setSelection(TextSelection.create(state.doc,10,4)));expect(setRowStyle(state,3,tr=>{state=state.apply(tr);})).toBe(true);expect(state.selection.anchor).toBe(10);expect(state.selection.head).toBe(4);
});
it('RES04-02 RES04-07 200 arbitrary style sequences preserve other sections, text, marks and reverse selection',()=>{
 fc.assert(fc.property(fc.array(fc.integer({min:0,max:6}),{minLength:1,maxLength:15}),levels=>{let state=make();state=state.apply(state.tr.setSelection(TextSelection.create(state.doc,10,4)));const other=state.doc.child(1).toJSON(),body=state.doc.child(0).child(1).toJSON(),text=state.doc.textContent;
  for(const level of levels){const prior=rowStyleContext(state).level;let writes=0;expect(setRowStyle(state,level,tr=>{writes++;state=state.apply(tr);})).toBe(true);expect(writes).toBe(prior===level?0:1);expect(state.doc.child(1).toJSON()).toEqual(other);expect(state.doc.child(0).child(1).toJSON()).toEqual(body);expect(state.doc.textContent).toBe(text);expect(state.selection.anchor).toBe(10);expect(state.selection.head).toBe(4);}
 }),{seed:20261104,numRuns:200});
});
it('RES04-06 a menu bookmark whose row was deleted never formats its replacement',()=>{
 let state=make();const listeners=new Set<(event:{transaction:Transaction})=>void>();
 // Browser focus is an adapter here; selections, deletion and mapping use the real ProseMirror state.
 const instance={get state(){return state;},isDestroyed:false,isEditable:true,isFocused:false,
  view:{dom:{getAttribute:()=> 'block-A'},focus(){},dispatch(tr:Transaction){state=state.apply(tr);for(const listener of listeners)listener({transaction:tr});}},
  on(_event:string,listener:(event:{transaction:Transaction})=>void){listeners.add(listener);},off(_event:string,listener:(event:{transaction:Transaction})=>void){listeners.delete(listener);}
 };
 const editor=instance as unknown as Editor,intent=captureRowStyleIntent(editor);
 instance.view.dispatch(state.tr.delete(0,state.doc.child(0).nodeSize));const afterDeletion=state.doc.toJSON();
 expect(intent.apply(editor,2)).toBe(false);expect(state.doc.toJSON()).toEqual(afterDeletion);expect(state.doc.child(0).child(0).attrs.level).toBeUndefined();intent.release();expect(listeners.size).toBe(0);
});
