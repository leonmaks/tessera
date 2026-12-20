import {it,expect,vi} from 'vitest';
import {randomUUID,createHash} from 'node:crypto';
import {createEditorRuntime} from '../../packages/graph-worker/src/editor-runtime.js';
import {sortRichTable,parseRichDocument,editorDocumentToCanonical as normalizeDraft,type RichDocument} from '@tessera-ts/domain';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRichTable,createRichTableView,remapRichTableView,type RichTableViewState} from '@tessera-ts/domain';
import {richBlockExtensions,type RichEditorInstance} from '../../packages/editor-ui/src/rich-block-editor.js';
it('RTS209 authoritative semantic references and UUID topology survive row sorting and saved Undo',async()=>{
 const runtime=createEditorRuntime(':memory:');const run=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 try{const page=(await run({kind:'page.create',title:'Reference sort'})).focus!,block=(await run({kind:'block.insert',parent:page,content:'Seed'})).focus!,base=createRichTable({rows:3,columns:2,headers:'top'});
 const table={...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:[{type:'paragraph' as const,content:c?[{type:'text' as const,text:'[[RealReference]]'},{type:'text' as const,text:'[[CodeLiteral]]',marks:[{type:'code' as const}]}]:[{type:'text' as const,text:['Key','b','a'][r]!}]}]}))}))};
 const doc:RichDocument={type:'doc',schema:1,content:[table]};await run({kind:'block.content.set',uuid:block,document:doc});const before=await runtime.read();expect(await runtime.backlinks('page','RealReference')).toEqual([block]);expect(await runtime.backlinks('page','CodeLiteral')).toEqual([]);
 await run({kind:'block.content.set',uuid:block,document:{...doc,content:[sortRichTable(table,0,'text','asc').table]}});const after=await runtime.read();expect(after.blocks.map(b=>[b.uuid,b.parent,b.page,b.order])).toEqual(before.blocks.map(b=>[b.uuid,b.parent,b.page,b.order]));expect(after.revision).toBe(before.revision+1);expect(await runtime.backlinks('page','RealReference')).toEqual([block]);expect(await runtime.backlinks('page','CodeLiteral')).toEqual([]);
 await run({kind:'history.undo'});expect((await runtime.read()).blocks.find(b=>b.uuid===block)?.document).toEqual(doc);expect(await runtime.backlinks('page','RealReference')).toEqual([block]);
 }finally{await runtime.close();}
});
import {canonicalDocumentToEditor,editorDocumentToCanonical} from '../../packages/editor-ui/src/rich-document-adapter.js';
import {canonicalRichTable,canonicalRichTableDocument,isCanonicalRichTableDocument} from '../../packages/editor-ui/src/rich-table-selection.js';
import {sectionDocumentFromEditor} from '../../packages/editor-ui/src/rich-section-extension.js';
import {changeRichTable,toggleRichTableHeader,tableCellPosition} from '../../packages/editor-ui/src/rich-table-extension.js';
import {createRichTableViewPlugin,sortRichTableCommand} from '../../packages/editor-ui/src/rich-table-view-extension.js';
import {clearRichTableCells,copyRichTableSelection,pasteRichTableCells,textGridToCells} from '../../packages/editor-ui/src/rich-table-clipboard.js';
type State=RichEditorInstance['state'];
const require=createRequire(resolve('packages/editor-ui/package.json'));
const load=async(name:string):Promise<Record<string,unknown>>=>{const v:unknown=await import(pathToFileURL(require.resolve(name).replace(/\.cjs$/,'.js')).href);if(!v||typeof v!=='object')throw Error('Missing actual native editor module');return v as Record<string,unknown>;};
const core=await load('@tiptap/core'),pm=await load('@tiptap/pm/state'),historyModule=await load('@tiptap/pm/history');
const schema=(core.getSchema as(extensions:ReturnType<typeof richBlockExtensions>)=>State['schema'])(richBlockExtensions());
const StateClass=pm.EditorState as{create(input:{schema:State['schema'];doc:State['doc'];selection:State['selection'];plugins:State['plugins']}):State};
const Selection=pm.TextSelection as{create(doc:State['doc'],pos:number):State['selection']};
const history=historyModule.history as()=>State['plugins'][number],undo=historyModule.undo as(state:State,dispatch:(tr:State['tr'])=>void)=>boolean;
const tableModule=await load('@tiptap/pm/tables'),CellSelectionClass=tableModule.CellSelection as{create(doc:State['doc'],anchor:number,head:number):State['selection']};
function fixture(){const t=createRichTable({rows:3,columns:2,headers:'both'}),table={...t,content:t.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:[{type:'paragraph',content:[{type:'text',text:c?`payload${r}`:['Header','b','a'][r]!}]}]}))}))};return schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[table,{type:'paragraph',content:[]}]}));}
it('RTS217 preference baselines equal the complete semantic draft-save boundary',()=>{
 const doc=fixture(),saved=parseRichDocument(JSON.parse(JSON.stringify(normalizeDraft(editorDocumentToCanonical(sectionDocumentFromEditor(doc.toJSON()))))));expect(canonicalRichTable(doc.child(0))).toEqual(saved.content[0]);
});
it('RTS207 RTS202 real native sort is one intention after typing and remaps hidden rows and caret',()=>{
 const doc=fixture();let view:RichTableViewState={...createRichTableView(),hiddenRows:[2]};const plugin=createRichTableViewPlugin({read:()=>view,onMap:(_index,rows,columns)=>{view=remapRichTableView(view,rows,columns);}});const context={node:doc.child(0),position:0,row:1,column:1};let state=StateClass.create({schema,doc,selection:Selection.create(doc,tableCellPosition(context,1,1)+2),plugins:[history(),plugin]});state=state.applyTransaction(state.tr.insertText('Prior')).state;const typed=state.doc;
 expect(sortRichTableCommand(0,'text','asc')(state,tr=>{state=state.applyTransaction(tr).state;})).toBe(true);expect(state.selection.$from.parent.textContent).toBe('Priorpayload1');expect(state.selection.$from.index(1)).toBe(2);expect(view.hiddenRows).toEqual([1]);expect(undo(state,tr=>{state=state.applyTransaction(tr).state;})).toBe(true);expect(state.doc.eq(typed)).toBe(true);expect(view.hiddenRows).toEqual([2]);expect(undo(state,tr=>{state=state.applyTransaction(tr).state;})).toBe(true);expect(state.doc.eq(doc)).toBe(true);
});
it('RTS203 native no-op sort creates no history or selection change',()=>{
 const doc=fixture();let state=StateClass.create({schema,doc,selection:Selection.create(doc,4),plugins:[history(),createRichTableViewPlugin({read:()=>createRichTableView()})]});const selection=state.selection;expect(sortRichTableCommand(0,'text','desc')(state,tr=>{state=state.applyTransaction(tr).state;})).toBe(false);expect(state.doc.eq(doc)).toBe(true);expect(state.selection.eq(selection)).toBe(true);expect(undo(state,tr=>{state=state.applyTransaction(tr).state;})).toBe(false);
});
it('RTS207 typing after a sort has its own native Undo intention',()=>{
 const doc=fixture(),context={node:doc.child(0),position:0,row:1,column:1};let state=StateClass.create({schema,doc,selection:Selection.create(doc,tableCellPosition(context,1,1)+2),plugins:[history(),createRichTableViewPlugin({read:()=>undefined})]});sortRichTableCommand(0,'text','asc')(state,tr=>{state=state.applyTransaction(tr).state;});const sorted=state.doc;state=state.applyTransaction(state.tr.insertText('After')).state;expect(undo(state,tr=>{state=state.applyTransaction(tr).state;})).toBe(true);expect(state.doc.eq(sorted)).toBe(true);expect(undo(state,tr=>{state=state.applyTransaction(tr).state;})).toBe(true);expect(state.doc.eq(doc)).toBe(true);
});
it('RTS217 native typing publishes an exact local table map before document observers',()=>{
 const doc=fixture(),seen:string[]=[];const context={node:doc.child(0),position:0,row:1,column:1};let state=StateClass.create({schema,doc,selection:Selection.create(doc,tableCellPosition(context,1,1)+2),plugins:[history(),createRichTableViewPlugin({read:()=>({...createRichTableView(),hiddenRows:[2]}),onMap:(_index,rows,columns,table)=>{expect(rows).toEqual([0,1,2]);expect(columns).toEqual([0,1]);seen.push(JSON.stringify(table));}})]});state=state.applyTransaction(state.tr.insertText('Typed')).state;expect(seen).toHaveLength(1);expect(seen[0]).toContain('Typedpayload1');
});
it('RTS217 exact root shifts preserve an unchanged hidden table and its address',()=>{
 const doc=fixture(),view={...createRichTableView(),hiddenRows:[2]},maps:(readonly(number|undefined)[])[]=[];let address=0;const context={node:doc.child(0),position:0,row:1,column:1};let state=StateClass.create({schema,doc,selection:Selection.create(doc,tableCellPosition(context,1,1)+2),plugins:[history(),createRichTableViewPlugin({read:index=>index===address?view:undefined,onRootMap:map=>{maps.push(map);address=map.indexOf(address);}})]});state=state.applyTransaction(state.tr.insert(0,schema.nodes.paragraph!.create())).state;expect(state.doc.child(1)).toBe(doc.child(0));expect(address).toBe(1);expect(maps).toEqual([[undefined,0,1]]);expect(undo(state,tr=>{state=state.applyTransaction(tr).state;})).toBe(true);expect(address).toBe(0);expect(state.doc.eq(doc)).toBe(true);
});
it('RTS211 RTS228 view refresh is not a document/history transaction and cannot empty a table',()=>{
 const doc=fixture(),view={...createRichTableView(),hiddenRows:[1,2]};let state=StateClass.create({schema,doc,selection:Selection.create(doc,4),plugins:[history(),createRichTableViewPlugin({read:()=>view})]});const before=state.doc;state=state.applyTransaction(state.tr.setMeta('richTableViewRefresh',true).setMeta('addToHistory',false)).state;expect(state.doc).toBe(before);expect(undo(state,tr=>{state=state.applyTransaction(tr).state;})).toBe(false);expect(state.doc.child(0).childCount).toBe(3);
});
it('RTS221 a range crossing an omitted physical row rejects clear and copy before dispatch or publication',()=>{
 const doc=fixture(),context={node:doc.child(0),position:0,row:0,column:0},view={...createRichTableView(),hiddenRows:[1]},selection=CellSelectionClass.create(doc,tableCellPosition(context,0,0),tableCellPosition(context,2,1)),state=StateClass.create({schema,doc,selection,plugins:[history(),createRichTableViewPlugin({read:()=>view})]});let dispatched=false;
 expect(()=>clearRichTableCells(state,()=>{dispatched=true;})).toThrow(/скрыт|невидим/);expect(()=>copyRichTableSelection(state,undefined as never)).toThrow(/скрыт|невидим/);expect(dispatched).toBe(false);expect(state.doc).toBe(doc);expect(state.selection).toBe(selection);
});
it('RTS221 pinning alone retains ordinary paste expansion without treating new coordinates as hidden',()=>{
 const doc=fixture(),context={node:doc.child(0),position:0,row:2,column:1},view={...createRichTableView(),pinTop:true};let state=StateClass.create({schema,doc,selection:Selection.create(doc,tableCellPosition(context,2,1)+2),plugins:[history(),createRichTableViewPlugin({read:()=>view})]});expect(pasteRichTableCells(textGridToCells(schema,[['A','B'],['C','D']]))(state,tr=>{state=state.applyTransaction(tr).state;})).toBe(true);expect(state.doc.child(0).childCount).toBe(4);expect(state.doc.child(0).firstChild!.childCount).toBe(3);
});

