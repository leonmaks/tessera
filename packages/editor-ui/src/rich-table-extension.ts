import {Extension,Node as TiptapNode} from '@tiptap/core';
import {TableView} from '@tiptap/extension-table';
import type {EditorView} from '@tiptap/pm/view';
import {Fragment,type Node as PMNode} from '@tiptap/pm/model';
import {TextSelection,Plugin,PluginKey,type Command,type EditorState,type Transaction} from '@tiptap/pm/state';
import {closeHistory} from '@tiptap/pm/history';
import {CellSelection,goToNextCell} from '@tiptap/pm/tables';
import {splitListItem,liftListItem} from '@tiptap/pm/schema-list';
import {richTableViewStructureReason,richTableViewMapMeta} from './rich-table-selection.js';
import {createRichTable,canonicalDocumentToEditor,richTableEditingStatus,RICH_TABLE_LIMITS,type RichTableHeaders} from '@tessera-ts/domain';

export interface RichTableContext{readonly node:PMNode;readonly position:number;readonly row:number;readonly column:number;}
export const tableEditMeta='tesseraTableEdit';
export const tableHistoryKey=new PluginKey<boolean>('tesseraTableHistory');
/** Retain library node-view lifecycle while respecting explicit canonical widths
 * below the library's default minimum for otherwise unsized columns. */
export class RichTableView extends TableView{
 constructor(node:PMNode,minimum:number,view:EditorView,attrs:Record<string,unknown>={}){super(node,minimum,view,attrs);this.applyExplicitWidths();}
 override update(node:PMNode):boolean{if(!super.update(node))return false;this.applyExplicitWidths();return true;}
 private applyExplicitWidths(){let index=0;this.node.firstChild?.forEach(cell=>{for(let part=0;part<Number(cell.attrs.colspan??1);part++){
  const width:unknown=Array.isArray(cell.attrs.colwidth)?cell.attrs.colwidth[part]:undefined,col=this.colgroup.children[index++];if(col instanceof HTMLElement&&typeof width==='number'&&width>0&&width<=100000){const css=width+'px';if(col.style.width!==css)col.style.width=css;col.style.minWidth='';}
 }});}
}
function readableOpaque(value:unknown):string{
 if(!value||typeof value!=='object'||Array.isArray(value))return'';
 const node=value as Record<string,unknown>;
 if(typeof node.text==='string')return node.text;
 return Array.isArray(node.content)?node.content.map(readableOpaque).filter(Boolean).join(' '):'';
}
export const richTableOpaque=TiptapNode.create({name:'richTableOpaque',group:'block',atom:true,selectable:false,
 addAttributes(){return{original:{default:null,renderHTML:()=>({})}};},
 renderHTML({node}){const original:unknown=node.attrs.original,table=!!original&&typeof original==='object'&&!Array.isArray(original)&&'type'in original&&original.type==='table';return['div',{'data-rich-table-opaque':'',contenteditable:'false',title:table?'Сохранённая таблица доступна только для чтения: её формат пока не поддерживает безопасное редактирование.':'Содержимое сохранено; этот тип пока не редактируется'},(table?'Таблица доступна только для чтения. ':'')+(readableOpaque(original)||'Сохраняемое содержимое')];},
});
export const richTableListAttributes=Extension.create({name:'richTableListAttributes',addGlobalAttributes(){return[{types:['bulletList','orderedList','listItem'],attributes:{tesseraListAttrs:{default:null,parseHTML:()=>null,renderHTML:()=>({})}}}];}});

