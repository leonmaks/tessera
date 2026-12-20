import {expect,it} from 'vitest';
import {createRichTable,hasRichTableContent,richTableEditingStatus} from '../../packages/domain/src/rich-table-content.js';
import {canonicalDocumentToEditor,editorDocumentToCanonical,parseRichDocument,richDocumentToString} from '@tessera-ts/domain';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {richBlockExtensions} from '../../packages/editor-ui/src/rich-block-editor.js';
import {sectionDocumentFromEditor,sectionDocumentForEditor} from '../../packages/editor-ui/src/rich-section-extension.js';
import {canonicalDocumentToEditor as editableProjection,editorDocumentToCanonical as savedProjection} from '../../packages/editor-ui/src/rich-document-adapter.js';
import type {RichEditorInstance} from '../../packages/editor-ui/src/rich-block-editor.js';
import {insertRichTable,tableInsertionReason,changeRichTable,toggleRichTableHeader,richTableAtSelection,setRichTableColumnWidth,richTableKeys,exitRichTable} from '../../packages/editor-ui/src/rich-table-extension.js';

// Resolve the already-installed editor dependency from its owning package.
// No root dependency or test-only production API is introduced.
const editorRequire=createRequire(resolve('packages/editor-ui/package.json'));
const core:unknown=await import(pathToFileURL(editorRequire.resolve('@tiptap/core').replace(/\.cjs$/,'.js')).href);
if(!core||typeof core!=='object'||!('getSchema'in core)||typeof core.getSchema!=='function')throw Error('Missing editor schema API');
const getSchema=core.getSchema as (extensions:ReturnType<typeof richBlockExtensions>)=>RichEditorInstance['state']['schema'];
const stateModule:unknown=await import(pathToFileURL(editorRequire.resolve('@tiptap/pm/state').replace(/\.cjs$/,'.js')).href);
if(!stateModule||typeof stateModule!=='object'||!('EditorState'in stateModule)||!('TextSelection'in stateModule))throw Error('Missing editor state API');
type TableState=RichEditorInstance['state'];
const State=stateModule.EditorState as {create(input:{schema:TableState['schema'];doc:TableState['doc'];selection?:TableState['selection'];plugins?:TableState['plugins']}):TableState};
const TextSelection=stateModule.TextSelection as {create(doc:TableState['doc'],anchor:number,head?:number):TableState['selection']};
const historyModule:unknown=await import(pathToFileURL(editorRequire.resolve('@tiptap/pm/history').replace(/\.cjs$/,'.js')).href);
if(!historyModule||typeof historyModule!=='object'||!('history'in historyModule)||typeof historyModule.history!=='function'||!('undo'in historyModule)||typeof historyModule.undo!=='function')throw Error('Missing editor history API');
const nativeHistory=historyModule.history as()=>TableState['plugins'][number],nativeUndo=historyModule.undo as(state:TableState,dispatch:(tr:TableState['tr'])=>void)=>boolean;
function editableState(document:unknown,position=1){const schema=getSchema(richBlockExtensions()),doc=schema.nodeFromJSON(editableProjection(document));return State.create({schema,doc,selection:TextSelection.create(doc,position)});}
it.each(['heading','codeBlock','paragraph'])('RBT11 both table exits reach a paragraph and preserve their %s neighbor and prior typing',kind=>{
 const schema=getSchema(richBlockExtensions()),table=schema.nodeFromJSON(editableProjection({type:'doc',schema:1,content:[createRichTable({rows:1,columns:1,headers:'none'})]})).child(0),neighbor=schema.nodes[kind]!.create(kind==='heading'?{level:2}:null,schema.text('Keep neighbor'));
 for(const before of[true,false]){
  const doc=schema.nodes.doc!.create(null,before?[neighbor,table]:[table,neighbor]);let state=State.create({schema,doc,selection:TextSelection.create(doc,(before?neighbor.nodeSize:0)+4),plugins:[nativeHistory()]});state=state.apply(state.tr.insertText('Prior'));const typed=state.doc;
  if(before){const getKeys=richTableKeys.config.addKeyboardShortcuts as unknown as(this:{editor:{readonly state:TableState;readonly view:{dispatch(tr:TableState['tr']):void}}})=>Record<string,()=>boolean>;expect(getKeys.call({editor:{get state(){return state;},view:{dispatch(tr){state=state.apply(tr);}}}})['Shift-Tab']!()).toBe(true);}else expect(exitRichTable(state,tr=>{state=state.apply(tr);})).toBe(true);
  expect(state.selection.$from.depth).toBe(1);expect(state.selection.$from.parent.type.name).toBe('paragraph');expect(state.doc.child(before?0:state.doc.childCount-1).toJSON()).toEqual(neighbor.toJSON());
  if(kind!=='paragraph'){expect(state.doc.childCount).toBe(3);expect(nativeUndo(state,tr=>{state=state.apply(tr);})).toBe(true);expect(state.doc.eq(typed)).toBe(true);}else expect(state.doc.eq(typed)).toBe(true);
  expect(nativeUndo(state,tr=>{state=state.apply(tr);})).toBe(true);expect(state.doc.eq(doc)).toBe(true);expect(nativeUndo(state,tr=>{state=state.apply(tr);})).toBe(false);
 }
});
it.each([1,50])('RBT11 final-cell Tab at 100 rows and %s columns explains the limit without a document, selection or history change',columns=>{
 const schema=getSchema(richBlockExtensions()),doc=schema.nodeFromJSON(editableProjection({type:'doc',schema:1,content:[createRichTable({rows:100,columns,headers:'none'})]}));let position=0;doc.descendants((node,pos)=>{if(node.type.name==='paragraph')position=pos+1;});let state=State.create({schema,doc,selection:TextSelection.create(doc,position),plugins:[nativeHistory()]});const initial=state.selection,errors:string[]=[];
 const getKeys=richTableKeys.config.addKeyboardShortcuts as unknown as(this:{options:{onError:(message:string)=>void};editor:{readonly state:TableState;readonly view:{dispatch(tr:TableState['tr']):void}}})=>Record<string,()=>boolean>;
 expect(getKeys.call({options:{onError:message=>errors.push(message)},editor:{get state(){return state;},view:{dispatch(tr){state=state.apply(tr);}}}}).Tab!()).toBe(true);expect(errors).toContainEqual(expect.stringMatching(/100.*5000/));expect(state.doc.eq(doc)).toBe(true);expect(state.selection.eq(initial)).toBe(true);expect(nativeUndo(state,tr=>{state=state.apply(tr);})).toBe(false);
});
it.each(['atom','table','list','paragraph','start'])('RBT11 ShiftTab reaches a root text paragraph without selecting or changing its %s predecessor',kind=>{
 const schema=getSchema(richBlockExtensions()),native=schema.nodeFromJSON(editableProjection({type:'doc',schema:1,content:[createRichTable({rows:1,columns:1,headers:'none'})]})),table=native.child(0),legacy={type:'columns',content:[{type:'column',content:[{type:'paragraph',content:[{type:'text',text:'Keep left'}]}]},{type:'column',content:[{type:'paragraph',content:[{type:'text',text:'Keep right'}]}]}]};
 const predecessor=kind==='atom'?schema.nodes.sectionFallback!.create({original:legacy}):kind==='table'?table:kind==='list'?schema.nodes.bulletList!.create(null,schema.nodes.listItem!.create(null,schema.nodes.paragraph!.create(null,schema.text('List')))):kind==='paragraph'?schema.nodes.paragraph!.create(null,schema.text('Before')):undefined;
 const doc=schema.nodes.doc!.create(null,[...(predecessor?[predecessor]:[]),table,schema.nodes.paragraph!.create(null,schema.text('Tail'))]);let state=State.create({schema,doc,selection:TextSelection.create(doc,(predecessor?.nodeSize??0)+4)});
 const getKeys=richTableKeys.config.addKeyboardShortcuts as unknown as(this:{editor:{readonly state:TableState;readonly view:{dispatch(tr:TableState['tr']):void}}})=>Record<string,()=>boolean>,keys=getKeys.call({editor:{get state(){return state;},view:{dispatch(tr){state=state.apply(tr);}}}});
 expect(keys['Shift-Tab']!()).toBe(true);expect(state.selection.empty).toBe(true);expect(state.selection.$from.parent.type.name).toBe('paragraph');expect(state.selection.$from.depth).toBe(1);expect(state.doc.childCount).toBe(doc.childCount+(kind==='paragraph'?0:1));if(predecessor)expect(state.doc.child(0).toJSON()).toEqual(predecessor.toJSON());if(kind==='paragraph')expect(state.doc.eq(doc)).toBe(true);
});
const corpus:unknown=JSON.parse(readFileSync('tests/fixtures/editor/rich-tables/corpus.json','utf8'));
if(!Array.isArray(corpus))throw Error('Invalid rich table fixture corpus');
for(const entry of corpus){if(!entry||typeof entry!=='object'||!('name'in entry)||!('document'in entry))throw Error('Invalid table fixture');it(`RBT03 RBT04 RBT08 native schema fixture ${String(entry.name)} survives unchanged`,()=>{
 const original=parseRichDocument(entry.document),before=JSON.stringify(original),schema=getSchema(richBlockExtensions());
 const node=schema.nodeFromJSON(editableProjection(original));node.check();
 expect(parseRichDocument(savedProjection(sectionDocumentFromEditor(node.toJSON())))).toEqual(original);expect(JSON.stringify(original)).toBe(before);
});}