it('RTS207 two effective pending sorts require two independent Undo operations',()=>{
 const doc=fixture();let view:RichTableViewState={...createRichTableView(),hiddenRows:[2]};const context={node:doc.child(0),position:0,row:1,column:1};let state=StateClass.create({schema,doc,selection:Selection.create(doc,tableCellPosition(context,1,1)+2),plugins:[history(),createRichTableViewPlugin({read:()=>view,onMap:(_index,rows,columns)=>{view=remapRichTableView(view,rows,columns);}})]});
 state=state.applyTransaction(state.tr.insertText('Prior')).state;const typed=state.doc;expect(typed.textContent).toContain('Prior');const dispatch=(tr:State['tr'])=>{state=state.applyTransaction(tr).state;};
 expect(sortRichTableCommand(0,'text','asc')(state,dispatch)).toBe(true);const first=state.doc;expect(view.hiddenRows).toEqual([1]);
 expect(sortRichTableCommand(0,'text','desc')(state,dispatch)).toBe(true);expect(state.doc.eq(typed)).toBe(true);expect(view.hiddenRows).toEqual([2]);
 expect(undo(state,dispatch)).toBe(true);expect(state.doc.eq(first)).toBe(true);expect(view.hiddenRows).toEqual([1]);expect(state.doc.textContent).toContain('Prior');
 expect(undo(state,dispatch)).toBe(true);expect(state.doc.eq(typed)).toBe(true);expect(view.hiddenRows).toEqual([2]);expect(state.doc.textContent).toContain('Prior');
 expect(undo(state,dispatch)).toBe(true);expect(state.doc.eq(doc)).toBe(true);
});

