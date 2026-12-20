import type {Node as PMNode} from '@tiptap/pm/model';
import {PluginKey,type EditorState} from '@tiptap/pm/state';
import {CellSelection} from '@tiptap/pm/tables';
import {applyRichTableView,createRichTableView,parseRichDocument,rangeCrossesOmittedCells,type RichDocument,type RichTable,type RichTableRow,type RichTableViewState} from '@tessera-ts/domain';
import {editorDocumentToCanonical} from './rich-document-adapter.js';
import {sectionDocumentFromEditor} from './rich-section-extension.js';

export interface RichTableViewAccess{readonly read:(index:number)=>RichTableViewState|undefined;readonly viewport?:((index:number)=>{readonly height:number;readonly canPin:boolean;readonly canPinLeft?:boolean}|undefined)|undefined;readonly edited?:{readonly table:number;readonly row:number}|undefined;}
export const richTableViewStateKey=new PluginKey<RichTableViewAccess>('richTableView');
export const richTableViewMapMeta='richTableViewMap';
const canonicalTables=new WeakMap<PMNode,RichTable>();
const canonicalRows=new WeakMap<PMNode,{row:RichTableRow;attributes:string;tableAttrs:RichTable['attrs']}>();
function freezeOwnedJson<T>(value:T):T{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const child of Object.values(value))freezeOwnedJson(child);Object.freeze(value);}return value;}
const canonicalPermutations:{node:WeakRef<PMNode>;table:WeakRef<RichTable>}[]=[];
export function rememberCanonicalRichTable(node:PMNode,table:RichTable):void{
 for(let i=canonicalPermutations.length-1;i>=0;i--){
  const entry=canonicalPermutations[i]!,before=entry.node.deref(),value=entry.table.deref();
  if(!before||!value){canonicalPermutations.splice(i,1);continue;}
  if(!node.sameMarkup(before)||node.childCount!==before.childCount)continue;
  let same=true;for(let row=0;row<node.childCount;row++)if(node.child(row)!==before.child(row)){same=false;break;}
  if(!same)continue;
  canonicalTables.set(node,value);canonicalPermutations.splice(i,1);canonicalPermutations.push({node:new WeakRef(node),table:entry.table});return;
 }
 const value=freezeOwnedJson(table);canonicalTables.set(node,value);
 canonicalPermutations.push({node:new WeakRef(node),table:new WeakRef(value)});if(canonicalPermutations.length>32)canonicalPermutations.shift();
}
export function cachedRichTable(node:PMNode):RichTable|undefined{return canonicalTables.get(node);}
const projectedTables=new WeakMap<PMNode,{view:RichTableViewState;activeRow:number|undefined;projection:ReturnType<typeof applyRichTableView>}>();
export function canonicalRichTable(node:PMNode):RichTable{
 const known=canonicalTables.get(node);if(known)return known;const attributes=JSON.stringify(node.attrs),rows=Array.from({length:node.childCount},(_,i)=>canonicalRows.get(node.child(i))),first=rows[0];
 if(first&&rows.every(row=>row?.attributes===attributes)){const value:RichTable=freezeOwnedJson({type:'table',...(first.tableAttrs?{attrs:first.tableAttrs}:{}),content:rows.map(row=>row!.row)});canonicalTables.set(node,value);return value;}
 const anchor=rows.find(row=>row?.attributes===attributes);
 if(anchor&&rows.every(row=>!row||row.attributes===attributes)){
  const content=Array.from({length:node.childCount},(_,i)=>{
   const rowNode=node.child(i),known=rows[i];if(known)return known.row;
   const canonical=editorDocumentToCanonical(sectionDocumentFromEditor({type:'doc',content:[{type:'table',attrs:node.attrs,content:[rowNode.toJSON()]}]})),parsed=parseRichDocument(JSON.parse(JSON.stringify(canonical))).content[0];if(parsed?.type!=='table'||parsed.content.length!==1)throw Error('Нет строки таблицы.');
   const row=freezeOwnedJson(parsed.content[0]!);canonicalRows.set(rowNode,{row,attributes,tableAttrs:anchor.tableAttrs});return row;
  });const value=freezeOwnedJson<RichTable>({type:'table',...(anchor.tableAttrs?{attrs:anchor.tableAttrs}:{}),content});canonicalTables.set(node,value);return value;
 }
 const canonical=editorDocumentToCanonical(sectionDocumentFromEditor({type:'doc',content:[node.toJSON()]})),json:unknown=JSON.parse(JSON.stringify(canonical)),value=parseRichDocument(json).content[0];if(value?.type!=='table')throw Error('Нет таблицы.');freezeOwnedJson(value);canonicalTables.set(node,value);node.forEach((row,_pos,i)=>canonicalRows.set(row,{row:value.content[i]!,attributes,tableAttrs:value.attrs}));return value;
}
const canonicalDocuments=new WeakMap<PMNode,RichDocument>();
const canonicalDocumentProof=new WeakSet<object>();
/** Only deeply frozen documents constructed by the native canonical adapter qualify. */
export function isCanonicalRichTableDocument(value:unknown):value is RichDocument{return value!==null&&typeof value==='object'&&canonicalDocumentProof.has(value);}
/** Native nodes are immutable. Reuse canonical table subtrees after a row permutation;
 * other roots still pass through the complete section and table save adapters. */