export function richTableAtSelection(state:EditorState):RichTableContext|undefined{
 const{$from}=state.selection;
 for(let depth=$from.depth;depth>0;depth--)if($from.node(depth).type.name==='table')return{node:$from.node(depth),position:$from.before(depth),row:$from.index(depth),column:$from.depth>depth+1?$from.index(depth+1):0};
 return undefined;
}
export function tableInsertionReason(state:EditorState):string{
 const selection=state.selection;
 return selection instanceof TextSelection&&selection.empty&&selection.$from.depth===1&&['paragraph','heading'].includes(selection.$from.parent.type.name)?'':'Установите курсор в абзаце или заголовке верхнего уровня';
}
export function tableCellPosition(context:RichTableContext,row:number,column:number):number{
 let pos=context.position+1;for(let r=0;r<row;r++)pos+=context.node.child(r).nodeSize;pos++;
 for(let c=0;c<column;c++)pos+=context.node.child(row).child(c).nodeSize;return pos;
}
function focusCell(tr:Transaction,position:number,table:PMNode,row:number,column:number){
 const context={position,node:table,row,column};
 tr.setSelection(TextSelection.near(tr.doc.resolve(tableCellPosition(context,row,column)+1)));
}
function commitTable(state:EditorState,dispatch:((tr:Transaction)=>void)|undefined,context:RichTableContext,table:PMNode,row=context.row,column=context.column,maps?:{rows:readonly(number|undefined)[];columns:readonly(number|undefined)[]}):boolean{
 if(table.eq(context.node))return false;
 if(dispatch){const tr=closeHistory(state.tr).replaceWith(context.position,context.position+context.node.nodeSize,table).setMeta(tableEditMeta,true).setMeta(richTableViewMapMeta,{index:state.doc.resolve(context.position).index(0),rows:maps?.rows??Array.from({length:table.childCount},(_,i)=>i),columns:maps?.columns??Array.from({length:table.firstChild!.childCount},(_,i)=>i)});focusCell(tr,context.position,table,Math.max(0,Math.min(row,table.childCount-1)),Math.max(0,Math.min(column,table.firstChild!.childCount-1)));dispatch(tr.scrollIntoView());}
 return true;
}
export function tableHeaderModes(node:PMNode):{top:boolean;left:boolean}{
 const first=node.firstChild;
 const top=typeof node.attrs.tesseraHeaderRows==='boolean'?node.attrs.tesseraHeaderRows:!!first&&first.attrs.tesseraHeaderRow!==false&&Array.from({length:first.childCount},(_,i)=>first.child(i).type.name==='tableHeader').every(Boolean);
 const left=typeof node.attrs.tesseraHeaderColumns==='boolean'?node.attrs.tesseraHeaderColumns:node.childCount>(top?1:0)&&Array.from({length:node.childCount},(_,r)=>r===0&&top||node.child(r).firstChild?.type.name==='tableHeader').every(Boolean);
 return{top,left};
}
function withHeaderModes(state:EditorState,node:PMNode,top:boolean,left:boolean):PMNode{
 const rows:PMNode[]=[];
 for(let r=0;r<node.childCount;r++){
  const row=node.child(r),cells:PMNode[]=[];
  for(let c=0;c<row.childCount;c++){const cell=row.child(c),type=state.schema.nodes[(top&&r===0)||(left&&c===0)?'tableHeader':'tableCell']!;cells.push(type.create({...cell.attrs,scope:top&&r===0?'col':left&&c===0?'row':null},cell.content,cell.marks));}
  rows.push(row.type.create({...row.attrs,tesseraHeaderRow:top&&r===0?null:false},cells,row.marks));
 }
 return node.type.create({...node.attrs,tesseraHeaderRows:top,tesseraHeaderColumns:left,tesseraTableAttrsPresent:true},rows,node.marks);
}
export function tableActionReason(state:EditorState):string{
 const context=richTableAtSelection(state);if(!context)return'Установите курсор в ячейке';
 const status=richTableEditingStatus(context.node.toJSON());
 if(status.hasSpans)return'Структурные операции недоступны для объединённых ячеек';
 if(!status.rectangular||status.hasOpaque)return'Таблица содержит сохраняемое содержимое вне редактируемого подмножества';
 if(!status.withinAuthoringLimits)return'Существующая таблица превышает лимит создания';
 return'';
}
export function insertRichTable(input:{rows:number;columns:number;headers:RichTableHeaders}):Command{return(state,dispatch)=>{
 if(tableInsertionReason(state))return false;
 const canonical=createRichTable(input),document=canonicalDocumentToEditor({type:'doc',schema:1,content:[canonical]}) as {content:unknown[]};
 const table=state.schema.nodeFromJSON(document.content[0]);
 return insertRichTableNode(table)(state,dispatch);
};}
export function insertRichTableNode(table:PMNode):Command{return(state,dispatch)=>{
 if(tableInsertionReason(state)||table.type.name!=='table')return false;
 if(dispatch){const{$from}=state.selection,start=$from.before(),end=$from.after(),source=$from.parent;
  const left=$from.parentOffset>0?source.cut(0,$from.parentOffset):undefined;
  const right=source.cut($from.parentOffset),nodes=left?[left,table]:[table];
  if(right.content.size>0)nodes.push(right);else nodes.push(state.schema.nodes.paragraph!.create());
  const pos=start+(left?.nodeSize??0),tr=closeHistory(state.tr).replaceWith(start,end,Fragment.fromArray(nodes)).setMeta(tableEditMeta,true);
  const modes=tableHeaderModes(table);focusCell(tr,pos,table,modes.top&&table.childCount>1?1:0,modes.left&&table.firstChild!.childCount>1?1:0);dispatch(tr.scrollIntoView());
 }return true;
};}