it('RTS207 immutable native table projection equals the complete semantic save pipeline',()=>{
 const doc=fixture(),expected=(node:State['doc'])=>parseRichDocument(JSON.parse(JSON.stringify(normalizeDraft(editorDocumentToCanonical(sectionDocumentFromEditor(node.toJSON()))))));
 expect(canonicalRichTableDocument(doc)).toEqual(expected(doc));expect(Object.isFrozen(canonicalRichTableDocument(doc))).toBe(true);
 let state=StateClass.create({schema,doc,selection:Selection.create(doc,4),plugins:[history(),createRichTableViewPlugin({read:()=>undefined})]});
 sortRichTableCommand(0,'text','asc')(state,tr=>{state=state.applyTransaction(tr).state;});
 expect(canonicalRichTableDocument(state.doc)).toEqual(expected(state.doc));expect(canonicalRichTableDocument(state.doc).content[0]).toBe(canonicalRichTable(state.doc.child(0)));expect(canonicalRichTableDocument(doc)).toEqual(expected(doc));
});

it('RTS207 canonical proof cannot be forged by frozen or cloned external payloads',()=>{
 const doc=canonicalRichTableDocument(fixture());expect(isCanonicalRichTableDocument(doc)).toBe(true);expect(isCanonicalRichTableDocument(JSON.parse(JSON.stringify(doc)))).toBe(false);expect(isCanonicalRichTableDocument(Object.freeze({type:'doc',schema:1,content:[]}))).toBe(false);expect(isCanonicalRichTableDocument(null)).toBe(false);
});

