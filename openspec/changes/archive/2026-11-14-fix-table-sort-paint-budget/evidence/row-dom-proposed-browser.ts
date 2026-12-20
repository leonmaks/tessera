import {Editor} from '@tiptap/core';
import type {Node as PMNode} from '@tiptap/pm/model';
import {createRichTable,canonicalDocumentToEditor} from '@tessera-ts/domain';
import {richBlockExtensions,richEditorMountDocument} from '../src/rich-block-editor.js';
import {sortRichTableCommand} from '../src/rich-table-view-extension.js';
import {tableCellPosition} from '../src/rich-table-extension.js';

interface Fixture{columns:3;values:string[];sorts:8;propertyRuns:20;seed:number;}
export function run(fixture:Fixture,permutations:number[][],kind:'sort'|'property'){
 if(fixture.columns!==3||fixture.values.length!==16||fixture.sorts!==8||permutations.some(p=>p.length!==16||new Set(p).size!==16||p.some(v=>!Number.isInteger(v)||v<0||v>=16)))throw Error('Invalid native row fixture');
 const p=(text:string)=>({type:'paragraph' as const,content:[{type:'text' as const,text}]}),base=createRichTable({rows:17,columns:3,headers:'both'});
 const table={...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:c===2?[{type:'bulletList',content:[{type:'listItem',content:[p(`payload-${r}`)]}]}]:[p(r===0?`Header${c}`:c===0?fixture.values[r-1]!: `row-${r}`)]}))}))};
 const element=document.querySelector('#editor');if(!(element instanceof HTMLElement))throw Error('Missing native editor');
 const editor=new Editor({element,extensions:richBlockExtensions(),content:richEditorMountDocument(canonicalDocumentToEditor({type:'doc',schema:1,content:[p('Intro'),table,p('Tail')]})) as never});
 try{
  const initial=editor.state.doc.child(1),initialRows:PMNode[]=[],dom=[...editor.view.dom.querySelectorAll<HTMLTableRowElement>('tr')],owned=new Map<PMNode,HTMLTableRowElement>();
  initial.forEach((row,_pos,i)=>{initialRows.push(row);owned.set(row,dom[i]!);});
  const root=dom[0]?.parentElement;if(!root)throw Error('Missing native table body');
  const originalNodes=new Set<Node>();const collect=(node:Node)=>{originalNodes.add(node);node.childNodes.forEach(collect);};collect(root);
  const inspect=()=>{const current=editor.state.doc.child(1),rows=[...editor.view.dom.querySelectorAll<HTMLTableRowElement>('tr')];let nativeRowsPreserved=true,domRowsPreserved=true,contentMatchesRows=true;current.forEach((row,_pos,i)=>{nativeRowsPreserved&&=owned.has(row);domRowsPreserved&&=owned.get(row)===rows[i];contentMatchesRows&&=rows[i]?.textContent===row.textContent;});return{nativeRowsPreserved,domRowsPreserved,contentMatchesRows,cells:editor.view.dom.querySelectorAll('td,th').length,keys:rows.slice(1).map(row=>row.cells[0]!.textContent??'')};};
  const records:ReturnType<typeof inspect>[]=[];let characters=0,newNodes=0;
  const observe=(action:()=>void)=>{const observer=new MutationObserver(()=>{});observer.observe(root,{subtree:true,childList:true,characterData:true});try{action();const mutations=observer.takeRecords();characters+=mutations.filter(m=>m.type==='characterData').length;newNodes+=mutations.flatMap(m=>[...m.addedNodes]).filter(node=>!originalNodes.has(node)).length;records.push(inspect());}finally{observer.disconnect();}};
  if(kind==='sort'){
   for(let i=0;i<fixture.sorts;i++)observe(()=>{const errors:string[]=[];const changed=sortRichTableCommand(0,'text',i%2?'desc':'asc',message=>errors.push(message),1)(editor.state,tr=>editor.view.dispatch(tr));if(!changed||errors.length)throw Error('Native sort failed '+errors.join(';'));});
   observe(()=>{if(!editor.commands.undo())throw Error('Native sort undo failed');});
   return{kind,records,characters,newNodes,editPublished:true,duplicatePublished:true,undoRestored:true};
  }
  for(const permutation of permutations)observe(()=>{const before=editor.state.doc.child(1),next=before.type.create(before.attrs,[initialRows[0]!,...permutation.map(i=>initialRows[i+1]!)],before.marks),position=editor.state.doc.child(0).nodeSize;editor.view.dispatch(editor.state.tr.replaceWith(position,position+before.nodeSize,next).setMeta('addToHistory',false));});
  // A changed multiset must use native reconciliation, even when it duplicates an existing immutable row.
  let current=editor.state.doc.child(1);const rows=Array.from({length:current.childCount},(_,i)=>i===current.childCount-1?current.child(1):current.child(i)),position=editor.state.doc.child(0).nodeSize;
  editor.view.dispatch(editor.state.tr.replaceWith(position,position+current.nodeSize,current.type.create(current.attrs,rows,current.marks)).setMeta('addToHistory',false));
  const duplicatePublished=inspect().contentMatchesRows&&editor.state.doc.child(1).child(1)===editor.state.doc.child(1).lastChild;
  const beforeEdit=editor.state.doc;current=beforeEdit.child(1);const cell=tableCellPosition({node:current,position,row:1,column:0},1,0),oldLast=current.lastChild!.textContent;
  editor.view.dispatch(editor.state.tr.insertText('Edited',cell+2,cell+5));
  const editedRows=[...editor.view.dom.querySelectorAll<HTMLTableRowElement>('tr')],editPublished=editedRows[1]?.cells[0]?.textContent==='Edited'&&editedRows.at(-1)?.textContent===oldLast&&inspect().contentMatchesRows;
  const undoRestored=editor.commands.undo()&&editor.state.doc.eq(beforeEdit)&&inspect().contentMatchesRows;
  return{kind,records,characters,newNodes,editPublished,duplicatePublished,undoRestored};
 }finally{editor.destroy();}
}
