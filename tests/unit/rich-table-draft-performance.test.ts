import {it,expect} from 'vitest';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRichTable,parseRichDocument,stableJson,documentToPlainText} from '@tessera-ts/domain';
import {richBlockExtensions,richEditorDraftDocument,richEditorMountDocument,type RichEditorInstance} from '../../packages/editor-ui/src/rich-block-editor.js';
import {canonicalDocumentToEditor,editorDocumentToCanonical} from '../../packages/editor-ui/src/rich-document-adapter.js';
import {sectionDocumentFromEditor,sectionDocumentForEditor} from '../../packages/editor-ui/src/rich-section-extension.js';
import {isCanonicalRichTableDocument} from '../../packages/editor-ui/src/rich-table-selection.js';
const req=createRequire(resolve('packages/editor-ui/package.json'));
const loaded:unknown=await import(pathToFileURL(req.resolve('@tiptap/core').replace(/\.cjs$/,'.js')).href);
if(!loaded||typeof loaded!=='object'||!('getSchema'in loaded)||typeof loaded.getSchema!=='function')throw Error('Missing native schema API');
const schema=(loaded.getSchema as(extensions:ReturnType<typeof richBlockExtensions>)=>RichEditorInstance['state']['schema'])(richBlockExtensions());
const p=(text:string)=>({type:'paragraph',content:[{type:'text',text}]});
const fixture=()=>schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[p('Intro'),createRichTable({rows:3,columns:3,headers:'both'}),p('Tail')]}));
const full=(doc:RichEditorInstance['state']['doc'])=>parseRichDocument(editorDocumentToCanonical(sectionDocumentFromEditor(doc.toJSON())));

it.each([['tableCell',1],['tableHeader',0]] as const)('ordinary %s text updates publish a validated immutable draft, invalidate the edited row and retain untouched rows',(kind,editedRow)=>{
 const before=fixture(),draft=richEditorDraftDocument(before);expect(isCanonicalRichTableDocument(draft)).toBe(true);expect(stableJson(draft)).toBe(stableJson(full(before)));
 let cellPosition=-1;before.descendants((node,pos)=>{if(node.type.name===kind&&cellPosition<0)cellPosition=pos;});
 const {EditorState}=req('@tiptap/pm/state') as {EditorState:{create(config:{schema:RichEditorInstance['state']['schema'];doc:RichEditorInstance['state']['doc']}):RichEditorInstance['state']}};
 const after=EditorState.create({schema,doc:before}).tr.insertText('Typed',cellPosition+2).doc,next=richEditorDraftDocument(after);
 expect(stableJson(next)).toBe(stableJson(full(after)));expect(next).not.toBe(draft);expect(richEditorDraftDocument(after)).toBe(next);
 const oldTable=draft.content[1],table=next.content[1];if(oldTable?.type!=='table'||table?.type!=='table')throw Error('Missing table');
 for(let row=0;row<3;row++){if(row===editedRow)expect(table.content[row]).not.toBe(oldTable.content[row]);else expect(table.content[row]).toBe(oldTable.content[row]);}
 expect(Object.isFrozen(next)).toBe(true);expect(Object.isFrozen(table.content[1]!.content[1]!.content)).toBe(true);expect(stableJson(draft)).toBe(stableJson(full(before)));
});

it('native draft projection retains nested lists, opaque cells and section content and never brands external JSON',()=>{
 const table=createRichTable({rows:2,columns:2,headers:'none'}),json={type:'doc',schema:1,content:[{...table,content:table.content.map((r,i)=>({...r,content:r.content.map((c,j)=>({...c,content:i===0&&j===0?[{type:'bulletList',content:[{type:'listItem',content:[p('List')]}]}]:i===1&&j===1?[{type:'future-cell-node',payload:{value:17}}]:[p('Cell')]}))}))},{type:'details',content:[{type:'detailsSummary',content:[{type:'text',text:'Title'}]},{type:'detailsContent',content:[p('Body')]}]}]};
 const doc=schema.nodeFromJSON(canonicalDocumentToEditor(json)),actual=richEditorDraftDocument(doc);expect(stableJson(actual)).toBe(stableJson(full(doc)));expect(isCanonicalRichTableDocument(JSON.parse(JSON.stringify(actual)))).toBe(false);
});


it('native mount shares only default cell attrs without changing native or canonical table content',()=>{
 const mount=typeof richEditorMountDocument==='function'?richEditorMountDocument:(value:unknown)=>value;
 const base=createRichTable({rows:3,columns:3,headers:'both'}),table={...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:r===1&&c===2?[{type:'bulletList',content:[{type:'listItem',content:[p('List')]}]}]:r===2&&c===0?[{type:'future-cell-node',payload:{value:17}}]:cell.content}))}))};
 const ordinary=createRichTable({rows:3,columns:3,headers:'none'}),widths={...ordinary,content:ordinary.content.map(row=>({...row,content:row.content.map((cell,c)=>({...cell,...(c===1?{attrs:{width:143}}:{})}))}))},spans={...ordinary,content:ordinary.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,...(r===2&&c===1?{attrs:{colspan:2}}:{})})).slice(0,r===2?2:3)}))};
 const input=sectionDocumentForEditor(canonicalDocumentToEditor({type:'doc',schema:1,content:[p('Intro'),table,widths,spans,p('Tail')]}));
 const freeze=(v:unknown):void=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}};freeze(input);const before=JSON.stringify(input),old=schema.nodeFromJSON(input),normalized=mount(input),next=schema.nodeFromJSON(normalized);
 expect(next.child(1).type.name).toBe('table');expect(next.child(2).type.name).toBe('table');expect(next.child(3).type.name).toBe('table');
 expect(next.toJSON()).toEqual(old.toJSON());expect(full(next)).toEqual(full(old));expect(JSON.stringify(input)).toBe(before);
 for(const attrs of [{colspan:1,rowspan:1,colwidth:null,future:true},{colspan:1,rowspan:1,colwidth:null,width:0},{colspan:1,rowspan:null,colwidth:null},{colspan:1,rowspan:1,colwidth:[143]}]){const cell={type:'tableCell',attrs,content:[p('Retain')]};freeze(cell);expect(mount(cell)).toEqual(cell);}
 const native=schema.nodeFromJSON(mount(sectionDocumentForEditor(canonicalDocumentToEditor({type:'doc',schema:1,content:[createRichTable({rows:3,columns:3,headers:'none'})]}))));
 expect(native.firstChild!.child(0).child(0).attrs).toBe(native.firstChild!.child(2).child(2).attrs);
 expect(next.child(2).child(1).child(1).attrs.width).toBe(143);expect(next.child(3).child(2).child(1).attrs.colspan).toBe(2);expect(next.child(1).child(0).child(0).attrs.scope).toBe('col');
});


it('native empty section paragraphs publish complete canonical defaults without classifying nonempty content as empty',()=>{
 const empty={type:'details',content:[{type:'detailsSummary',content:[]},{type:'detailsContent',content:[{type:'paragraph',content:[]}]}]};
 for(const content of [[p('Intro'),{type:'details',content:[{type:'detailsSummary',content:[{type:'text',text:'Parent'}]},{type:'detailsContent',content:[p('Alpha'),empty,p('Beta')]}]},p('Tail')],[empty]]){
  const native=schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content})),expected=full(native),draft=richEditorDraftDocument(native);
  expect(draft).toEqual(expected);expect(()=>documentToPlainText(draft)).not.toThrow();expect(documentToPlainText(draft)).toBe(documentToPlainText(expected));
  expect(documentToPlainText(draft).trim().length>0).toBe(content.length>1);
 }
});