it('RTS217 native column-move Undo and Redo remap newly applied hiding and predicates',()=>{
 const original=createRichTable({rows:3,columns:3,headers:'both'}),table={...original,content:original.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:[{type:'paragraph',content:[{type:'text',text:`${r}:${c}`}]}]}))}))},doc=schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[table]})),context={node:doc.child(0),position:0,row:1,column:1};let view=createRichTableView();
 let state=StateClass.create({schema,doc,selection:Selection.create(doc,tableCellPosition(context,1,1)+2),plugins:[history(),createRichTableViewPlugin({read:()=>view,onMap:(_index,rows,columns)=>{view=remapRichTableView(view,rows,columns);}})]});const dispatch=(tr:State['tr'])=>{state=state.applyTransaction(tr).state;};
 expect(changeRichTable('moveColumnRight')(state,dispatch)).toBe(true);const moved=state.doc;view={...createRichTableView(),hiddenColumns:[2],filters:[{column:2,mode:'text',operator:'contains',value:'1'}]};
 expect(undo(state,dispatch)).toBe(true);expect(state.doc.eq(doc)).toBe(true);expect(view.hiddenColumns).toEqual([1]);expect(view.filters[0]?.column).toBe(1);
 const redo=historyModule.redo as typeof undo;expect(redo(state,dispatch)).toBe(true);expect(state.doc.eq(moved)).toBe(true);expect(view.hiddenColumns).toEqual([2]);expect(view.filters[0]?.column).toBe(2);
});

for(const action of ['moveRowDown','deleteColumn','addColumnBefore'] as const)it(`RTS217 native ${action} history retains exact inverse and forward coordinates`,()=>{
 const base=createRichTable({rows:3,columns:3,headers:'both'}),table={...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:[{type:'paragraph',content:[{type:'text',text:`${r}:${c}`}]}]}))}))},doc=schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[table]})),context={node:doc.child(0),position:0,row:1,column:1};let view=createRichTableView();let state=StateClass.create({schema,doc,selection:Selection.create(doc,tableCellPosition(context,1,1)+2),plugins:[history(),createRichTableViewPlugin({read:()=>view,onMap:(_index,rows,columns)=>{view=remapRichTableView(view,rows,columns);}})]});const dispatch=(tr:State['tr'])=>{state=state.applyTransaction(tr).state;};expect(changeRichTable(action)(state,dispatch)).toBe(true);const changed=state.doc;
 const row=action==='moveRowDown',after=action==='deleteColumn'?1:2,before=action==='deleteColumn'?2:1;view={...createRichTableView(),...(row?{hiddenRows:[after]}:{hiddenColumns:[after],filters:[{column:after,mode:'text' as const,operator:'contains' as const,value:''}]})};
 expect(undo(state,dispatch)).toBe(true);expect(state.doc.eq(doc)).toBe(true);expect(row?view.hiddenRows:view.hiddenColumns).toEqual([before]);if(!row)expect(view.filters[0]?.column).toBe(before);
 expect((historyModule.redo as typeof undo)(state,dispatch)).toBe(true);expect(state.doc.eq(changed)).toBe(true);expect(row?view.hiddenRows:view.hiddenColumns).toEqual([after]);if(!row)expect(view.filters[0]?.column).toBe(after);
});

