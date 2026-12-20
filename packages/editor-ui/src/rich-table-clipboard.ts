import {Extension} from '@tiptap/core';
import {Plugin,TextSelection,type EditorState,type Command} from '@tiptap/pm/state';
import {type Node as PMNode,type Schema} from '@tiptap/pm/model';
import {CellSelection} from '@tiptap/pm/tables';
import {closeHistory} from '@tiptap/pm/history';
import {RICH_TABLE_LIMITS,parseRichDocument,richTableHTML,richTableMarkdown,richTableEditingStatus,assertRichTableProjection,visibleRichTable,createRichTableView,richTableCellText} from '@tessera-ts/domain';
import {richTableRangeReason,richTableViewStateKey,canonicalRichTable} from './rich-table-selection.js';
import {articleClipboardSlice} from './article-paste.js';
import {editorDocumentToCanonical} from './rich-document-adapter.js';
import {tableActionReason,richTableAtSelection,tableHeaderModes,tableCellPosition,tableEditMeta,insertRichTableNode,tableInsertionReason,type RichTableContext} from './rich-table-extension.js';

function checkDimensions(rows:number,columns:number){if(rows<1||columns<1||rows>RICH_TABLE_LIMITS.rows||columns>RICH_TABLE_LIMITS.columns||rows*columns>RICH_TABLE_LIMITS.cells)throw Error('Вставка превышает лимит: 100 строк, 50 столбцов, 5000 ячеек.');}
export function parseRichTableTSV(text:string):string[][]{
 if(text.length>1_000_000)throw Error('Вставка слишком большая: максимум 1 000 000 символов.');
 const rows:string[][]=[],row:string[]=[];let field='',quoted=false,closed=false,terminated=false;
 const cell=()=>{row.push(field);field='';closed=false;};
 const record=()=>{cell();rows.push(row.splice(0));if(rows.length>101)throw Error('Слишком много строк таблицы.');};
 for(let i=0;i<text.length;i++){
  const char=text[i]!;terminated=false;
  if(quoted){if(char==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=char;continue;}
  if(char==='"'&&field.length===0&&!closed){quoted=true;continue;}
  if(char==='\t'){cell();if(row.length>50)throw Error('Слишком много столбцов таблицы.');continue;}
  if(char==='\r'||char==='\n'){if(char==='\r'&&text[i+1]==='\n')i++;record();terminated=true;continue;}
  if(closed)throw Error('Некорректный TSV: символы после закрывающей кавычки.');
  field+=char;
 }
 if(quoted)throw Error('Некорректный TSV: незакрытая кавычка.');
 if(!terminated||rows.length===0)record();
 const columns=rows[0]!.length;checkDimensions(rows.length,columns);
 if(rows.some(cells=>cells.length!==columns))throw Error('Для вставки требуется прямоугольная таблица.');
 return rows;
}
export function serializeRichTableTSV(rows:readonly (readonly string[])[]):string{
 if(!rows.length)return'';checkDimensions(rows.length,rows[0]!.length);
 if(rows.some(row=>row.length!==rows[0]!.length))throw Error('Непрямоугольная таблица.');
 return rows.map(row=>row.map(text=>/[\t\r\n"]/.test(text)?'"'+text.replaceAll('"','""')+'"':text).join('\t')).join('\r\n')+'\r\n';
}
export type RichTableCellGrid=readonly (readonly (readonly PMNode[])[])[];
export function textGridToCells(schema:Schema,rows:readonly (readonly string[])[]):RichTableCellGrid{
 return rows.map(row=>row.map(text=>{const content:PMNode[]=[];text.split(/\r\n?|\n/).forEach((part,index)=>{if(index)content.push(schema.nodes.hardBreak!.create());if(part)content.push(schema.text(part));});return[schema.nodes.paragraph!.create(null,content)];}));
}
export interface TableRectangle{readonly top:number;readonly left:number;readonly bottom:number;readonly right:number;}
export function selectedTableRectangle(state:EditorState,context:RichTableContext):TableRectangle{
 if(!(state.selection instanceof CellSelection))return{top:context.row,left:context.column,bottom:context.row,right:context.column};
 const positions=new Set<number>();state.selection.forEachCell((_cell,pos)=>{positions.add(pos);});
 let top=Infinity,left=Infinity,bottom=-1,right=-1;
 for(let r=0;r<context.node.childCount;r++)for(let c=0;c<context.node.child(r).childCount;c++)if(positions.has(tableCellPosition(context,r,c))){top=Math.min(top,r);left=Math.min(left,c);bottom=Math.max(bottom,r);right=Math.max(right,c);}
 if(bottom<0)throw Error('Выделение ячеек устарело.');return{top,left,bottom,right};
}
export function pasteRichTableCells(grid:RichTableCellGrid):Command{return(state,dispatch)=>{
 const context=richTableAtSelection(state);if(!context)return false;
 const reason=tableActionReason(state);if(reason)throw Error(reason);
 const height=grid.length,width=grid[0]?.length??0;checkDimensions(height,width);if(grid.some(row=>row.length!==width))throw Error('Непрямоугольная вставка.');
 const range=selectedTableRectangle(state,context),selected=state.selection instanceof CellSelection;
 const hiddenReason=richTableRangeReason(state,{top:range.top,bottom:range.top+height-1,left:range.left,right:range.left+width-1});if(hiddenReason)throw Error(hiddenReason);
 if(selected&&(range.bottom-range.top+1!==height||range.right-range.left+1!==width))throw Error('Размер вставки не совпадает с выделенным диапазоном.');
 const rowCount=Math.max(context.node.childCount,range.top+height),columnCount=Math.max(context.node.firstChild!.childCount,range.left+width);checkDimensions(rowCount,columnCount);
 const{top,left}=tableHeaderModes(context.node),rows:PMNode[]=[];
 for(let r=0;r<rowCount;r++){
  const previous=context.node.maybeChild(r),cells:PMNode[]=[];
  for(let c=0;c<columnCount;c++){
   const source=previous?.maybeChild(c),widthSource=context.node.firstChild?.maybeChild(c),inside=r>=range.top&&r<range.top+height&&c>=range.left&&c<range.left+width;
   const body=inside?grid[r-range.top]![c-range.left]!:source?.content??[state.schema.nodes.paragraph!.create()];
   const attrs={...(source?.attrs??{width:widthSource?.attrs.width,colwidth:widthSource?.attrs.colwidth}),scope:top&&r===0?'col':left&&c===0?'row':null};
   cells.push(state.schema.nodes[(top&&r===0)||(left&&c===0)?'tableHeader':'tableCell']!.create(attrs,body));
  }
  rows.push(state.schema.nodes.tableRow!.create({...previous?.attrs,tesseraHeaderRow:top&&r===0?null:false},cells));
 }
 const table=context.node.type.create({...context.node.attrs,tesseraHeaderRows:top,tesseraHeaderColumns:left,tesseraTableAttrsPresent:true},rows);
 const tr=closeHistory(state.tr).replaceWith(context.position,context.position+context.node.nodeSize,table).setMeta(tableEditMeta,true);
 assertRichTableProjection(parseRichDocument(editorDocumentToCanonical(tr.doc.toJSON())));
 if(dispatch){const next={...context,node:table};tr.setSelection(TextSelection.near(tr.doc.resolve(tableCellPosition(next,range.top,range.left)+1)));dispatch(tr.scrollIntoView());}
 return true;
};}
export const clearRichTableCells:Command=(state,dispatch)=>{
 const context=richTableAtSelection(state);if(!context||tableActionReason(state))return false;const range=selectedTableRectangle(state,context);
 const hiddenReason=richTableRangeReason(state,range);if(hiddenReason)throw Error(hiddenReason);
 return pasteRichTableCells(Array.from({length:range.bottom-range.top+1},()=>Array.from({length:range.right-range.left+1},()=>[state.schema.nodes.paragraph!.create()])))(state,dispatch);
};
export function copyRichTableSelection(state:EditorState,_owner:Document,full=false):{html:string;text:string;markdown:string}{
 const context=richTableAtSelection(state);if(!context)throw Error('Нет активной таблицы.');if(tableActionReason(state))throw Error('Содержимое таблицы нельзя скопировать без потерь этим форматом.');
 if(!full&&state.selection instanceof CellSelection){const reason=richTableRangeReason(state);if(reason)throw Error(reason);}
 const range=!full&&state.selection instanceof CellSelection?selectedTableRectangle(state,context):{top:0,left:0,bottom:context.node.childCount-1,right:context.node.firstChild!.childCount-1};
 const rows:PMNode[]=[],text:string[][]=[];
 for(let r=range.top;r<=range.bottom;r++){
  const source=context.node.child(r),cells:PMNode[]=[],values:string[]=[];
  for(let c=range.left;c<=range.right;c++){const cell=source.child(c);cells.push(cell);values.push(cell.textBetween(0,cell.content.size,'\n','\n'));}
  rows.push(source.type.create(source.attrs,cells));text.push(values);
 }
 const modes=tableHeaderModes(context.node),table=context.node.type.create({...context.node.attrs,tesseraHeaderRows:modes.top&&range.top===0,tesseraHeaderColumns:modes.left&&range.left===0},rows),doc=parseRichDocument(editorDocumentToCanonical({type:'doc',content:[table.toJSON()]})),canonical=doc.content[0];
 if(canonical?.type!=='table')throw Error('Нет таблицы для копирования.');
 return{html:richTableHTML(canonical),text:serializeRichTableTSV(text),markdown:richTableMarkdown(canonical)};
}

function clipboardCells(schema:Schema,html:string,text:string):RichTableCellGrid|undefined{
 if(html){const slice=articleClipboardSlice(schema,html,text);let table:PMNode|undefined;slice.content.descendants(node=>{if(node.type.name==='table'&&!table){table=node;return false;}return true;});if(table){const statusReason=richTableEditingStatusForPaste(table);if(statusReason)throw Error(statusReason);return Array.from({length:table.childCount},(_,r)=>Array.from({length:table!.child(r).childCount},(_,c)=>Array.from({length:table!.child(r).child(c).childCount},(_,i)=>table!.child(r).child(c).child(i))));}return undefined;}
 if(!text.includes('\t')&&!/[\r\n]/.test(text))return undefined;
 const rows=parseRichTableTSV(text);return rows.length===1&&rows[0]!.length===1?undefined:textGridToCells(schema,rows);
}
function richTableEditingStatusForPaste(table:PMNode):string{
 const rows=table.childCount,columns=table.firstChild?.childCount??0;checkDimensions(rows,columns);
 let invalid=false;table.descendants(node=>{if(node.type.spec.tableRole==='cell'||node.type.spec.tableRole==='header_cell'){if(node.attrs.colspan!==1||node.attrs.rowspan!==1)invalid=true;}});
 const doc=parseRichDocument(editorDocumentToCanonical({type:'doc',content:[table.toJSON()]}));
 if(richTableEditingStatus(doc.content[0]).hasOpaque)throw Error('Неподдерживаемое содержимое или вложенность списка больше 8 уровней.');
 return invalid?'Вставка объединённых ячеек недоступна на этом этапе.':'';
}
export function richTableClipboardExtension(onError:(message:string)=>void):Extension{
 return Extension.create({name:'richTableClipboard',priority:2600,addProseMirrorPlugins(){let literal=false,forceTable=false,forceCopy:string|undefined,copyTable:number|undefined;return[new Plugin({props:{
  handleKeyDown:(_view,event)=>{literal=(event.ctrlKey||event.metaKey)&&event.shiftKey&&event.code==='KeyV';return false;},
  handleDOMEvents:{
   'tessera:table-paste-mode':()=>{forceTable=true;return true;},
   'tessera:table-copy-mode':(_view,event)=>{const detail:unknown=event instanceof CustomEvent?event.detail:undefined;copyTable=undefined;if(detail&&typeof detail==='object'&&'mode'in detail&&['full','visible','markdown'].includes(String(detail.mode))&&'table'in detail&&typeof detail.table==='number'&&Number.isSafeInteger(detail.table)&&detail.table>=0){forceCopy=String(detail.mode);copyTable=detail.table;}else forceCopy=detail==='markdown'?'markdown':detail==='full'?'full':'table';return true;},
   paste:(view,event)=>{const isLiteral=literal,explicit=forceTable;literal=false;forceTable=false;if(isLiteral||!richTableAtSelection(view.state)&&!explicit||!event.clipboardData)return false;
    try{const grid=explicit?textGridToCells(view.state.schema,parseRichTableTSV(event.clipboardData.getData('text/plain'))):clipboardCells(view.state.schema,event.clipboardData.getData('text/html'),event.clipboardData.getData('text/plain'));if(!grid)return false;event.preventDefault();
     const dispatch=(tr:import('@tiptap/pm/state').Transaction)=>{assertRichTableProjection(parseRichDocument(editorDocumentToCanonical(tr.doc.toJSON())));view.dispatch(tr);view.dispatch(closeHistory(view.state.tr));};
     if(richTableAtSelection(view.state))pasteRichTableCells(grid)(view.state,dispatch);
     else{const reason=tableInsertionReason(view.state);if(reason)throw Error(reason);const schema=view.state.schema,rows=grid.map(row=>schema.nodes.tableRow!.create(null,row.map(content=>schema.nodes.tableCell!.create(null,content))));insertRichTableNode(schema.nodes.table!.create({tesseraHeaderRows:false,tesseraHeaderColumns:false,tesseraTableAttrsPresent:true},rows))(view.state,dispatch);}
     onError('');return true;}catch(error){event.preventDefault();onError(error instanceof Error?error.message:'Не удалось вставить таблицу.');return true;}},
   copy:(view,event)=>{const explicit=forceCopy,index=copyTable;forceCopy=undefined;copyTable=undefined;if(!explicit&&!(view.state.selection instanceof CellSelection)||!event.clipboardData)return false;event.preventDefault();try{
    let value:{html:string;text:string;markdown:string};if(index!==undefined||explicit==='visible'){const context=richTableAtSelection(view.state),target=index??(context?view.state.doc.resolve(context.position).index(0):-1),node=view.state.doc.maybeChild(target);if(node?.type.name!=='table')throw Error('Нет активной таблицы.');let canonical=canonicalRichTable(node);if(explicit==='visible'){const access=richTableViewStateKey.getState(view.state),current=access?.read(target)??createRichTableView();canonical=visibleRichTable(canonical,current,access?.edited?.table===target?access.edited.row:undefined);}value={html:richTableHTML(canonical),text:serializeRichTableTSV(canonical.content.map(row=>row.content.map(richTableCellText))),markdown:richTableMarkdown(canonical)};}else value=copyRichTableSelection(view.state,view.dom.ownerDocument,explicit==='full');
    event.clipboardData.setData('text/plain',explicit==='markdown'?value.markdown:value.text);if(explicit!=='markdown')event.clipboardData.setData('text/html',value.html);onError('');}catch(error){onError(error instanceof Error?error.message:'Не удалось скопировать таблицу.');}return true;},
   cut:(view,event)=>{if(!(view.state.selection instanceof CellSelection)||!event.clipboardData)return false;event.preventDefault();try{const value=copyRichTableSelection(view.state,view.dom.ownerDocument);event.clipboardData.setData('text/plain',value.text);event.clipboardData.setData('text/html',value.html);clearRichTableCells(view.state,tr=>view.dispatch(tr));onError('');}catch(error){onError(error instanceof Error?error.message:'Не удалось вырезать диапазон.');}return true;},
  },
 }} )];}});
}
