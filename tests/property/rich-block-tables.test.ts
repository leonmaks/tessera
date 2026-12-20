import {expect,it} from 'vitest';
import fc from 'fast-check';
import {createRichTable,parseRichDocument,canonicalDocumentToEditor,editorDocumentToCanonical,hasRichTableContent,richDocumentToString,richTableHTML,serializeRichTable} from '@tessera-ts/domain';
import {parseRichTableTSV,serializeRichTableTSV} from '../../packages/editor-ui/src/rich-table-clipboard.js';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {richBlockExtensions,type RichEditorInstance} from '../../packages/editor-ui/src/rich-block-editor.js';
import {changeRichTable,setRichTableColumnWidth,type RichTableAction} from '../../packages/editor-ui/src/rich-table-extension.js';

it('RBT03 RBT05 RBT23 generated table round-trips preserve headers, cells and immutable inputs',()=>{
 fc.assert(fc.property(fc.integer({min:1,max:8}),fc.integer({min:1,max:8}),fc.constantFrom('none','top','left','both'),fc.array(fc.string({maxLength:24}),{minLength:64,maxLength:64}),(rows,columns,headers,values)=>{
  const base=createRichTable({rows,columns,headers});
  const table={...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:[{type:'paragraph',content:values[r*columns+c]?[{type:'text',text:values[r*columns+c]}]:[]}]}))}))};
  const document=parseRichDocument({type:'doc',schema:1,content:[table]}),before=richDocumentToString(document);
  const native=canonicalDocumentToEditor(document),reopened=parseRichDocument(editorDocumentToCanonical(native));
  expect(reopened).toEqual(document);expect(hasRichTableContent(reopened)).toBe(true);
  expect(richDocumentToString(document)).toBe(before);
 }),{seed:20261112,numRuns:100});
});

it('RBT04 future cell descendants survive codec round-trips without interpreting opaque payloads',()=>{
 fc.assert(fc.property(fc.jsonValue(),payload=>{
  const document=parseRichDocument({type:'doc',schema:1,content:[{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[{type:'futureCellExtension',payload}]}]}]}]});
  expect(parseRichDocument(editorDocumentToCanonical(canonicalDocumentToEditor(document)))).toEqual(document);
 }),{seed:20261113,numRuns:60});
});

it('RBT13 generated TSV round-trips retain quoted characters and every empty cell/row',()=>{
 fc.assert(fc.property(fc.integer({min:1,max:8}),fc.integer({min:1,max:8}),fc.array(fc.array(fc.constantFrom('','a','\t','\n','\r','"'),{maxLength:10}),{minLength:64,maxLength:64}),(rows,columns,values)=>{
  const grid=Array.from({length:rows},(_,r)=>Array.from({length:columns},(_,c)=>values[r*columns+c]!.join('')));
  expect(parseRichTableTSV(serializeRichTableTSV(grid))).toEqual(grid);
 }),{seed:20261114,numRuns:100});
});

it('RBT03 generated nested lists and headings stay content and retain complete canonical bytes',()=>{
 fc.assert(fc.property(fc.integer({min:1,max:8}),fc.string({minLength:1,maxLength:30}),fc.boolean(),(depth,text,numbered)=>{
  let child:unknown={type:'heading',attrs:{style:{fontSize:20}},content:[{type:'text',text,marks:[{type:'bold'}]}]};
  for(let level=0;level<depth;level++)child={type:numbered&&level%2===0?'orderedList':'bulletList',content:[{type:'listItem',content:[{type:'paragraph',content:[{type:'text',text:`Item ${level}`}]},child]}]};
  const doc=parseRichDocument({type:'doc',schema:1,content:[{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[child]}]}]}]}),before=richDocumentToString(doc);
  expect(richDocumentToString(parseRichDocument(editorDocumentToCanonical(canonicalDocumentToEditor(doc))))).toBe(before);
  expect(doc.content).toHaveLength(1);expect(hasRichTableContent(doc)).toBe(true);
 }),{seed:20261115,numRuns:80});
});