import {RichTableViewPreferences} from '../../apps/web/src/rich-table-view-preferences.js';
for(const kind of ['top','left','last-visible'] as const)it(`RTS217 actual native ${kind} Undo/Redo reconciles personal view without rejected publication`,async()=>{
 const base=createRichTable({rows:3,columns:kind==='last-visible'?2:3,headers:kind==='last-visible'?'none':'both'}),doc=schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[base]})),context={node:doc.child(0),position:0,row:1,column:1},storage=new Map<string,string>(),store=new RichTableViewPreferences('g',`native-${kind}`,{getItem:key=>storage.get(key)??null,setItem:(key,value)=>{storage.set(key,value);},removeItem:key=>{storage.delete(key);}},async value=>createHash('sha256').update(value).digest('hex')),pending:Promise<void>[]=[],rejected:unknown[]=[];
 await store.load(0,canonicalRichTable(doc.child(0)));let state=StateClass.create({schema,doc,selection:Selection.create(doc,tableCellPosition(context,1,1)+2),plugins:[history(),createRichTableViewPlugin({read:index=>store.read(index),onMap:(index,rows,columns,table)=>{pending.push(store.local(index,table,rows,columns).catch(error=>{rejected.push(error);}));}})]});const dispatch=(tr:State['tr'])=>{state=state.applyTransaction(tr).state;},settled=async()=>{await Promise.all(pending.splice(0));expect(rejected).toEqual([]);};
 expect((kind==='last-visible'?changeRichTable('addColumnBefore'):toggleRichTableHeader(kind))(state,dispatch)).toBe(true);await settled();const changed=state.doc,table=canonicalRichTable(changed.child(0));
 await store.set(0,table,{...createRichTableView(),...(kind==='top'?{hiddenRows:[0,2],pinLeft:true}:kind==='left'?{hiddenColumns:[0,2],pinTop:true}:{hiddenColumns:[0,2],filters:[{column:2,mode:'text' as const,operator:'contains' as const,value:''}]})});
 expect(undo(state,dispatch)).toBe(true);await settled();expect(state.doc.eq(doc)).toBe(true);expect(kind==='top'?store.read(0).hiddenRows:store.read(0).hiddenColumns).toEqual(kind==='last-visible'?[]:[2]);expect(store.status).toMatch(/заголов|видим|столб/i);if(kind==='top')expect(store.read(0).pinLeft).toBe(true);if(kind==='left')expect(store.read(0).pinTop).toBe(true);if(kind==='last-visible')expect(store.read(0).filters[0]?.column).toBe(1);
 expect((historyModule.redo as typeof undo)(state,dispatch)).toBe(true);await settled();expect(state.doc.eq(changed)).toBe(true);expect(kind==='top'?store.read(0).hiddenRows:store.read(0).hiddenColumns).toEqual(kind==='last-visible'?[]:[2]);
});