it('RBT08 guarded final row and column commands cannot implicitly delete opaque or merged legacy tables',()=>{
 for(const cell of [{type:'tableCell',attrs:{colspan:2},content:[{type:'paragraph',content:[{type:'text',text:'Span'}]}]},{type:'tableCell',content:[{type:'futureWidget',payload:{keep:true}}]}]){
  const state=editableState({type:'doc',schema:1,content:[{type:'table',content:[{type:'tableRow',content:[cell]}]}]},4);
  expect(changeRichTable('deleteColumn')(state)).toBe(false);expect(changeRichTable('deleteRow')(state)).toBe(false);expect(changeRichTable('deleteTable')(state)).toBe(true);
 }
});
it('RBT05 RBT13 canonical left-only single-column headers remain idempotent across repeated save boundaries',()=>{
 for(const attrs of [undefined,{tesseraHeaderRows:false,tesseraHeaderColumns:true}]){
  const doc=parseRichDocument({type:'doc',schema:1,content:[{type:'table',...(attrs?{attrs}:{}),content:['A','B'].map(text=>({type:'tableRow',content:[{type:'tableCell',attrs:{header:true},content:[{type:'paragraph',content:[{type:'text',text}]}]}]}))}]});
  expect(parseRichDocument(editorDocumentToCanonical(doc))).toEqual(doc);const first=parseRichDocument(savedProjection(sectionDocumentFromEditor(getSchema(richBlockExtensions()).nodeFromJSON(editableProjection(doc)).toJSON())));expect(parseRichDocument(editorDocumentToCanonical(first))).toEqual(doc);
 }
});

