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
it('RES01-01 inserts an empty section after the current row, keeping surrounding text and caret',()=>{
 let before=state([p('A'),p('B')]);expect(insertRichSection(before,tr=>{before=before.apply(tr);})).toBe(true);
 expect(before.doc.content.childCount).toBe(3);expect(before.doc.child(0).textContent).toBe('A');expect(before.doc.child(2).textContent).toBe('B');
 expect(before.doc.child(1).type.name).toBe('details');expect(before.doc.child(1).child(1).child(0).textContent).toBe('');expect(before.selection.$from.parent.type.name).toBe('detailsSummary');
});
it('RES01-02 rejects selected text and nested insertion without dispatch',()=>{
 let before=state([p('ABC')]);before=before.apply(before.tr.setSelection(TextSelection.create(before.doc,1,2)));
 expect(insertRichSection(before,()=>{throw new Error('unexpected mutation');})).toBe(false);
 expect(insertRichSection(state([s()],2),()=>{throw new Error('unexpected nesting');})).toBe(false);
});
it('RES01-07 unwrap keeps marked title and ordered body with surrounding content',()=>{
 let before=state([p('A'),s(),p('B')],5);expect(unwrapRichSection(before,tr=>{before=before.apply(tr);})).toBe(true);
 expect(Array.from({length:before.doc.childCount},(_,i)=>before.doc.child(i).textContent)).toEqual(['A','T','C','D','B']);expect(before.doc.child(1).child(0).marks[0]?.type.name).toBe('bold');
});
it('RES01-08 unwrap omits only an empty title',()=>{
 let before=state([s(''),p('B')],2);expect(unwrapRichSection(before,tr=>{before=before.apply(tr);})).toBe(true);expect(before.doc.childCount).toBe(3);expect(before.doc.textContent).toBe('CDB');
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