it('RTS217 default-view typing saved before enabling preferences keeps its view through authoritative saved Undo',async()=>{
 const runtime=createEditorRuntime(':memory:'),run=async(command:unknown)=>runtime.execute({operationId:randomUUID(),revision:(await runtime.read()).revision,command});
 try{const page=(await run({kind:'page.create',title:'Default view lineage'})).focus!,block=(await run({kind:'block.insert',parent:page,content:'Seed'})).focus!,doc=fixture(),base=canonicalRichTable(doc.child(0)),original={type:'doc',schema:1,content:[base]};await run({kind:'block.content.set',uuid:block,document:original});const store=new RichTableViewPreferences('g',block,undefined,async value=>createHash('sha256').update(value).digest('hex'));await store.load(0,base);const pending:Promise<void>[]=[],context={node:doc.child(0),position:0,row:1,column:1};let state=StateClass.create({schema,doc,selection:Selection.create(doc,tableCellPosition(context,1,1)+2),plugins:[history(),createRichTableViewPlugin({read:index=>{const view=store.read(index);return view.hiddenRows.length||view.pinTop?view:undefined;},onMap:(index,rows,columns,table)=>{pending.push(store.local(index,table,rows,columns));}})]});state=state.applyTransaction(state.tr.insertText('Typed')).state;await Promise.all(pending);const edited=canonicalRichTable(state.doc.child(0));await run({kind:'block.content.set',uuid:block,document:{...original,content:[edited]}});await store.acknowledge(0,edited,false);await store.set(0,edited,{...createRichTableView(),hiddenRows:[2],pinTop:true},edited);await run({kind:'history.undo'});const restored=parseRichDocument((await runtime.read()).blocks.find(b=>b.uuid===block)?.document).content[0];if(restored?.type!=='table')throw Error('Missing saved Undo table');await store.acknowledge(0,restored,false);expect(restored).toEqual(base);expect(store.read(0).hiddenRows).toEqual([2]);expect(store.read(0).pinTop).toBe(true);
 }finally{await runtime.close();}
});

for(const headers of ['both','left','none'] as const)for(const rowIndex of[0,1])it(`RTS217 incremental ${headers} row${rowIndex} typing equals complete semantic canonicalization`,()=>{
 const base=createRichTable({rows:3,columns:headers==='left'?1:2,headers}),table={...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:[{type:'paragraph',content:[{type:'text',text:`R${r}C${c}`}]}]}))}))},doc=schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[table]}));canonicalRichTable(doc.child(0));const context={node:doc.child(0),position:0,row:rowIndex,column:0};let state=StateClass.create({schema,doc,selection:Selection.create(doc,tableCellPosition(context,rowIndex,0)+2),plugins:[]});state=state.applyTransaction(state.tr.insertText('Typed')).state;const full=parseRichDocument(JSON.parse(JSON.stringify(normalizeDraft(editorDocumentToCanonical(sectionDocumentFromEditor(state.doc.toJSON()))))));expect(canonicalRichTable(state.doc.child(0))).toEqual(full.content[0]);expect(canonicalRichTable(doc.child(0))).toEqual(parseRichDocument(JSON.parse(JSON.stringify(normalizeDraft(editorDocumentToCanonical(sectionDocumentFromEditor(doc.toJSON())))))).content[0]);
});

it('RTS233 a fully omitted table-only document uses an external-control selection without editing',()=>{const table=createRichTable({rows:1,columns:1,headers:'none'}),doc=schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[table]})),state=StateClass.create({schema,doc,selection:Selection.create(doc,4),plugins:[history(),createRichTableViewPlugin({read:()=>({...createRichTableView(),hiddenRows:[0]})})]}),next=state.applyTransaction(state.tr.setSelection(Selection.create(doc,4))).state;expect(next.selection.constructor.name).toBe('AllSelection');expect(next.doc.eq(doc)).toBe(true);expect(undo(next,()=>{})).toBe(false);});
for(const mode of ['hidden','filtered'] as const)it(`RTS233 ${mode} headerless root table cannot trap modifier navigation in omitted cells`,()=>{
 const table=createRichTable({rows:2,columns:2,headers:'none'}),doc=schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[table,{type:'paragraph',content:[{type:'text',text:'Reachable'}]}]})),view:RichTableViewState={...createRichTableView(),...(mode==='hidden'?{hiddenRows:[0,1]}:{filters:[{column:0,mode:'text',operator:'contains',value:'absent'} as const]})};
 let state=StateClass.create({schema,doc,selection:Selection.create(doc,doc.child(0).nodeSize+1),plugins:[history(),createRichTableViewPlugin({read:()=>view})]});
 state=state.applyTransaction(state.tr.setSelection(Selection.create(doc,4))).state;expect(state.selection.$from.depth).toBe(1);expect(state.selection.$from.parent.textContent).toBe('Reachable');expect(state.doc.eq(doc)).toBe(true);expect(undo(state,()=>{})).toBe(false);
});