it('RBT01 inserts at the styled root caret without losing either fragment',()=>{
 let state=editableState({type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:'AlphaBeta',marks:[{type:'bold'}]}]}]},6);
 expect(tableInsertionReason(state)).toBe('');
 expect(insertRichTable({rows:3,columns:3,headers:'both'})(state,tr=>{state=state.apply(tr);})).toBe(true);
 expect(state.doc.child(0).textContent).toBe('Alpha');expect(state.doc.child(1).type.name).toBe('table');expect(state.doc.child(2).textContent).toBe('Beta');
 expect(state.doc.child(0).firstChild?.marks[0]?.type.name).toBe('bold');expect(state.doc.child(2).firstChild?.marks[0]?.type.name).toBe('bold');
 expect(richTableAtSelection(state)).toMatchObject({row:1,column:1});
});
it.each(['atom','table','list'])('RBT01 empty and endpoint insertion before a %s leaves an immediate trailing paragraph and one Undo',kind=>{
 const schema=getSchema(richBlockExtensions()),table=schema.nodeFromJSON(editableProjection({type:'doc',schema:1,content:[createRichTable({rows:1,columns:1,headers:'none'})]})).child(0),legacy={type:'futureBlock',payload:{keep:'exact'}};
 const neighbor=kind==='atom'?schema.nodes.sectionFallback!.create({original:legacy}):kind==='table'?table:schema.nodes.bulletList!.create(null,schema.nodes.listItem!.create(null,schema.nodes.paragraph!.create(null,schema.text('Keep list'))));
 for(const text of['','Before']){
  const source=schema.nodes.paragraph!.create(null,text?schema.text(text,[schema.marks.bold!.create()]):undefined),doc=schema.nodes.doc!.create(null,[source,neighbor,schema.nodes.paragraph!.create(null,schema.text('Tail'))]);let state=State.create({schema,doc,selection:TextSelection.create(doc,1+text.length),plugins:[nativeHistory()]});
  if(text)state=state.apply(state.tr.insertText('X',1+text.length));const beforeInsertion=state.doc;
  expect(insertRichTable({rows:1,columns:1,headers:'none'})(state,tr=>{state=state.apply(tr);})).toBe(true);const index=text?1:0;expect(state.doc.child(index).type.name).toBe('table');expect(state.doc.child(index+1).type.name).toBe('paragraph');expect(state.doc.child(index+1).content.size).toBe(0);expect(state.doc.child(index+2).toJSON()).toEqual(neighbor.toJSON());if(text)expect(state.doc.child(0).toJSON()).toEqual(beforeInsertion.child(0).toJSON());
  expect(nativeUndo(state,tr=>{state=state.apply(tr);})).toBe(true);expect(state.doc.eq(beforeInsertion)).toBe(true);expect(nativeUndo(state,tr=>{state=state.apply(tr);})).toBe(!!text);expect(state.doc.eq(doc)).toBe(true);expect(nativeUndo(state,tr=>{state=state.apply(tr);})).toBe(false);
 }
});

