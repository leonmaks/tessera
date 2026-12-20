import {expect,it} from 'vitest';
import {getSchema} from '@tiptap/core';
import {canonicalDocumentToEditor,parseRichDocument} from '@tessera-ts/domain';
import {richBlockExtensions} from './rich-block-editor.js';
import {EditorState,TextSelection,type Plugin} from '@tiptap/pm/state';
import {insertRichSection,unwrapRichSection,richSectionExtensions,sectionDocumentForEditor,sectionDocumentFromEditor} from './rich-section-extension.js';
import {editorDocumentToCanonical} from '@tessera-ts/domain';
import fc from 'fast-check';
const p=(text:string)=>({type:'paragraph',content:text?[{type:'text',text}]:[]});
const s=(title='T')=>({type:'details',content:[{type:'detailsSummary',content:title?[{type:'text',text:title,marks:[{type:'bold'}]}]:[]},{type:'detailsContent',content:[p('C'),p('D')]}]});
const state=(content:unknown[],position=1)=>{const schema=getSchema(richBlockExtensions()),doc=schema.nodeFromJSON({type:'doc',content});return EditorState.create({schema,doc,selection:TextSelection.create(doc,position)});};

it('RES01-03 opens an existing canonical section without losing its body',()=>{
 const canonical=parseRichDocument({type:'doc',schema:1,content:[{type:'details',content:[
  {type:'detailsSummary',content:[{type:'text',text:'Обоснование'}]},
  {type:'detailsContent',content:[{type:'paragraph',content:[{type:'text',text:'Первый вариант'}]}]}
 ]}]});
 const schema=getSchema(richBlockExtensions()),input=canonicalDocumentToEditor(canonical);
 expect(()=>schema.nodeFromJSON(input)).not.toThrow();
 expect(schema.nodeFromJSON(input).textContent).toBe('ОбоснованиеПервый вариант');
});
it('existing article paste validation accepts the real editor schema without leaked view attributes',()=>{
 const schema=getSchema(richBlockExtensions());
 const native=schema.nodeFromJSON({type:'doc',content:[p('Article'),s()]});
 expect(()=>parseRichDocument(editorDocumentToCanonical(native.toJSON()))).not.toThrow();
});
it('RES01-01 inserts an empty section at the end of the current row, keeping surrounding text and caret',()=>{
 let before=state([p('A'),p('B')],2);expect(insertRichSection(before,tr=>{before=before.apply(tr);})).toBe(true);
 expect(before.doc.content.childCount).toBe(3);expect(before.doc.child(0).textContent).toBe('A');expect(before.doc.child(2).textContent).toBe('B');
 expect(before.doc.child(1).type.name).toBe('details');expect(before.doc.child(1).child(1).child(0).textContent).toBe('');expect(before.selection.$from.parent.type.name).toBe('detailsSummary');
});
it('RES01-02 rejects selection across an existing section and insertion in its title without dispatch',()=>{
 let before=state([p('ABC'),s(),p('Tail')]);before=before.apply(before.tr.setSelection(TextSelection.create(before.doc,2,before.doc.content.size-1)));
 expect(insertRichSection(before,()=>{throw new Error('unexpected mutation');})).toBe(false);
 expect(insertRichSection(state([s()],2),()=>{throw new Error('unexpected nesting');})).toBe(false);
});
it('RES20-02 splits a top-level heading at the exact caret without changing its attributes or marks',()=>{
 const heading={type:'heading',attrs:{level:2,style:{fontSize:24,fontFamily:'serif'}},content:[{type:'text',text:'AlphaBeta',marks:[{type:'bold'}]}]};
 let current=state([heading,p('Tail')],6);
 const original=current.doc.firstChild!;
 expect(insertRichSection(current,tr=>{current=current.apply(tr);})).toBe(true);
 expect(current.doc.childCount).toBe(4);
 expect(current.doc.child(0).eq(original.cut(0,5))).toBe(true);
 expect(current.doc.child(1).type.name).toBe('details');
 expect(current.doc.child(2).eq(original.cut(5))).toBe(true);
 expect(current.doc.child(3).textContent).toBe('Tail');
 expect(current.selection.$from.parent.type.name).toBe('detailsSummary');
});
it('RES20-01 moves a backwards range across sibling rows, including an intervening empty row',()=>{
 const heading={type:'heading',attrs:{level:2,style:{fontSize:24}},content:[{type:'text',text:'ABCD',marks:[{type:'italic'}]},{type:'hardBreak'},{type:'text',text:'EF'}]};
 let current=state([heading,p(''),p('GHIJ'),p('Tail')]);
 const original=current.doc;
 const first=original.child(0),last=original.child(2);
 const range=TextSelection.create(original,first.nodeSize+original.child(1).nodeSize+3,3);
 current=current.apply(current.tr.setSelection(range));
 expect(insertRichSection(current,tr=>{current=current.apply(tr);})).toBe(true);
 const section=current.doc.child(1),body=section.child(1);
 expect(current.doc.child(0).eq(first.cut(0,2))).toBe(true);
 expect(body.childCount).toBe(3);
 expect(body.child(0).eq(first.cut(2))).toBe(true);
 expect(body.child(1).eq(original.child(1))).toBe(true);
 expect(body.child(2).eq(last.cut(0,2))).toBe(true);
 expect(current.doc.child(2).eq(last.cut(2))).toBe(true);
 expect(current.doc.child(3).eq(original.child(3))).toBe(true);
 expect(()=>current.doc.check()).not.toThrow();
});
it('RES01-07 unwrap keeps marked title and ordered body with surrounding content',()=>{
 let before=state([p('A'),s(),p('B')],5);expect(unwrapRichSection(before,tr=>{before=before.apply(tr);})).toBe(true);
 expect(Array.from({length:before.doc.childCount},(_,i)=>before.doc.child(i).textContent)).toEqual(['A','T','C','D','B']);expect(before.doc.child(1).child(0).marks[0]?.type.name).toBe('bold');
});
it('RES01-08 unwrap omits only an empty title',()=>{
 let before=state([s(''),p('B')],2);expect(unwrapRichSection(before,tr=>{before=before.apply(tr);})).toBe(true);expect(before.doc.childCount).toBe(3);expect(before.doc.textContent).toBe('CDB');
});
it.each([undefined,3])('RES01-07 unwrap places caret in the first nonempty body row with title level %s',(level)=>{
 const section=s('Title');Object.assign(section.content[0]!,level?{attrs:{level}}:{});section.content[1]!.content=[p(''),p('Body'),p('Later')];
 let current=state([p('A'),section,p('B')],5);expect(unwrapRichSection(current,tr=>{current=current.apply(tr);})).toBe(true);
 expect(current.selection.$from.parent.textContent).toBe('Body');expect(current.selection.$from.parentOffset).toBe(0);expect(current.selection.empty).toBe(true);
});
it('RES01-07 unwrap uses the retained title only when the body has no text',()=>{
 const section=s('Title');section.content[1]!.content=[p(''),p('')];let current=state([section,p('B')],2);
 expect(unwrapRichSection(current,tr=>{current=current.apply(tr);})).toBe(true);expect(current.selection.$from.parent.textContent).toBe('Title');expect(current.selection.$from.parentOffset).toBe(0);
});
it('RES01-04 real schema retains atomic opaque/legacy sections and legacy open attrs',()=>{
 for(const content of [[{type:'detailsContent',content:[]},{type:'detailsSummary',content:[]}],[{type:'detailsSummary',content:[]},{type:'detailsContent',content:[{type:'future',content:[{type:'text',text:'Opaque'}]}]}]]){
  const input=parseRichDocument({type:'doc',schema:1,content:[{type:'details',attrs:{open:false},content}]});const schema=getSchema(richBlockExtensions());const native=schema.nodeFromJSON(sectionDocumentForEditor(canonicalDocumentToEditor(input)));
  expect(editorDocumentToCanonical(sectionDocumentFromEditor(native.toJSON()))).toEqual(input);
 }
});
it('RES01-05 local toggle and position mapping never change canonical document or history',()=>{
 const schema=getSchema(richBlockExtensions()),native=schema.nodeFromJSON({type:'doc',content:[p('A'),s()]});
 const extension=richSectionExtensions().find(e=>e.name==='richSectionGuards')!;const factory=extension.config.addProseMirrorPlugins as (()=>Plugin[])|undefined;expect(typeof factory).toBe('function');const plugins=factory!();
 const plugin=plugins[0]!;let current=EditorState.create({schema,doc:native,plugins});const bytes=JSON.stringify(current.doc.toJSON());
 for(let i=0;i<20;i++){const tr=current.tr.setMeta(plugin.spec.key!,{toggleAt:3}).setMeta('addToHistory',false);expect(tr.docChanged).toBe(false);current=current.apply(tr);expect(JSON.stringify(current.doc.toJSON())).toBe(bytes);expect((plugin.getState(current) as ReadonlyMap<number,boolean>).get(3)).toBe(i%2===0);}
 current=current.apply(current.tr.insertText('Prefix',1));expect((plugin.getState(current) as ReadonlyMap<number,boolean>).get(9)).toBe(false);
});
it('RES01-07 RES04-10 200 arbitrary marked titles retain body order and heading level after unwrap',()=>{
 fc.assert(fc.property(fc.string({minLength:1,maxLength:25}),fc.integer({min:1,max:6}),(text,level)=>{
  const section=s(text);Object.assign(section.content[0]!,{attrs:{level}});let current=state([p('A'),section,p('B')],5);const body=current.doc.child(1).child(1).toJSON();expect(unwrapRichSection(current,tr=>{current=current.apply(tr);})).toBe(true);expect(current.doc.child(1).textContent).toBe(text);expect(current.doc.child(1).attrs.level).toBe(level);expect(current.doc.child(1).child(0).marks[0]?.type.name).toBe('bold');expect(current.doc.child(2).toJSON()).toEqual(body.content[0]);expect(current.doc.child(3).toJSON()).toEqual(body.content[1]);
 }),{seed:20261104,numRuns:200});
});
