// Public editor adapter surface; pure normalization lives with the canonical codec.
import {editorDocumentToCanonical as canonical,canonicalDocumentToEditor as native,parseRichDocument,richTableHTML,RICH_TABLE_LIMITS,stableJson,type RichTable} from '@tessera-ts/domain';
import {Schema} from '@tiptap/pm/model';
import {TableMap,tableNodes} from '@tiptap/pm/tables';
export {richHeadingLevel,headingFontSizes} from '@tessera-ts/domain';

const object=(value:unknown):value is Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const editableCellNodes=new Set(['paragraph','heading','text','hardBreak','bulletList','orderedList','listItem']);
const containers=new Set(['doc','columns','column','details','detailsContent','detailsSummary','table','tableRow','tableHeaderRow','tableCell','tableHeader','paragraph','heading','text','hardBreak','bulletList','orderedList','listItem','blockquote','codeBlock','horizontalRule']);
// Geometry uses the installed library's public validator without importing the
// editor or traversing cell payloads. Placeholder content is never published.
const geometrySchema=new Schema({nodes:{doc:{content:'block+'},paragraph:{group:'block',content:'text*'},text:{group:'inline'},...tableNodes({tableGroup:'block',cellContent:'paragraph+',cellAttributes:{}})}});
function tableGeometry(value:Record<string,unknown>):{columns:number;rows:number;problems:readonly string[]}{
 try{
  if(!Array.isArray(value.content)||value.content.length===0)throw Error('Empty table');
  let rowCount=value.content.length;
  const rows=value.content.map((row,index)=>{if(!object(row)||!Array.isArray(row.content)||row.content.length===0)throw Error('Invalid saved row');return geometrySchema.nodes.table_row!.create(null,row.content.map(cell=>{if(!object(cell))throw Error('Invalid saved cell');const attrs=object(cell.attrs)?cell.attrs:{},colspan=attrs.colspan??1,rowspan=attrs.rowspan??1;if(typeof colspan!=='number'||!Number.isInteger(colspan)||colspan<1||typeof rowspan!=='number'||!Number.isInteger(rowspan)||rowspan<1)throw Error('Invalid saved span');rowCount=Math.max(rowCount,index+rowspan);const colwidth=Array.isArray(attrs.colwidth)?attrs.colwidth:typeof attrs.width==='number'?[attrs.width]:null;return geometrySchema.nodes.table_cell!.create({colspan,rowspan,colwidth},geometrySchema.nodes.paragraph!.create());}));});
  const map=TableMap.get(geometrySchema.nodes.table!.create(null,rows));return{columns:map.width,rows:rowCount,problems:(map.problems??[]).map(problem=>problem.type)};
 }catch{return{columns:0,rows:0,problems:['invalid']};}
}
function requiresTablePreservation(value:Record<string,unknown>):boolean{return tableGeometry(value).problems.length>0;}
function nativeParagraphShape(value:Record<string,unknown>):boolean{return Array.isArray(value.content)&&value.content.every(child=>object(child)&&['text','hardBreak'].includes(String(child.type)));}
function nativeListShape(value:Record<string,unknown>):boolean{
 if(Object.keys(value).some(key=>!['type','attrs','content'].includes(key))||!Array.isArray(value.content)||!value.content.length)return false;
 if(value.type==='bulletList'||value.type==='orderedList')return value.content.every(child=>object(child)&&child.type==='listItem'&&nativeListShape(child));
 if(!object(value.content[0])||value.content[0].type!=='paragraph')return false;
 return value.content.every(child=>{
  if(!object(child))return false;
  if(child.type==='bulletList'||child.type==='orderedList')return nativeListShape(child);
  if(child.type!=='paragraph'&&child.type!=='heading')return !editableCellNodes.has(String(child.type));
  try{return nativeParagraphShape(child)&&stableJson(parseRichDocument({type:'doc',schema:1,content:[child]}).content[0])===stableJson(child);}catch{return false;}
 });
}
/** Validate new profile data before legacy-safe projection can make it atomic. */
export function assertRichTableProfilePaste(table:RichTable):void{
 const geometry=tableGeometry(table);
 if(geometry.rows>RICH_TABLE_LIMITS.rows||geometry.columns>RICH_TABLE_LIMITS.columns||geometry.rows*geometry.columns>RICH_TABLE_LIMITS.cells)throw Error('Максимум 100 строк, 50 столбцов и 5000 логических ячеек.');
 if(geometry.problems.some(problem=>problem!=='colwidth mismatch'))throw Error('Для вставки требуется прямоугольная таблица с корректными объединениями.');
 const visit=(node:unknown,depth:number):void=>{if(!object(node))return;const next=depth+(['bulletList','orderedList'].includes(String(node.type))?1:0);if(next>RICH_TABLE_LIMITS.listDepth)throw Error('Максимальная вложенность списка в таблице: 8 уровней.');if(Array.isArray(node.content))node.content.forEach(child=>visit(child,next));};
 visit(table,0);
}
function protectCellContent(value:unknown,inCell=false):unknown{
 if(!object(value))return value;
 if(inCell&&!editableCellNodes.has(String(value.type)))return{type:'richTableOpaque',attrs:{original:value}};
 if(inCell&&['paragraph','heading'].includes(String(value.type))&&!nativeParagraphShape(value))return{type:'richTableOpaque',attrs:{original:value}};
 if(inCell&&['bulletList','orderedList'].includes(String(value.type))&&!nativeListShape(value))return{type:'richTableOpaque',attrs:{original:value}};
 if(value.type==='table'&&requiresTablePreservation(value))return{type:'richTableOpaque',attrs:{original:value}};
 if(!containers.has(String(value.type)))return value;
 const result={...value};
 if(inCell&&['bulletList','orderedList','listItem'].includes(String(value.type)))result.attrs={...(object(value.attrs)?value.attrs:{}),tesseraListAttrs:object(value.attrs)?value.attrs:false};
 if(Array.isArray(value.content))result.content=value.content.map(child=>protectCellContent(child,inCell||value.type==='tableCell'||value.type==='tableHeader'));
 return result;
}
function restoreCellContent(value:unknown):unknown{
 if(!object(value))return value;
 if(value.type==='richTableOpaque'||!containers.has(String(value.type)))return value;
 const result={...value};if(Array.isArray(value.content))result.content=value.content.map(restoreCellContent);
 if(['bulletList','orderedList','listItem'].includes(String(value.type))&&object(value.attrs)){
  const{tesseraListAttrs,...current}=value.attrs;
  const original=object(tesseraListAttrs)?tesseraListAttrs:{};
  const attrs:Record<string,unknown>={...original};
  for(const[key,entry]of Object.entries(current)){
   if((tesseraListAttrs===false||object(tesseraListAttrs))&&!(key in original)&&(entry===null||entry===undefined||key==='start'&&entry===1))continue;
   attrs[key]=entry;
  }
  if(Object.keys(attrs).length||object(tesseraListAttrs))result.attrs=attrs;else delete result.attrs;
 }
 return result;
}
function restorePreservedContent(value:unknown):unknown{
 if(!object(value))return value;
 if(value.type==='richTableOpaque'&&object(value.attrs))return value.attrs.original;
 if(!containers.has(String(value.type)))return value;
 return Array.isArray(value.content)?{...value,content:value.content.map(restorePreservedContent)}:value;
}
export function canonicalDocumentToEditor(value:unknown):unknown{return native(protectCellContent(value));}
export function editorDocumentToCanonical(value:unknown):unknown{return restorePreservedContent(canonical(restoreCellContent(value)));}

