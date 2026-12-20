import {richDocumentSchema,documentToPlainText,type RichDocument,type RichBlockNode,type RichTableRow} from './rich-document.js';
import {editorSnapshotSchema} from './editor-protocol.js';

export type RichTable=Extract<RichBlockNode,{readonly type:'table'}>;
export type RichTableHeaders='none'|'top'|'left'|'both';
export const RICH_TABLE_LIMITS=Object.freeze({rows:100,columns:50,cells:5000,listDepth:8});

export function createRichTable(input:{readonly rows:number;readonly columns:number;readonly headers:RichTableHeaders}):RichTable{
 const{rows,columns,headers}=input;
 if(!Number.isInteger(rows)||!Number.isInteger(columns)||rows<1||columns<1||rows>RICH_TABLE_LIMITS.rows||columns>RICH_TABLE_LIMITS.columns||rows*columns>RICH_TABLE_LIMITS.cells||!['none','top','left','both'].includes(headers))throw Error('Размер таблицы: 1–100 строк, 1–50 столбцов, максимум 5000 ячеек.');
 const top=headers==='top'||headers==='both',left=headers==='left'||headers==='both';
 return{type:'table',attrs:{tesseraHeaderRows:top,tesseraHeaderColumns:left},content:Array.from({length:rows},(_,r):RichTableRow=>({
  type:r===0&&top?'tableHeaderRow':'tableRow',
  content:Array.from({length:columns},(_,c)=>({type:'tableCell' as const,...(left&&c===0&&!(r===0&&top)?{attrs:{header:true}}:{}),content:[{type:'paragraph' as const,content:[]}]})),
 }))};
}

const object=(value:unknown):value is Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value);

/** Only validated known structural containers count; opaque payloads are never searched. */
export function hasRichTableContent(value:unknown):boolean{
 const parsed=richDocumentSchema.safeParse(value);if(!parsed.success)return false;
 const visit=(node:unknown):boolean=>{
  if(!object(node))return false;
  if(node.type==='table')return true;
  if(!['doc','columns','column','details','detailsContent'].includes(String(node.type)))return false;
  return Array.isArray(node.content)&&node.content.some(visit);
 };
 return visit(parsed.data);
}

/** Validate the existing public projection bound before an edit or graph commit. */
export function assertRichTableProjection(doc:RichDocument):void{
 if(hasRichTableContent(doc)&&!editorSnapshotSchema.shape.blocks.element.shape.content.safeParse(documentToPlainText(doc)).success)throw Error('Текст блока с таблицей: максимум 200000 символов.');
}

export interface RichTableEditingStatus{
 readonly rectangular:boolean;readonly rows:number;readonly columns:number;
 readonly hasSpans:boolean;readonly hasOpaque:boolean;readonly withinAuthoringLimits:boolean;
}

function supportedCellNode(value:unknown,listDepth=0):boolean{
 if(!object(value))return false;
 const children=Array.isArray(value.content)?value.content:[];
 if(value.type==='text')return typeof value.text==='string';
 if(value.type==='hardBreak')return true;
 if(value.type==='paragraph'||value.type==='heading')return children.every(child=>object(child)&&['text','hardBreak'].includes(String(child.type))&&supportedCellNode(child,listDepth));
 if(value.type==='bulletList'||value.type==='orderedList')return listDepth<RICH_TABLE_LIMITS.listDepth&&children.length>0&&children.every(child=>object(child)&&child.type==='listItem'&&supportedCellNode(child,listDepth+1));
 if(value.type==='listItem')return children.length>0&&children.every(child=>supportedCellNode(child,listDepth));
 return false;
}

/** Read-only inspection, never a normalizer for old/opaque table data. */
export function richTableEditingStatus(value:unknown):RichTableEditingStatus{
 const rows=object(value)&&value.type==='table'&&Array.isArray(value.content)?value.content:[];
 const first=rows[0],columns=object(first)&&Array.isArray(first.content)?first.content.length:0;
 let rectangular=rows.length>0&&columns>0,hasSpans=false,hasOpaque=false;
 for(const row of rows){
  if(!object(row)||!['tableRow','tableHeaderRow'].includes(String(row.type))||!Array.isArray(row.content)){rectangular=false;hasOpaque=true;continue;}
  if(row.content.length!==columns)rectangular=false;
  for(const cell of row.content){
   if(!object(cell)||!['tableCell','tableHeader'].includes(String(cell.type))||!Array.isArray(cell.content)){rectangular=false;hasOpaque=true;continue;}
   if(object(cell.attrs)&&(Number(cell.attrs.colspan??1)!==1||Number(cell.attrs.rowspan??1)!==1))hasSpans=true;
   if(!cell.content.every(child=>supportedCellNode(child)))hasOpaque=true;
  }
 }
 return{rectangular,rows:rows.length,columns,hasSpans,hasOpaque,withinAuthoringLimits:rows.length<=RICH_TABLE_LIMITS.rows&&columns<=RICH_TABLE_LIMITS.columns&&rows.length*columns<=RICH_TABLE_LIMITS.cells};
}