// Permanent performance-repair regressions: the original complete validator remains the oracle.
import fc from 'fast-check';
import {createRichSectionDocumentFilter} from '../../packages/editor-ui/src/rich-section-extension.js';
import {registerTableRowPermutation,consumeTableRowPermutation} from '../../packages/editor-ui/src/rich-document-validation.js';
const originalSectionAccepts=(doc:State['doc']):boolean=>{try{parseRichDocument(normalizeDraft(sectionDocumentFromEditor(doc.toJSON())));return true;}catch{return false;}};
function permutedDocument(doc:State['doc'],order:readonly number[]):State['doc']{const table=doc.child(0),next=table.type.create(table.attrs,order.map(i=>table.child(i)),table.marks);return doc.type.create(doc.attrs,[next,...Array.from({length:doc.childCount-1},(_,i)=>doc.child(i+1))],doc.marks);}
function replacementTransaction(before:State['doc'],after:State['doc']):State['tr']{return StateClass.create({schema,doc:before,selection:Selection.create(before,4),plugins:[]}).tr.replaceWith(0,before.content.size,after.content);}
it('RTS207 checked permutations preserve full validation and reuse only a validated native base',()=>{
 const before=fixture(),after=permutedDocument(before,[0,2,1]),tr=replacementTransaction(before,after),errors:string[]=[],filter=createRichSectionDocumentFilter(message=>errors.push(message));
 expect(registerTableRowPermutation(before,tr.doc,0)).toBe(true);const first=vi.spyOn(before,'toJSON');expect(filter(tr)).toBe(originalSectionAccepts(tr.doc));expect(first).toHaveBeenCalledTimes(1);first.mockRestore();
 const back=replacementTransaction(tr.doc,before);expect(registerTableRowPermutation(tr.doc,back.doc,0)).toBe(true);const base=vi.spyOn(tr.doc,'toJSON'),target=vi.spyOn(back.doc,'toJSON');expect(filter(back)).toBe(true);expect(base).not.toHaveBeenCalled();expect(target).not.toHaveBeenCalled();expect(errors).toEqual([]);base.mockRestore();target.mockRestore();
});
it('RTS207 row-permutation proof is consumed once and cannot be forged by transaction metadata',()=>{
 const before=fixture(),tr=replacementTransaction(before,permutedDocument(before,[0,2,1]));expect(registerTableRowPermutation(before,tr.doc,0)).toBe(true);expect(consumeTableRowPermutation(tr.doc)).toBe(before);expect(consumeTableRowPermutation(tr.doc)).toBeUndefined();
 tr.setMeta('validated',true).setMeta('richTableRowPermutation',true);const serialize=vi.spyOn(tr.doc,'toJSON');expect(createRichSectionDocumentFilter(()=>{})(tr)).toBe(true);expect(serialize).toHaveBeenCalledTimes(1);serialize.mockRestore();
});
it('RTS207 proof rejects changed first row, payloads, counts, markup and unrelated root nodes',()=>{
 const before=fixture(),table=before.child(0),rows=Array.from({length:table.childCount},(_,i)=>table.child(i)),tail=before.child(1);
 const root=(next:State['doc'],end=tail)=>before.type.create(before.attrs,[next,end]);
 const changedRow=rows[1]!.type.create(rows[1]!.attrs,[rows[1]!.child(0).type.create(rows[1]!.child(0).attrs,schema.nodes.paragraph!.create(null,schema.text('changed'))),rows[1]!.child(1)]);
 const cases=[permutedDocument(before,[1,0,2]),root(table.type.create(table.attrs,[rows[0]!,changedRow,rows[2]!])),root(table.type.create(table.attrs,[rows[0]!,rows[1]!,rows[1]!])),root(table.type.create(table.attrs,rows.slice(0,2))),root(table.type.create({...table.attrs,style:'changed'},rows)),root(table,schema.nodes.paragraph!.create(null,schema.text('other')))];
 // Unknown attributes may be removed by a native schema: retain only an actual markup change.
 for(const after of cases.filter((node,index)=>index!==4||!node.child(0).sameMarkup(table))){expect(registerTableRowPermutation(before,after,0)).toBe(false);expect(consumeTableRowPermutation(after)).toBeUndefined();const tr=replacementTransaction(before,after);expect(createRichSectionDocumentFilter(()=>{})(tr)).toBe(originalSectionAccepts(tr.doc));}
 expect(registerTableRowPermutation(before,before,-1)).toBe(false);expect(registerTableRowPermutation(before,before,0.5)).toBe(false);expect(registerTableRowPermutation(before,before,2)).toBe(false);
});
it('RTS207 ordinary edits retain full validation after a proven sort',()=>{
 const before=fixture(),sorted=replacementTransaction(before,permutedDocument(before,[0,2,1])),filter=createRichSectionDocumentFilter(()=>{});registerTableRowPermutation(before,sorted.doc,0);expect(filter(sorted)).toBe(true);
 const state=StateClass.create({schema,doc:sorted.doc,selection:Selection.create(sorted.doc,4),plugins:[]}),typed=state.tr.insertText('ordinary'),serialize=vi.spyOn(typed.doc,'toJSON');expect(filter(typed)).toBe(originalSectionAccepts(typed.doc));expect(serialize).toHaveBeenCalledTimes(2);serialize.mockRestore();
});
it('RTS207 invalid unseen bases and actual targets retain the original rejection and message',()=>{
 const before=fixture(),row=before.child(0).child(0),wide=row.type.create(row.attrs,Array.from({length:101},()=>row.child(0))),table=before.child(0).type.create(before.child(0).attrs,[wide,wide,wide]),invalid=before.type.create(before.attrs,[table,before.child(1)]),tr=replacementTransaction(before,invalid),errors:string[]=[];
 expect(originalSectionAccepts(tr.doc)).toBe(false);expect(createRichSectionDocumentFilter(message=>errors.push(message))(tr)).toBe(false);expect(errors).toEqual(['Формат не поддерживается внутри секции. Исходный текст сохранён.']);
 const invalidSort=replacementTransaction(invalid,invalid);expect(registerTableRowPermutation(invalid,invalidSort.doc,0)).toBe(true);const rejected:string[]=[];expect(createRichSectionDocumentFilter(message=>rejected.push(message))(invalidSort)).toBe(false);expect(rejected).toEqual(errors);
});
it('RTS207 repeated complete rows are a multiset and cannot be duplicated by a proof',()=>{
 const original=fixture(),table=original.child(0),a=table.child(1),b=table.child(2),before=original.type.create(original.attrs,[table.type.create(table.attrs,[table.child(0),a,a,b]),original.child(1)]),after=permutedDocument(before,[0,3,1,2]);expect(registerTableRowPermutation(before,after,0)).toBe(true);expect(consumeTableRowPermutation(after)).toBe(before);expect(registerTableRowPermutation(before,permutedDocument(before,[0,3,3,1]),0)).toBe(false);
});
it('RTS207 generated fixed-first-row native permutations are equivalent to the original validator',()=>{
 fc.assert(fc.property(fc.shuffledSubarray([1,2,3,4,5],{minLength:5,maxLength:5}),(order)=>{const canonical=createRichTable({rows:6,columns:3,headers:'both'}),before=schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[canonical,{type:'paragraph',content:[]}]})),tr=replacementTransaction(before,permutedDocument(before,[0,...order]));expect(registerTableRowPermutation(before,tr.doc,0)).toBe(true);expect(createRichSectionDocumentFilter(()=>{})(tr)).toBe(originalSectionAccepts(tr.doc));}),{seed:20261124,numRuns:100});
});
it('RTS207 actual native document and table markup changes cannot establish a permutation proof',async()=>{
 const model=await load('@tiptap/pm/model'),SchemaClass=model.Schema as{new(input:{nodes:State['schema']['spec']['nodes'];marks:State['schema']['spec']['marks']}):State['schema']};
 const nodes=schema.spec.nodes.update('doc',{...schema.spec.nodes.get('doc')!,attrs:{marker:{default:null}}}).update('table',{...schema.spec.nodes.get('table')!,attrs:{...schema.spec.nodes.get('table')!.attrs,marker:{default:null}}}),marked=new SchemaClass({nodes,marks:schema.spec.marks}),before=marked.nodeFromJSON(fixture().toJSON()),table=before.child(0);
 const changedDoc=before.type.create({marker:'changed'},before.content),changedTable=table.type.create({...table.attrs,marker:'changed'},table.content),changedRoot=before.type.create(before.attrs,[changedTable,before.child(1)]);
 expect(changedDoc.sameMarkup(before)).toBe(false);expect(changedTable.sameMarkup(table)).toBe(false);expect(registerTableRowPermutation(before,changedDoc,0)).toBe(false);expect(registerTableRowPermutation(before,changedRoot,0)).toBe(false);
});