it('RBT06 RBT07 RBT17 generated command sequences retain rectangularity, input immutability and independent undo',async()=>{
 type State=RichEditorInstance['state'];type Command=ReturnType<typeof changeRichTable>;
 const require=createRequire(resolve('packages/editor-ui/package.json'));
 const load=async(name:string):Promise<Record<string,unknown>>=>{const api:unknown=await import(pathToFileURL(require.resolve(name).replace(/\.cjs$/,'.js')).href);if(!api||typeof api!=='object')throw Error('Missing test dependency');return api as Record<string,unknown>;};
 const core=await load('@tiptap/core'),stateApi=await load('@tiptap/pm/state'),historyApi=await load('@tiptap/pm/history');
 const schema=(core.getSchema as (extensions:ReturnType<typeof richBlockExtensions>)=>State['schema'])(richBlockExtensions());
 const StateClass=stateApi.EditorState as {create(input:{schema:State['schema'];doc:State['doc'];selection:State['selection'];plugins:unknown[]}):State};
 const SelectionClass=stateApi.TextSelection as {create(doc:State['doc'],position:number):State['selection']};
 const create=(input:Parameters<typeof StateClass.create>[0])=>StateClass.create(input);
 const select=(doc:State['doc'],position:number)=>SelectionClass.create(doc,position);
 const undo=historyApi.undo as Command,redo=historyApi.redo as Command,history=historyApi.history as ()=>unknown;
 const actions:RichTableAction[]=['addRowAfter','addRowBefore','deleteRow','addColumnBefore','addColumnAfter','deleteColumn','moveRowUp','moveRowDown','moveColumnLeft','moveColumnRight'];
 fc.assert(fc.property(fc.array(fc.integer({min:0,max:actions.length}),{minLength:1,maxLength:24}),steps=>{
  const initial=parseRichDocument({type:'doc',schema:1,content:[createRichTable({rows:3,columns:3,headers:'both'})]}),input=JSON.stringify(initial),doc=schema.nodeFromJSON(canonicalDocumentToEditor(initial));
  let state=create({schema,doc,selection:select(doc,doc.child(0).child(0).nodeSize+doc.child(0).child(1).child(0).nodeSize+4),plugins:[history()]});
  for(const action of steps){const before=state.doc;const command=action===actions.length?setRichTableColumnWidth(90+action):changeRichTable(actions[action]!);const moved=command(state,tr=>{state=state.apply(tr);});
   if(!moved||state.doc.eq(before))continue;const after=state.doc;after.check();const canonical=parseRichDocument(editorDocumentToCanonical(after.toJSON())),table=canonical.content.find(node=>node.type==='table');
   if(table?.type==='table'){const dimensions=table.content.map(row=>row.content.length);expect(new Set(dimensions).size).toBe(1);expect(dimensions[0]).toBeGreaterThan(0);expect(table.content[0]?.type).toBe('tableHeaderRow');}
   if(actions[action]?.startsWith('move'))expect(after.textContent.split('').sort()).toEqual(before.textContent.split('').sort());
   expect(undo(state,tr=>{state=state.apply(tr);})).toBe(true);expect(state.doc.eq(before)).toBe(true);expect(redo(state,tr=>{state=state.apply(tr);})).toBe(true);expect(state.doc.eq(after)).toBe(true);
  }expect(JSON.stringify(initial)).toBe(input);
 }),{seed:20261116,numRuns:40});
});