export function canonicalRichTableDocument(doc:PMNode):RichDocument{
 if(doc.type.name!=='doc')throw Error('Expected native document.');const known=canonicalDocuments.get(doc);if(known)return known;
 const content:RichDocument['content'][number][]=[];doc.forEach(node=>{
  if(node.type.name==='table')content.push(canonicalRichTable(node));
  else content.push(...parseRichDocument(JSON.parse(JSON.stringify(editorDocumentToCanonical(sectionDocumentFromEditor({type:'doc',content:[node.toJSON()]}))))).content);
 });
 const value=freezeOwnedJson<RichDocument>({type:'doc',schema:1,content});canonicalDocuments.set(doc,value);canonicalDocumentProof.add(value);return value;
}
export function richTableVisibility(state:EditorState,position:number,node:PMNode){const access=richTableViewStateKey.getState(state),index=state.doc.resolve(position).index(0),view=access?.read(index);if(!view)return undefined;const active=access?.edited?.table===index?access.edited.row:undefined,known=projectedTables.get(node),projection=known?.view===view&&known.activeRow===active?known.projection:applyRichTableView(canonicalRichTable(node),view,active);if(known?.projection!==projection)projectedTables.set(node,{view,activeRow:active,projection});const viewport=access?.viewport?.(index);return{...projection,view,index,activeRow:active,pinAllowed:viewport?.canPin!==false,pinLeftAllowed:viewport?.canPinLeft!==false,viewportHeight:viewport?.height,omitted:false as boolean};}
export function richTableViewStructureReason(state:EditorState):string{
 const pos=tableSelectionContext(state);if(!pos)return'';const view=richTableVisibility(state,pos.position,pos.node);return view&&(view.rows.length!==pos.node.childCount||view.columns.length!==pos.node.firstChild!.childCount)?'Сначала нажмите «Показать всё»: структурное действие затрагивает скрытые данные.':'';
}
export function tableSelectionContext(state:EditorState):{node:PMNode;position:number;row:number;column:number}|undefined{const p=state.selection.$from;for(let d=p.depth;d>0;d--)if(p.node(d).type.name==='table')return{node:p.node(d),position:p.before(d),row:p.index(d),column:p.depth>d+1?p.index(d+1):0};return undefined;}
export function richTableRangeReason(state:EditorState,range?:{top:number;bottom:number;left:number;right:number}):string{
 const context=tableSelectionContext(state);if(!context)return'';const visibility=richTableVisibility(state,context.position,context.node);if(!visibility||visibility.rows.length===context.node.childCount&&visibility.columns.length===context.node.firstChild!.childCount)return'';
 if(range&&(range.bottom>=context.node.childCount||range.right>=context.node.firstChild!.childCount))return'Сначала покажите скрытые данные: расширение таблицы меняет её структуру.';
 if(!range&&state.selection instanceof CellSelection){const from=state.selection.$anchorCell,to=state.selection.$headCell;range={top:Math.min(from.index(from.depth-1),to.index(to.depth-1)),bottom:Math.max(from.index(from.depth-1),to.index(to.depth-1)),left:Math.min(from.index(),to.index()),right:Math.max(from.index(),to.index())};}
 return range&&rangeCrossesOmittedCells(canonicalRichTable(context.node),visibility.view??createRichTableView(),range,visibility.activeRow)?'Сначала покажите скрытые данные: диапазон пересекает невидимые ячейки.':'';
}

export interface RichTableCaret{readonly table:number;readonly row:number;readonly column:number;readonly path:readonly number[];readonly offset:number;}
/** Structural indices come from the rendered canonical AST, never global DOM ordering. */
export function tableCaretToPosition(document:PMNode,target:RichTableCaret):number|undefined{
 if(![target.table,target.row,target.column,target.offset,...target.path].every(value=>Number.isSafeInteger(value)&&value>=0)||target.path.length<1||target.path.length>64)return undefined;
 let node=document,position=-1;
 for(const index of [target.table,target.row,target.column,...target.path]){
  if(index>=node.childCount)return undefined;
  position++;for(let i=0;i<index;i++)position+=node.child(i).nodeSize;node=node.child(index);
 }
 if(document.maybeChild(target.table)?.type.name!=='table'||!node.isTextblock)return undefined;
 return position+1+Math.min(target.offset,node.content.size);
}