it('RBT06 moves a whole row together and preserves a left header when a degenerate matrix grows',()=>{
 let state=editableState({type:'doc',schema:1,content:[{type:'paragraph',content:[]}]});
 insertRichTable({rows:1,columns:1,headers:'both'})(state,tr=>{state=state.apply(tr);});
 expect(changeRichTable('addRowAfter')(state,tr=>{state=state.apply(tr);})).toBe(true);
 expect(state.doc.firstChild?.type.name).toBe('table');
 const table=state.doc.firstChild!;expect(table.child(1).child(0).type.name).toBe('tableHeader');
 const before=state.doc.toJSON();
 expect(changeRichTable('moveRowUp')(state,tr=>{state=state.apply(tr);})).toBe(false);
 expect(state.doc.toJSON()).toEqual(before);
 expect(toggleRichTableHeader('left')(state,tr=>{state=state.apply(tr);})).toBe(true);
});

it('RBT06 RBT17 inserting a row retains the width of every existing column',()=>{
 let state=editableState({type:'doc',schema:1,content:[{type:'paragraph',content:[]}]});
 insertRichTable({rows:3,columns:3,headers:'both'})(state,tr=>{state=state.apply(tr);});
 setRichTableColumnWidth(180)(state,tr=>{state=state.apply(tr);});
 changeRichTable('addRowBefore')(state,tr=>{state=state.apply(tr);});
 const table=state.doc.firstChild!;
 expect(Array.from({length:table.childCount},(_,r)=>table.child(r).child(1).attrs.colwidth)).toEqual([[180],[180],[180],[180]]);
});

it('RBT05 regression: a left header in a single-column table never becomes a top-header row',()=>{
 const document=parseRichDocument(JSON.parse(readFileSync('tests/fixtures/editor/rich-tables/left-header-single-column.json','utf8')));
 const native=getSchema(richBlockExtensions()).nodeFromJSON(canonicalDocumentToEditor(document));
 expect(parseRichDocument(editorDocumentToCanonical(sectionDocumentFromEditor(native.toJSON())))).toEqual(document);
});

it('RBT04 opaque cell descendants stay readable and survive an actual native editor schema round-trip',()=>{
 const future={type:'futureWidget',attrs:{token:17},content:[{type:'text',text:'Retain opaque content'}]};
 const input=parseRichDocument({type:'doc',schema:1,content:[{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[future]},{type:'tableCell',content:[{type:'paragraph',content:[{type:'text',text:'Editable neighbor'}]}]}]}]}]});
 const native=getSchema(richBlockExtensions()).nodeFromJSON(editableProjection(input));
 expect(native.textContent).toContain('Editable neighbor');
 expect(parseRichDocument(savedProjection(sectionDocumentFromEditor(native.toJSON())))).toEqual(input);
});

