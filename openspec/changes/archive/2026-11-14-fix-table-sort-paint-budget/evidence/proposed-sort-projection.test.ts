import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRichTable,parseRichDocument,stableJson} from '@tessera-ts/domain';
import {richBlockExtensions,richEditorDraftDocument,richEditorMountDocument,type RichEditorInstance} from '../../packages/editor-ui/src/rich-block-editor.js';
import {canonicalDocumentToEditor,editorDocumentToCanonical} from '../../packages/editor-ui/src/rich-document-adapter.js';
import {sectionDocumentFromEditor} from '../../packages/editor-ui/src/rich-section-extension.js';
import {sortRichTableCommand} from '../../packages/editor-ui/src/rich-table-view-extension.js';
import {rememberCanonicalRichTable} from '../../packages/editor-ui/src/rich-table-selection.js';
const req=createRequire(resolve('packages/editor-ui/package.json'));
const loaded:unknown=await import(pathToFileURL(req.resolve('@tiptap/core').replace(/\.cjs$/,'.js')).href);
if(!loaded||typeof loaded!=='object'||!('getSchema'in loaded)||typeof loaded.getSchema!=='function')throw Error('Missing schema API');
const schema=(loaded.getSchema as(extensions:ReturnType<typeof richBlockExtensions>)=>RichEditorInstance['state']['schema'])(richBlockExtensions());
const stateModule:unknown=await import(pathToFileURL(req.resolve('@tiptap/pm/state').replace(/\.cjs$/,'.js')).href);
if(!stateModule||typeof stateModule!=='object'||!('EditorState'in stateModule)||!('TextSelection'in stateModule))throw Error('Missing native state API');
type State=RichEditorInstance['state'];
const {EditorState,TextSelection}=stateModule as{EditorState:{create(config:{schema:State['schema'];doc:State['doc'];selection:State['selection']}):State};TextSelection:{near(position:State['selection']['$from']):State['selection']}};
const corpus:unknown=JSON.parse(readFileSync('tests/fixtures/editor/table-sort-projection.json','utf8'));
if(!corpus||typeof corpus!=='object'||!('values'in corpus)||!Array.isArray(corpus.values)||!corpus.values.every((value:unknown)=>typeof value==='string')||!('columns'in corpus)||corpus.columns!==3||!('operations'in corpus)||corpus.operations!==120)throw Error('Invalid STP01 fixture');
const values=corpus.values as string[],operations=corpus.operations;
const paragraph=(text:string)=>({type:'paragraph' as const,content:[{type:'text' as const,text,marks:[{type:'bold' as const}]}]});
const input=()=>{const base=createRichTable({rows:values.length,columns:3,headers:'both'});return{type:'doc',schema:1,content:[{...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,attrs:{...cell.attrs,width:143+c},content:c===2?[{type:'orderedList',attrs:{start:3},content:[{type:'listItem',content:[paragraph(`payload-${r}`)]}]}]:[paragraph(c===0?values[r]!:String(r))]}))}))}]};};
const native=()=>schema.nodeFromJSON(richEditorMountDocument(canonicalDocumentToEditor(input())));
const complete=(doc:RichEditorInstance['state']['doc'])=>parseRichDocument(editorDocumentToCanonical(sectionDocumentFromEditor(doc.toJSON())));
it('STP01 repeated native sorting shares the two unchanged canonical orders and preserves every cell',()=>{
 const doc=native();let state=EditorState.create({schema,doc,selection:TextSelection.near(doc.resolve(3))});
 const retained:ReturnType<typeof richEditorDraftDocument>[]=[],nativeHistory:State['doc'][]=[],orders=new Map<string,object>(),identities=new Set<object>(),before=stableJson(complete(doc));
 for(let index=0;index<operations;index++){
  const errors:string[]=[];expect(sortRichTableCommand(0,'text',index%2?'desc':'asc',message=>errors.push(message),0)(state,tr=>{state=state.apply(tr);})).toBe(true);expect(errors).toEqual([]);
  nativeHistory.push(state.doc);const draft=richEditorDraftDocument(state.doc),table=draft.content[0];if(table?.type!=='table')throw Error('Missing canonical table');retained.push(draft);identities.add(table);
  expect(draft).toEqual(complete(state.doc));expect(Object.isFrozen(table)).toBe(true);expect(Object.isFrozen(table.content)).toBe(true);
  const bytes=stableJson(table);if(!orders.has(bytes))orders.set(bytes,table);
 }
 expect(orders.size).toBe(2);expect(identities.size).toBe(2);expect(retained).toHaveLength(120);expect(nativeHistory).toHaveLength(120);expect(stableJson(complete(doc))).toBe(before);
});
it('STP02 projection sharing never merges edited rows or different native table metadata',()=>{
 const doc=native();let state=EditorState.create({schema,doc,selection:TextSelection.near(doc.resolve(3))});
 const sort=()=>{expect(sortRichTableCommand(0,'text','asc',message=>{throw Error(message);},0)(state,tr=>{state=state.apply(tr);})).toBe(true);return richEditorDraftDocument(state.doc);};
 const first=sort(),firstTable=first.content[0];if(firstTable?.type!=='table')throw Error('Missing table');const before=stableJson(first);
 let position=-1;state.doc.descendants((node,pos)=>{if(node.isText&&node.text==='payload-1')position=pos;});expect(position).toBeGreaterThan(0);
 state=state.apply(state.tr.insertText('Edited',position,position+'payload-1'.length));
 expect(sortRichTableCommand(0,'text','desc',message=>{throw Error(message);},0)(state,tr=>{state=state.apply(tr);})).toBe(true);
 const changed=sort();expect(changed).toEqual(complete(state.doc));expect(changed.content[0]).not.toBe(firstTable);expect(stableJson(changed)).toContain('Edited');expect(stableJson(first)).toBe(before);
 const table=state.doc.child(0),metadata=table.type.create({...table.attrs,tesseraTableAttrsPresent:true,tesseraTableOriginalAttrs:{tesseraHeaderRows:true,tesseraHeaderColumns:true,source:'preserved'}},table.content,table.marks),otherDoc=state.doc.copy(state.doc.content.replaceChild(0,metadata)),expected=complete(otherDoc),canonical=expected.content[0];if(canonical?.type!=='table')throw Error('Missing metadata table');
 rememberCanonicalRichTable(metadata,canonical);const actual=richEditorDraftDocument(otherDoc);expect(actual).toEqual(expected);expect(actual.content[0]).not.toBe(changed.content[0]);expect(stableJson(first)).toBe(before);
});
