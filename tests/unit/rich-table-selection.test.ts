import {groupedControl} from '../support/editor-menu.js';
import {it,expect} from 'vitest';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import type {RichEditorInstance} from '../../packages/editor-ui/src/rich-block-editor.js';
import {richBlockExtensions} from '../../packages/editor-ui/src/rich-block-editor.js';
import {canonicalDocumentToEditor} from '../../packages/editor-ui/src/rich-document-adapter.js';
import {tableCaretToPosition} from '../../packages/editor-ui/src/rich-table-selection.js';
const req=createRequire(resolve('packages/editor-ui/package.json'));
const loaded:unknown=await import(pathToFileURL(req.resolve('@tiptap/core').replace(/\.cjs$/,'.js')).href);
if(!loaded||typeof loaded!=='object'||!('getSchema'in loaded)||typeof loaded.getSchema!=='function')throw Error('Missing native schema API');
const schema=(loaded.getSchema as (extensions:ReturnType<typeof richBlockExtensions>)=>RichEditorInstance['state']['schema'])(richBlockExtensions());
const p=(text='')=>({type:'paragraph',content:text?[{type:'text',text}]:[]});
const doc=schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[p('Intro'),{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[p('First')]},{type:'tableCell',content:[p()]}]},{type:'tableRow',content:[{type:'tableCell',content:[p('Last')]},{type:'tableCell',content:[{type:'orderedList',content:[{type:'listItem',content:[p('Nested')]}]}]}]}]},p('Tail')]}));
it('RBT18 addresses an empty cell and nested list text through canonical paths rather than DOM indices',()=>{
 const empty=tableCaretToPosition(doc,{table:1,row:0,column:1,path:[0],offset:0});
 expect(empty).toBeDefined();expect(doc.resolve(empty!).parent.type.name).toBe('paragraph');expect(doc.resolve(empty!).parent.textContent).toBe('');
 const nested=tableCaretToPosition(doc,{table:1,row:1,column:1,path:[0,0,0],offset:3});
 expect(nested).toBeDefined();expect(doc.resolve(nested!).parent.textContent).toBe('Nested');expect(doc.resolve(nested!).parentOffset).toBe(3);
});
it('RBT18 invalid or obsolete structural addresses never resolve to a different target',()=>{
 for(const table of [-1,0,9,1.5])expect(tableCaretToPosition(doc,{table,row:0,column:0,path:[0],offset:0})).toBeUndefined();
 expect(tableCaretToPosition(doc,{table:1,row:9,column:0,path:[0],offset:0})).toBeUndefined();
 expect(tableCaretToPosition(doc,{table:1,row:0,column:1,path:[9],offset:0})).toBeUndefined();
});
it('RBT16 a selected cell has a visible presentation distinct from its unselected state',async()=>{
 const{openProjectJournalBdd,closeProjectJournalBdd}=await import('../support/project-journal-ui.js'),env=await openProjectJournalBdd();
 try{const{driver:d,page}=env;await d.go('/');const root=(await d.legacy({kind:'page.create',title:'Visible range'})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[{type:'paragraph',content:[{type:'text',text:'A'}]}]},{type:'tableCell',content:[{type:'paragraph',content:[{type:'text',text:'B'}]}]}]}]}]}});await d.go(`/pages/${root}`);await page.locator(`[data-block="${id}"] td p`).first().click();const editor=page.locator(`[data-block="${id}"][contenteditable=true]`),cell=editor.locator('td').first();const before=await cell.evaluate(el=>getComputedStyle(el).backgroundColor);await editor.press('Control+Shift+P');await groupedControl(page,'button',{name:'Выделить ячейку',exact:true}).click();expect(await cell.getAttribute('class')).toContain('selectedCell');expect(await cell.evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe(before);
 }finally{await env.close();await closeProjectJournalBdd();}
},30000);