it('RBT04 legacy foreign table attributes are not consumed as editor header metadata',()=>{
 const input=parseRichDocument({type:'doc',schema:1,content:[{type:'table',attrs:{headerRows:7,headerColumns:'legacy',caption:'Keep'},content:[{type:'tableRow',content:[{type:'tableCell',content:[{type:'paragraph',content:[]}]}]}]}]});
 const native=getSchema(richBlockExtensions()).nodeFromJSON(editableProjection(input));
 expect(parseRichDocument(savedProjection(sectionDocumentFromEditor(native.toJSON())))).toEqual(input);
});

it('RBT03 RBT04 native ordered-list defaults do not rewrite legacy list attributes',()=>{
 const list={type:'orderedList',content:[{type:'listItem',content:[{type:'paragraph',content:[{type:'text',text:'Keep numbering'}]}]}]};
 const input=parseRichDocument({type:'doc',schema:1,content:[{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[list]}]}]}]});
 const native=getSchema(richBlockExtensions()).nodeFromJSON(editableProjection(input));
 expect(parseRichDocument(savedProjection(sectionDocumentFromEditor(native.toJSON())))).toEqual(input);
});

it('RBT01 RBT05 creates independent top left and matrix headers within canonical schema1',()=>{
 for(const headers of ['none','top','left','both'] as const){
  const table=createRichTable({rows:3,columns:3,headers});
  const document=parseRichDocument({type:'doc',schema:1,content:[table]});
  expect(table.content).toHaveLength(3);
  expect(table.content.every(row=>row.content.length===3)).toBe(true);
  expect(table.content[0]!.type).toBe(headers==='top'||headers==='both'?'tableHeaderRow':'tableRow');
  expect(table.content[1]!.content[0]!.attrs?.header??false).toBe(headers==='left'||headers==='both');
  expect(parseRichDocument(editorDocumentToCanonical(canonicalDocumentToEditor(document)))).toEqual(document);
 }
});

it('RBT15 rejects invalid dimensions without partially constructing a table',()=>{
 for(const [rows,columns] of [[0,2],[2,0],[101,2],[2,51],[1.5,2],[NaN,2],[2,Infinity]] as const){
  expect(()=>createRichTable({rows,columns,headers:'top'})).toThrow();
 }
});

it('RBT23 structural content depends on validated table nodes, not separators or opaque lookalikes',()=>{
 expect(hasRichTableContent({type:'doc',schema:1,content:[createRichTable({rows:1,columns:1,headers:'none'})]})).toBe(true);
 expect(hasRichTableContent({type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:' | '}]}]})).toBe(false);
 expect(hasRichTableContent({type:'doc',schema:1,content:[{type:'future',payload:{type:'table',content:[]}}]})).toBe(false);
 expect(hasRichTableContent({type:'doc',schema:1,content:[{type:'table',content:[]}]})).toBe(false);
});