it('RBT25 RBT26 RBT30 RBT31 generated HTML/GFM fragments reimport through real browser semantic parsers',async()=>{
 const{openProjectJournalBdd,closeProjectJournalBdd}=await import('../support/project-journal-ui.js');const env=await openProjectJournalBdd();
 try{
  await env.driver.go('/');
  const importer='/@fs/'+resolve('packages/editor-ui/src/rich-document-adapter.ts').replaceAll('\\','/');
  const cases=fc.sample(fc.tuple(fc.integer({min:1,max:5}),fc.integer({min:1,max:5}),fc.constantFrom('none','top','left','both'),fc.string({minLength:1,maxLength:24}),fc.integer({min:50,max:450})),{seed:20261117,numRuns:30});
  for(const[rows,columns,headers,text,width]of cases){
   const base=createRichTable({rows,columns,headers}),doc=parseRichDocument({type:'doc',schema:1,content:[{...base,content:base.content.map(row=>({...row,content:row.content.map(cell=>({...cell,attrs:{...cell.attrs,width},content:[{type:'paragraph',attrs:{style:{fontFamily:'Georgia',fontSizeOverride:22}},content:[{type:'text',text,marks:[{type:'bold'}]}]},{type:'orderedList',attrs:{start:3},content:[{type:'listItem',content:[{type:'paragraph',content:[{type:'text',text:'Item'}]}]}]}]}))}))}]}),table=doc.content[0];if(table?.type!=='table')throw Error('Invalid generated table');
   const html=richTableHTML(table),imported:unknown=await env.page.evaluate(async({url,html})=>{const dynamicImport=new Function('url','return import(url)') as(url:string)=>Promise<unknown>;const api:unknown=await dynamicImport(url);if(!api||typeof api!=='object'||!('importRichTableHTML'in api)||typeof api.importRichTableHTML!=='function')throw Error('Missing semantic importer');return api.importRichTableHTML(document,html) as unknown;},{url:importer,html});expect(imported).toEqual(table);
  }
  const resizedBase=createRichTable({rows:2,columns:2,headers:'top'}),resized={...resizedBase,content:resizedBase.content.map(row=>({...row,content:row.content.map((cell,index)=>index?cell:{...cell,attrs:{width:180}})}))};
  for(const table of [createRichTable({rows:1,columns:1,headers:'none'}),createRichTable({rows:1,columns:1,headers:'left'}),createRichTable({rows:1,columns:1,headers:'both'}),resized]){
   expect(serializeRichTable(table).format).toBe('html');const html=richTableHTML(table),reimported:unknown=await env.page.evaluate(async({url,html})=>{const load=new Function('url','return import(url)')as(url:string)=>Promise<Record<string,unknown>>,api=await load(url);return(api.importRichTableHTML as(owner:Document,html:string)=>unknown)(document,html);},{url:importer,html});expect(reimported).toEqual(table);
  }
  const article='/@fs/'+resolve('packages/editor-ui/src/article-paste.ts').replaceAll('\\','/'),editor='/@fs/'+resolve('packages/editor-ui/src/rich-block-editor.tsx').replaceAll('\\','/'),require=createRequire(resolve('packages/editor-ui/package.json')),core='/@fs/'+require.resolve('@tiptap/core').replace(/\.cjs$/,'.js').replaceAll('\\','/');
  for(const text of ['A|B\\C','*literal* _value_ ~tilde~','<b>tag</b> [name]','']){
   const base=createRichTable({rows:2,columns:2,headers:'top'}),table={...base,content:base.content.map(row=>({...row,content:row.content.map(cell=>({...cell,content:[{type:'paragraph' as const,content:text?[{type:'text' as const,text}]:[]}]}))}))};const result=serializeRichTable(table);expect(result.format).toBe('gfm');
   const imported=await env.page.evaluate(async({article,editor,core,text})=>{type Node=RichEditorInstance['state']['doc'];const dynamicImport=new Function('url','return import(url)')as(url:string)=>Promise<Record<string,unknown>>;const a=await dynamicImport(article),e=await dynamicImport(editor),c=await dynamicImport(core);const schema=(c.getSchema as(extensions:ReturnType<typeof richBlockExtensions>)=>Node['type']['schema'])((e.richBlockExtensions as()=>ReturnType<typeof richBlockExtensions>)());const slice=(a.articleClipboardSlice as(schema:Node['type']['schema'],html:string,text:string)=>{content:Node['content']})(schema,'',text);let table:Node|undefined;slice.content.forEach(node=>{if(node.type.name==='table')table=node;});return table?Array.from({length:table.childCount},(_,r)=>Array.from({length:table!.child(r).childCount},(_,column)=>({text:table!.child(r).child(column).textContent,type:table!.child(r).child(column).type.name}))):[];},{article,editor,core,text:result.text});expect(imported).toEqual([[{text,type:'tableHeader'},{text,type:'tableHeader'}],[{text,type:'tableCell'},{text,type:'tableCell'}]]);
  }
 }finally{await env.close();await closeProjectJournalBdd();}
},90000);
it('RBT25 GFM eligibility preserves whitespace entities autolinks and adjacent marked meaning through the actual article parser',async()=>{
 const{openProjectJournalBdd,closeProjectJournalBdd}=await import('../support/project-journal-ui.js'),env=await openProjectJournalBdd();
 try{await env.driver.go('/');const article='/@fs/'+resolve('packages/editor-ui/src/article-paste.ts').replaceAll('\\','/'),editor='/@fs/'+resolve('packages/editor-ui/src/rich-block-editor.tsx').replaceAll('\\','/'),require=createRequire(resolve('packages/editor-ui/package.json')),core='/@fs/'+require.resolve('@tiptap/core').replace(/\.cjs$/,'.js').replaceAll('\\','/');
  const text=(text:string,marks:readonly {type:'bold'|'italic'|'strike'}[]=[])=>({type:'text' as const,text,...(marks.length?{marks:[...marks]}:{})});
  const generated=fc.sample(fc.tuple(fc.array(fc.constantFrom('A','é','🧩','&',';',' ','\t','\\','|','*','_','~','[',']','<','>','@',':','.'),{minLength:0,maxLength:24}),fc.constantFrom(null,'bold','italic','strike')),{seed:20261118,numRuns:30}).map(([chars,mark])=>chars.length?[text(chars.join(''),mark?[{type:mark as'bold'|'italic'|'strike'}]:[])]:[]);
  const cases=[...[' A','A ',' ','\t','A  B','A\tB','\u00a0A\u00a0','&amp; &#65;','https://example.com','www.example.com','user@example.com','A|B\\C',''].map(value=>value?[text(value)]:[]),...[ 'bold','italic','strike'].flatMap(type=>[[text(' A ',[{type:type as'bold'|'italic'|'strike'}])],[text('Alpha',[{type:type as'bold'|'italic'|'strike'}])]]),[text('A',[{type:'bold'}]),text('B',[{type:'italic'}])],[text('A'),text('B',[{type:'bold'}]),text('C')],[text('AB',[{type:'bold'},{type:'italic'}])]];
  for(const runs of [...cases,...generated]){const base=createRichTable({rows:2,columns:1,headers:'top'}),table={...base,content:base.content.map((row,index)=>index?{...row,content:row.content.map(cell=>({...cell,content:[{type:'paragraph' as const,content:runs}]}))}:row)},result=serializeRichTable(table);expect(result.losses).toEqual([]);
   const actual=await env.page.evaluate(async({article,editor,core,result})=>{type Node=RichEditorInstance['state']['doc'];const load=new Function('url','return import(url)')as(url:string)=>Promise<Record<string,unknown>>,a=await load(article),e=await load(editor),c=await load(core),schema=(c.getSchema as(extensions:ReturnType<typeof richBlockExtensions>)=>Node['type']['schema'])((e.richBlockExtensions as()=>ReturnType<typeof richBlockExtensions>)()),slice=(a.articleClipboardSlice as(schema:Node['type']['schema'],html:string,text:string)=>{content:Node['content']})(schema,result.format==='html'?result.text:'',result.format==='gfm'?result.text:'');let table:Node|undefined;slice.content.forEach(node=>{if(node.type.name==='table')table=node;});if(!table)throw Error('Missing reimported table');const meaning:{text:string;marks:string[]}[]=[];table.child(1).child(0).descendants(node=>{if(node.isText)for(const char of Array.from(node.text??''))meaning.push({text:char,marks:node.marks.map(mark=>mark.type.name).sort()});});return meaning;},{article,editor,core,result});
   const expected=runs.flatMap(run=>Array.from(run.text).map(char=>({text:char,marks:(run.marks??[]).map(mark=>mark.type).sort()})));expect(actual).toEqual(expected);
  }
 }finally{await env.close();await closeProjectJournalBdd();}
},90000);