export type RichTableAction='addRowBefore'|'addRowAfter'|'addColumnBefore'|'addColumnAfter'|'deleteRow'|'deleteColumn'|'deleteTable'|'moveRowUp'|'moveRowDown'|'moveColumnLeft'|'moveColumnRight';
export function tableChangeReason(state:EditorState,action:RichTableAction):string{
 const context=richTableAtSelection(state);if(!context)return'Установите курсор в ячейке';const personal=richTableViewStructureReason(state);if(personal)return personal;if(action==='deleteTable')return'';
 const reason=tableActionReason(state);if(reason)return reason;
 const{node,row,column}=context,modes=tableHeaderModes(node),rows=node.childCount,columns=node.firstChild!.childCount;
 if(action.startsWith('addRow')&&(rows>=RICH_TABLE_LIMITS.rows||(rows+1)*columns>RICH_TABLE_LIMITS.cells))return'Достигнут лимит: максимум 100 строк и 5000 логических ячеек.';
 if(action.startsWith('addColumn')&&(columns>=RICH_TABLE_LIMITS.columns||rows*(columns+1)>RICH_TABLE_LIMITS.cells))return'Достигнут лимит: максимум 50 столбцов и 5000 логических ячеек.';
 if(action==='moveRowUp'||action==='moveRowDown'){const index=row+(action==='moveRowUp'?-1:1);if(modes.top&&(row===0||index===0))return'Строку заголовков нельзя перемещать или заменять строкой данных.';if(index<0||index>=rows)return'Строка уже на границе таблицы.';}
 if(action==='moveColumnLeft'||action==='moveColumnRight'){const index=column+(action==='moveColumnLeft'?-1:1);if(modes.left&&(column===0||index===0))return'Столбец заголовков нельзя перемещать или заменять столбцом данных.';if(index<0||index>=columns)return'Столбец уже на границе таблицы.';}
 return'';
}
export function changeRichTable(action:RichTableAction):Command{return(state,dispatch)=>{
 if(richTableViewStructureReason(state))return false;
 const context=richTableAtSelection(state);if(!context)return false;
 if(action!=='deleteTable'&&tableActionReason(state))return false;
 if(action==='deleteTable'||action==='deleteRow'&&context.node.childCount===1||action==='deleteColumn'&&context.node.firstChild!.childCount===1){
  if(dispatch){const tr=closeHistory(state.tr).replaceWith(context.position,context.position+context.node.nodeSize,state.schema.nodes.paragraph!.create()).setMeta(tableEditMeta,true);tr.setSelection(TextSelection.near(tr.doc.resolve(context.position+1)));dispatch(tr.scrollIntoView());}return true;
 }
 if(tableActionReason(state))return false;
 const{node,row,column}=context,modes=tableHeaderModes(node),rows=Array.from({length:node.childCount},(_,r)=>node.child(r));
 let targetRow=row,targetColumn=column;
 const rowMap:(number|undefined)[]=Array.from({length:node.childCount},(_,i)=>i),columnMap:(number|undefined)[]=Array.from({length:node.firstChild!.childCount},(_,i)=>i);
 const emptyCell=()=>state.schema.nodes.tableCell!.create(null,state.schema.nodes.paragraph!.create());
 const rowCount=rows.length,colCount=rows[0]!.childCount;
 if(action==='addRowBefore'||action==='addRowAfter'){
  if(rowCount>=RICH_TABLE_LIMITS.rows||(rowCount+1)*colCount>RICH_TABLE_LIMITS.cells)return false;
  const index=row+(action==='addRowAfter'?1:0);rowMap.splice(index,0,undefined);rows.splice(index,0,state.schema.nodes.tableRow!.create(null,Array.from({length:colCount},(_,c)=>{const source=node.firstChild!.child(c);return state.schema.nodes.tableCell!.create({width:source.attrs.width,colwidth:source.attrs.colwidth},state.schema.nodes.paragraph!.create());})));targetRow=index;
 }else if(action==='deleteRow'){rows.splice(row,1);rowMap.splice(row,1);targetRow=Math.min(row,rows.length-1);}
 else if(action==='moveRowUp'||action==='moveRowDown'){
  const index=row+(action==='moveRowUp'?-1:1),minimum=modes.top?1:0;
  if(row<minimum||index<minimum||index>=rowCount)return false;
  [rows[row],rows[index]]=[rows[index]!,rows[row]!];[rowMap[row],rowMap[index]]=[rowMap[index],rowMap[row]];targetRow=index;
 }else{
  const index=column+(action==='addColumnAfter'?1:action==='moveColumnRight'?1:action==='moveColumnLeft'?-1:0);
  if(action.startsWith('addColumn')&&(colCount>=RICH_TABLE_LIMITS.columns||rowCount*(colCount+1)>RICH_TABLE_LIMITS.cells))return false;
  if(action.startsWith('moveColumn')&&(column<(modes.left?1:0)||index<(modes.left?1:0)||index>=colCount))return false;
  if(action.startsWith('addColumn'))columnMap.splice(index,0,undefined);else if(action==='deleteColumn')columnMap.splice(column,1);else[columnMap[column],columnMap[index]]=[columnMap[index],columnMap[column]];
  for(let r=0;r<rows.length;r++){
   const source=rows[r]!,cells=Array.from({length:source.childCount},(_,c)=>source.child(c));
   if(action.startsWith('addColumn'))cells.splice(index,0,emptyCell());
   else if(action==='deleteColumn')cells.splice(column,1);
   else [cells[column],cells[index]]=[cells[index]!,cells[column]!];
   rows[r]=source.type.create(source.attrs,cells,source.marks);
  }targetColumn=action==='deleteColumn'?Math.min(column,colCount-2):index;
 }
 const table=withHeaderModes(state,node.type.create(node.attrs,rows,node.marks),modes.top,modes.left);
 return commitTable(state,dispatch,context,table,targetRow,targetColumn,{rows:rowMap,columns:columnMap});
};}
export function toggleRichTableHeader(axis:'top'|'left'):Command{return(state,dispatch)=>{
 if(tableActionReason(state)||richTableViewStructureReason(state))return false;const context=richTableAtSelection(state)!;const{top,left}=tableHeaderModes(context.node);
 return commitTable(state,dispatch,context,withHeaderModes(state,context.node,axis==='top'?!top:top,axis==='left'?!left:left));
};}
export function setRichTableColumnWidth(width:number):Command{return(state,dispatch)=>{
 if(!Number.isInteger(width)||width<1||width>100000||tableActionReason(state))return false;
 const context=richTableAtSelection(state)!,{node,column}=context;
 const rows=Array.from({length:node.childCount},(_,r)=>{const row=node.child(r);return row.type.create(row.attrs,Array.from({length:row.childCount},(_,c)=>{const cell=row.child(c);return c===column?cell.type.create({...cell.attrs,width,colwidth:[width]},cell.content,cell.marks):cell;}),row.marks);});
 return commitTable(state,dispatch,context,node.type.create(node.attrs,rows,node.marks));
};}
export const exitRichTable:Command=(state,dispatch)=>{
 const context=richTableAtSelection(state);if(!context)return false;const pos=context.position+context.node.nodeSize,next=state.doc.nodeAt(pos);
 if(dispatch){const tr=state.tr;if(next?.type.name!=='paragraph')closeHistory(tr).insert(pos,state.schema.nodes.paragraph!.create()).setMeta(tableEditMeta,true);tr.setSelection(TextSelection.near(tr.doc.resolve(pos+1)));dispatch(tr.scrollIntoView());}return true;
};
const navigateCell=(backwards:boolean):Command=>(state,dispatch)=>{
 let context=richTableAtSelection(state);if(!context)return false;
 if(backwards&&context.row===0&&context.column===0){if(dispatch){const tr=state.tr,previous=state.doc.resolve(context.position).nodeBefore;let pos=context.position-1;if(previous?.type.name!=='paragraph'){closeHistory(tr).insert(context.position,state.schema.nodes.paragraph!.create()).setMeta(tableEditMeta,true);pos=context.position+1;}tr.setSelection(TextSelection.near(tr.doc.resolve(pos),-1));dispatch(tr.scrollIntoView());}return true;}
 if(tableActionReason(state))return goToNextCell(backwards?-1:1)(state,dispatch)||exitRichTable(state,dispatch);
 let index=context.row*context.node.firstChild!.childCount+context.column+(backwards?-1:1),tr=state.tr;
 if(index>=context.node.childCount*context.node.firstChild!.childCount){
  let updated:Transaction|undefined;
  if(!changeRichTable('addRowAfter')(state,value=>{updated=value;}))return true;
  if(!updated)return true;tr=updated;const node=tr.doc.nodeAt(context.position)!;context={...context,node};
 }
 const row=Math.floor(index/context.node.firstChild!.childCount),column=index%context.node.firstChild!.childCount;
 if(dispatch){focusCell(tr,context.position,context.node,row,column);dispatch(tr.scrollIntoView());}return true;
};
const deleteSelectedTable:Command=(state,dispatch)=>{if(!(state.selection instanceof CellSelection))return false;const context=richTableAtSelection(state);if(!context)return false;let count=0;context.node.forEach(row=>{count+=row.childCount;});return state.selection.ranges.length===count&&changeRichTable('deleteTable')(state,dispatch);};
export const richTableKeys=Extension.create<{onError:(message:string)=>void}>({name:'richTableKeys',priority:2500,
 extendNodeSchema(extension){return extension.name==='table'?{tesseraRowDOMLimit:RICH_TABLE_LIMITS.rows}:{};},
 addOptions(){return{onError:()=>{}};},
 addKeyboardShortcuts(){return{
  Tab:()=>{if(this.editor.view.composing)return false;const state=this.editor.state,context=richTableAtSelection(state);if(context&&!tableActionReason(state)&&context.row===context.node.childCount-1&&context.column===context.node.firstChild!.childCount-1){const reason=tableChangeReason(state,'addRowAfter');if(reason){this.options.onError(reason);return true;}}return navigateCell(false)(state,tr=>this.editor.view.dispatch(tr));},
  'Shift-Tab':()=>!this.editor.view.composing&&navigateCell(true)(this.editor.state,tr=>this.editor.view.dispatch(tr)),
  ...Object.fromEntries(['Backspace','Delete','Mod-Backspace','Mod-Delete'].map(key=>[key,()=>deleteSelectedTable(this.editor.state,tr=>this.editor.view.dispatch(tr))])),
  Enter:()=>{const state=this.editor.state;if(this.editor.view.composing||!richTableAtSelection(state))return false;const list=state.schema.nodes.listItem;if(list){for(let d=state.selection.$from.depth;d>0;d--)if(state.selection.$from.node(d).type===list)return(splitListItem(list)(state,tr=>this.editor.view.dispatch(tr))||liftListItem(list)(state,tr=>this.editor.view.dispatch(tr)));}return this.editor.commands.setHardBreak();},
  Escape:()=>{const state=this.editor.state;if(state.selection instanceof CellSelection){this.editor.view.dispatch(state.tr.setSelection(TextSelection.near(state.doc.resolve(state.selection.from))));return true;}if(!richTableAtSelection(state))return false;this.editor.view.dom.dispatchEvent(new Event('tessera:table-escape'));return true;},
 };},
 addProseMirrorPlugins(){return[new Plugin<boolean>({key:tableHistoryKey,state:{init:()=>false,apply:(tr,previous)=>typeof tr.getMeta(tableHistoryKey)==='boolean'?tr.getMeta(tableHistoryKey):tr.docChanged?tr.getMeta(tableEditMeta)===true:previous}})];},
});