it('RBT03 RBT04 RBT08 guards spans and unknown content without mutating legacy data',()=>{
 const table=createRichTable({rows:2,columns:2,headers:'both'});
 expect(richTableEditingStatus(table)).toMatchObject({rectangular:true,hasSpans:false,hasOpaque:false});
 const merged={...table,content:table.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>r===0&&c===0?{...cell,attrs:{colspan:2}}:cell)}))};
 const future={...table,content:[{type:'tableRow',content:[{type:'tableCell',content:[{type:'future',attrs:{token:7},content:[{type:'text',text:'Keep'}]}]}]}]};
 const before=richDocumentToString({type:'doc',schema:1,content:[future]});
 expect(richTableEditingStatus(merged).hasSpans).toBe(true);
 expect(richTableEditingStatus(future).hasOpaque).toBe(true);
 expect(richDocumentToString({type:'doc',schema:1,content:[future]})).toBe(before);
});
const geometryData:unknown=JSON.parse(readFileSync('tests/fixtures/editor/rich-tables/legacy-geometry.json','utf8'));
if(!Array.isArray(geometryData))throw Error('Invalid legacy geometry fixtures');
const geometryCases=geometryData.map((entry:unknown)=>{if(!entry||typeof entry!=='object'||!('name'in entry)||typeof entry.name!=='string'||!('safe'in entry)||typeof entry.safe!=='boolean'||!('table'in entry))throw Error('Invalid geometry fixture');const table=parseRichDocument({type:'doc',schema:1,content:[entry.table]}).content[0];if(table?.type!=='table')throw Error('Missing fixture table');return{name:entry.name,safe:entry.safe,table};});
const tablePluginApi:unknown=await import(pathToFileURL(editorRequire.resolve('@tiptap/pm/tables').replace(/\.cjs$/,'.js')).href);
if(!tablePluginApi||typeof tablePluginApi!=='object'||!('tableEditing'in tablePluginApi)||typeof tablePluginApi.tableEditing!=='function')throw Error('Missing actual table editing plugin');
const tableEditing=tablePluginApi.tableEditing as()=>TableState['plugins'][number];
const geometry=(table:TableState['doc'])=>Array.from({length:table.childCount},(_,r)=>Array.from({length:table.child(r).childCount},(_,c)=>{const attrs=table.child(r).child(c).attrs;return{colspan:attrs.colspan as unknown,rowspan:attrs.rowspan as unknown,colwidth:attrs.colwidth as unknown};}));
function editFirstNativeText(state:TableState):TableState{let position:number|undefined;state.doc.descendants((node,pos)=>{if(position===undefined&&node.isText)position=pos+(node.text?.length??0);});if(position===undefined)throw Error('Missing editable fixture text');return state.applyTransaction(state.tr.insertText('!',position)).state;}
it.each(geometryCases)('RBT04 native table plugins preserve saved $name geometry through a readable guard',({safe,table})=>{
 const schema=getSchema(richBlockExtensions()),document={type:'doc',schema:1,content:[table,{type:'paragraph',content:[{type:'text',text:'Neighbor'}]}]},raw=schema.nodeFromJSON(sectionDocumentForEditor(canonicalDocumentToEditor(document))),control=State.create({schema,doc:raw,plugins:[tableEditing()]}),normalized=editFirstNativeText(control);
 if(safe)expect(geometry(normalized.doc.child(0))).toEqual(geometry(raw.child(0)));else expect(geometry(normalized.doc.child(0))).not.toEqual(geometry(raw.child(0)));
 const projection=schema.nodeFromJSON(sectionDocumentForEditor(editableProjection(document))),before=JSON.stringify(table);let state=State.create({schema,doc:projection,plugins:[tableEditing()]});
 if(safe){expect(state.doc.child(0).type.name).toBe('table');state=editFirstNativeText(state);}else{expect(state.doc.child(0).type.name).toBe('richTableOpaque');state=state.applyTransaction(state.tr.insertText('X',state.doc.child(0).nodeSize+1)).state;}
 const saved=parseRichDocument(savedProjection(sectionDocumentFromEditor(state.doc.toJSON()))),expected=safe?JSON.parse(before.replace('"text":"A"','"text":"A!"')) as unknown:table;expect(saved.content[0]).toEqual(expected);expect(JSON.stringify(table)).toBe(before);
});
it('RBT04 RBT26 a legacy list whose first item block is a heading stays valid and lossless in the native cell',()=>{
 const list={type:'orderedList',attrs:{start:3},content:[{type:'listItem',content:[{type:'heading',attrs:{style:{fontSize:20}},content:[{type:'text',text:'Keep heading'}]}]}]},table={type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[list]}]}]},document=parseRichDocument({type:'doc',schema:1,content:[table]}),schema=getSchema(richBlockExtensions()),projected=schema.nodeFromJSON(sectionDocumentForEditor(editableProjection(document)));
 expect(()=>projected.check()).not.toThrow();expect(projected.child(0).child(0).child(0).child(0).type.name).toBe('richTableOpaque');expect(parseRichDocument(savedProjection(sectionDocumentFromEditor(projected.toJSON())))).toEqual(document);
});
it('RBT04 a future inline descendant keeps its complete cell paragraph readable and lossless',()=>{
 const paragraph={type:'paragraph',content:[{type:'text',text:'Keep '},{type:'futureInline',payload:{version:9},content:[{type:'text',text:'future'}]}]},table={type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[paragraph]}]}]},document=parseRichDocument({type:'doc',schema:1,content:[table]}),schema=getSchema(richBlockExtensions()),projected=schema.nodeFromJSON(sectionDocumentForEditor(editableProjection(document)));
 expect(()=>projected.check()).not.toThrow();expect(projected.child(0).child(0).child(0).child(0).type.name).toBe('richTableOpaque');expect(parseRichDocument(savedProjection(sectionDocumentFromEditor(projected.toJSON())))).toEqual(document);
});