/** Inert, bounded HTML profile import. Metadata belongs to individual semantic
 * nodes, never an executable or hidden replacement document. */
export function importRichTableHTML(owner:Document,html:string):RichTable|undefined{
 if(html.length>1_000_000)throw Error('Вставка слишком большая: максимум 1 000 000 символов.');
 const template=owner.createElement('template');template.innerHTML=html;
 const root=template.content.querySelector('table[data-tessera-table="1"]');if(!root)return undefined;
 const stack:{node:Node;depth:number}[]=[{node:root,depth:0}];
 while(stack.length){const{node,depth}=stack.pop()!;if(depth>100)throw Error('Вставка слишком вложенная: максимум 100 уровней.');for(const child of node.childNodes)stack.push({node:child,depth:depth+1});}
 if(root.querySelector('script,style,iframe,object,embed,svg,math,img,video,audio'))throw Error('Неподдерживаемое содержимое HTML таблицы.');
 const tags:Record<string,readonly string[]>={table:['TABLE'],tableRow:['TR'],tableHeaderRow:['TR'],tableCell:['TD','TH'],paragraph:['P'],heading:['H1','H2','H3','H4','H5','H6'],bulletList:['UL'],orderedList:['OL'],listItem:['LI'],text:['SPAN'],hardBreak:['BR']};
 const read=(element:Element):unknown=>{
  const type=element.getAttribute('data-tessera-node')??'';if(!tags[type]?.includes(element.tagName))throw Error('Некорректный узел HTML таблицы.');
  const result:Record<string,unknown>={type};
  const attrs=element.getAttribute('data-tessera-attrs');if(attrs!==null)result.attrs=JSON.parse(attrs) as unknown;
  if(type==='text'){
   result.text=element.textContent??'';const marks=element.getAttribute('data-tessera-marks');if(marks!==null)result.marks=JSON.parse(marks) as unknown;
  }else if(type!=='hardBreak'){
   const children:Element[]=[];
   for(const child of element.childNodes){
    if(child.nodeType===3){if(child.textContent?.trim())throw Error('Текст вне семантического узла таблицы.');continue;}
    if(child.nodeType!==1)continue;const el=child as Element;
    if(type==='table'&&['THEAD','TBODY','TFOOT'].includes(el.tagName))children.push(...el.children);else children.push(el);
   }
   result.content=children.map(read);
  }
  return result;
 };
 const doc=parseRichDocument({type:'doc',schema:1,content:[read(root)]}),table=doc.content[0];
 if(table?.type!=='table')throw Error('Некорректная таблица.');
 // Reuse the profile's allow-list and explicit loss validation at the boundary.
 richTableHTML(table);return table;
}
