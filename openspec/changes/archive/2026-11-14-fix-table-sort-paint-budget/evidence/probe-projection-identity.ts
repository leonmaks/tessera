import {writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRichTable,stableJson} from '@tessera-ts/domain';
import {richBlockExtensions,richEditorDraftDocument,richEditorMountDocument} from '../../../../packages/editor-ui/src/rich-block-editor.js';
import {canonicalDocumentToEditor} from '../../../../packages/editor-ui/src/rich-document-adapter.js';
import {sortRichTableCommand} from '../../../../packages/editor-ui/src/rich-table-view-extension.js';
const req=createRequire(resolve('packages/editor-ui/package.json'));
const core=await import(pathToFileURL(req.resolve('@tiptap/core').replace(/\.cjs$/,'.js')).href);
const pm=await import(pathToFileURL(req.resolve('@tiptap/pm/state').replace(/\.cjs$/,'.js')).href);
const schema=core.getSchema(richBlockExtensions()),base=createRichTable({rows:100,columns:50,headers:'both'});
const table={...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>{const paragraph={type:'paragraph',content:[{type:'text',text:`${String(100-r).padStart(3,'0')} b c d e f g h i j`}]};return{...cell,content:(r*50+c)%10===0?[{type:'bulletList',content:[{type:'listItem',content:[paragraph]}]}]:[paragraph]};})}))};
const doc=schema.nodeFromJSON(richEditorMountDocument(canonicalDocumentToEditor({type:'doc',schema:1,content:[table]})));
let state=pm.EditorState.create({schema,doc,selection:pm.TextSelection.near(doc.resolve(3))});
const retained=[],orders=new Map<string,number>(),rowObjects=new Set(),tableObjects=new Set(),attributeObjects=new Set();
for(let index=0;index<120;index++){
 let dispatched=false;const errors=[];
 const changed=sortRichTableCommand(0,'text',index%2?'desc':'asc',message=>errors.push(message),0)(state,tr=>{state=state.apply(tr);dispatched=true;});
 if(!changed||!dispatched||errors.length)throw Error('Native command failure '+JSON.stringify({index,changed,dispatched,errors}));
 const draft=richEditorDraftDocument(state.doc),canonical=draft.content[0];if(canonical?.type!=='table')throw Error('Missing canonical table');
 retained.push(draft);tableObjects.add(canonical);attributeObjects.add(canonical.attrs);canonical.content.forEach(row=>rowObjects.add(row));
 const json=stableJson(canonical);orders.set(json,(orders.get(json)??0)+1);
}
const result={kind:'Read-only native-command allocation localization; no DOM, no benchmark acceptance',at:new Date().toISOString(),commands:retained.length,canonicalTableIdentities:tableObjects.size,canonicalRowIdentities:rowObjects.size,canonicalAttributeIdentities:attributeObjects.size,uniqueSerializedOrders:orders.size,bytesPerUniqueOrder:[...orders].map(([json,count])=>({bytes:Buffer.byteLength(json),count})),limits:['This shows identity/allocation opportunity; it does not measure browser speed or prove the sole cause of410ms.','All production sources remain unchanged. The CSS counterfactual was rejected.']};
writeFileSync('openspec/changes/fix-table-sort-paint-budget/evidence/projection-identity-before.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result,null,2));
