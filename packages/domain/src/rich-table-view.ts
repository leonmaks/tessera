import {z} from 'zod';
import {parseRichDocument,blockNodeSchema,type RichDocument} from './rich-document.js';
import {richTableEditingStatus,RICH_TABLE_LIMITS,type RichTable} from './rich-table-content.js';

export type RichTableKeyMode='text'|'number'|'date';
export type RichTableSortDirection='asc'|'desc';
export const richTableFilterSchema=z.strictObject({column:z.number().int().min(0).max(49),mode:z.enum(['text','number','date']),operator:z.enum(['contains','equals','empty','notEmpty','lt','gt','before','after']),value:z.string().max(1000)});
export const richTableViewSchema=z.strictObject({filters:z.array(richTableFilterSchema).max(10),hiddenRows:z.array(z.number().int().min(0).max(99)).max(100),hiddenColumns:z.array(z.number().int().min(0).max(49)).max(50),pinTop:z.boolean(),pinLeft:z.boolean()});
export type RichTableFilter=z.infer<typeof richTableFilterSchema>;
export type RichTableViewState=z.infer<typeof richTableViewSchema>;
export function createRichTableView():RichTableViewState{return{filters:[],hiddenRows:[],hiddenColumns:[],pinTop:false,pinLeft:false};}
const object=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const fail=(message:string):never=>{throw Error(message);};
const key=(value:string)=>value.normalize('NFC').trim();
const collator=new Intl.Collator('ru-RU',{usage:'sort',sensitivity:'base',numeric:false});
const immutableTrees=new WeakSet<object>(),supportedImmutableTables=new WeakSet<object>();
function deeplyFrozen(value:unknown,seen=new WeakSet<object>()):boolean{
 if(typeof value==='function')return false;if(value===null||typeof value!=='object')return true;if(immutableTrees.has(value))return true;if(!Object.isFrozen(value)||seen.has(value))return false;
 const prototype=Object.getPrototypeOf(value);if(!Array.isArray(value)&&prototype!==Object.prototype&&prototype!==null||Object.values(Object.getOwnPropertyDescriptors(value)).some(d=>!('value'in d)))return false;seen.add(value);
 if(!Object.values(value).every(child=>deeplyFrozen(child,seen)))return false;seen.delete(value);immutableTrees.add(value);return true;
}
export function richTableHeaderModes(table:RichTable):{top:boolean;left:boolean}{
 const top=typeof table.attrs?.tesseraHeaderRows==='boolean'?table.attrs.tesseraHeaderRows:table.content[0]?.type==='tableHeaderRow',data=table.content.slice(top?1:0);
 return{top,left:typeof table.attrs?.tesseraHeaderColumns==='boolean'?table.attrs.tesseraHeaderColumns:data.length>0&&data.every(r=>r.content[0]?.attrs?.header===true)};
}
function editableNode(value:unknown,depth=0):boolean{
 if(!object(value)||depth>40||typeof value.type!=='string')return false;
 if(value.type==='paragraph'||value.type==='heading'){
  // Direct cells were strictly validated by the enclosing document parse. Lists
  // are opaque in that codec, so their text blocks require the same strict schema.
  return Array.isArray(value.content)&&value.content.every(v=>object(v)&&['text','hardBreak'].includes(String(v.type)))&&(depth===0||blockNodeSchema.safeParse(value).success);
 }
 if(!['bulletList','orderedList','listItem'].includes(value.type)||Object.keys(value).some(k=>!['type','attrs','content'].includes(k))||!Array.isArray(value.content)||!value.content.length)return false;
 if(object(value.attrs)&&Object.keys(value.attrs).some(k=>value.type!=='orderedList'||!['start','type'].includes(k)))return false;
 if(value.type==='orderedList'&&object(value.attrs)&&(value.attrs.start!==undefined&&(!Number.isSafeInteger(value.attrs.start)||Number(value.attrs.start)<1)||value.attrs.type!==undefined&&!['1','a','A','i','I',null].includes(value.attrs.type as string|null)))return false;
 if(value.type==='listItem')return object(value.content[0])&&value.content[0].type==='paragraph'&&value.content.every(v=>editableNode(v,depth+1));
 return depth<RICH_TABLE_LIMITS.listDepth*2&&value.content.every(v=>object(v)&&v.type==='listItem'&&editableNode(v,depth+1));
}
export function assertRichTableViewSupported(value:unknown):asserts value is RichTable{
 if(object(value)&&supportedImmutableTables.has(value))return;
 const status=richTableEditingStatus(value);
 if(!status.rectangular||!status.withinAuthoringLimits||status.hasSpans||status.hasOpaque||!object(value)||!Array.isArray(value.content))fail('Личный вид и сортировка недоступны для этой сохранённой таблицы: объединения, неизвестное содержимое или превышение лимитов.');
 try{const parsed=parseRichDocument({type:'doc',schema:1,content:[value]}).content[0];if(parsed?.type!=='table'||!parsed.content.every(r=>r.content.every(c=>c.content.every(v=>editableNode(v)))))fail('Содержимое вне редактируемого подмножества таблицы.');}catch{fail('Содержимое вне редактируемого подмножества таблицы.');}
 if(object(value)&&deeplyFrozen(value))supportedImmutableTables.add(value);
}
/** Semantic boundaries are retained; presentation marks never become sort keys. */
export function richTableCellText(value:unknown):string{
 const visit=(node:unknown):string=>{if(!object(node))return'';if(node.type==='text')return typeof node.text==='string'?node.text:'';if(node.type==='hardBreak')return'\n';const children=Array.isArray(node.content)?node.content:[];return children.map(visit).join(['paragraph','heading'].includes(String(node.type))?'':'\n');};
 return visit(value);
}
interface Decimal{negative:boolean;integer:string;fraction:string;}
function decimal(value:string):Decimal{
 if(!/^[+-]?\d+(?:\.\d+)?$/.test(value))return fail('Ожидается полное число с десятичной точкой без разделителей и экспоненты.');
 const negative=value[0]==='-',unsigned=value.replace(/^[+-]/,''),[a,b='']=unsigned.split('.'),integer=a!.replace(/^0+(?=\d)/,''),fraction=b.replace(/0+$/,'');
 return{negative:negative&&(integer!=='0'||fraction!==''),integer,fraction};
}
function date(value:string):string{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return fail('Ожидается дата YYYY-MM-DD.');
 const y=Number(value.slice(0,4)),m=Number(value.slice(5,7)),d=Number(value.slice(8)),leap=y%4===0&&(y%100!==0||y%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 if(y<1||m<1||m>12||d<1||d>days[m-1]!)return fail('Некорректная календарная дата.');return value;
}
function compareNonempty(a:string,b:string,mode:RichTableKeyMode):number{
 if(mode==='text')return collator.compare(a,b);
 if(mode==='date'){date(a);date(b);return a<b?-1:a>b?1:0;}
 const x=decimal(a),y=decimal(b);if(x.negative!==y.negative)return x.negative?-1:1;
 const length=Math.max(x.fraction.length,y.fraction.length),xf=x.fraction.padEnd(length,'0'),yf=y.fraction.padEnd(length,'0'),comparison=x.integer.length!==y.integer.length?Math.sign(x.integer.length-y.integer.length):x.integer!==y.integer?(x.integer<y.integer?-1:1):xf===yf?0:xf<yf?-1:1;
 return comparison===0?0:x.negative?-comparison:comparison;
}
export function compareRichTableKeys(a:string,b:string,mode:RichTableKeyMode,direction:RichTableSortDirection):number{
 const x=key(a),y=key(b);if(!x||!y)return x? -1:y?1:0;const comparison=compareNonempty(x,y,mode);return comparison===0?0:direction==='desc'?-comparison:comparison;
}
export function sortRichTable(table:RichTable,column:number,mode:RichTableKeyMode,direction:RichTableSortDirection):{table:RichTable;permutation:number[];changed:boolean}{
 assertRichTableViewSupported(table);if(!Number.isSafeInteger(column)||column<0||column>=table.content[0]!.content.length||!['text','number','date'].includes(mode)||!['asc','desc'].includes(direction))return fail('Некорректный столбец или режим сортировки.');
 const start=richTableHeaderModes(table).top?1:0,keys=table.content.map(row=>key(richTableCellText(row.content[column])));
 keys.forEach((value,row)=>{if(row<start||!value)return;try{if(mode==='number')decimal(value);if(mode==='date')date(value);}catch(error){fail(`Ошибка в ячейке: строка ${row+1}, столбец ${column+1}. ${error instanceof Error?error.message:''}`);}});
 const data=table.content.map((_,i)=>i).slice(start).sort((a,b)=>compareRichTableKeys(keys[a]!,keys[b]!,mode,direction)||a-b),permutation=[...(start?[0]:[]),...data],changed=permutation.some((old,index)=>old!==index);
 const sorted=changed?{...table,content:permutation.map(i=>table.content[i]!)}:table;
 // A pure permutation of a proven deeply immutable table retains its proof.
 // Mutable external inputs always take the complete runtime validation path.
 if(changed&&supportedImmutableTables.has(table)){Object.freeze(sorted.content);Object.freeze(sorted);immutableTrees.add(sorted.content);immutableTrees.add(sorted);supportedImmutableTables.add(sorted);}
 return{table:sorted,permutation,changed};
}
function validateCondition(condition:RichTableFilter):void{
 if(['empty','notEmpty'].includes(condition.operator))return;
 const valid=condition.mode==='text'?['contains','equals']:condition.mode==='number'?['equals','lt','gt']:['equals','before','after'];
 if(!valid.includes(condition.operator))fail('Оператор не соответствует типу фильтра.');
 if(condition.mode==='number')decimal(key(condition.value));if(condition.mode==='date')date(key(condition.value));
}
export function validateRichTableView(table:RichTable,value:unknown):RichTableViewState{
 assertRichTableViewSupported(table);const parsed=richTableViewSchema.safeParse(value);if(!parsed.success)return fail('Некорректный личный вид: максимум 10 условий и 1000 символов значения.');const v=parsed.data,{top,left}=richTableHeaderModes(table),rows=table.content.length,columns=table.content[0]!.content.length;
 if(new Set(v.hiddenRows).size!==v.hiddenRows.length||new Set(v.hiddenColumns).size!==v.hiddenColumns.length||v.hiddenRows.some(i=>i>=rows)||v.hiddenColumns.some(i=>i>=columns)||v.filters.some(f=>f.column>=columns))fail('Координаты личного вида не соответствуют таблице.');
 if(top&&v.hiddenRows.includes(0)||left&&v.hiddenColumns.includes(0))fail('Строку или столбец заголовков скрыть нельзя.');if(v.hiddenColumns.length===columns)fail('Нельзя скрыть последний видимый столбец.');
 if(v.pinTop&&!top||v.pinLeft&&!left)fail('Закрепление недоступно: соответствующий заголовок отсутствует.');v.filters.forEach(validateCondition);return v;
}
function matches(text:string,filter:RichTableFilter):boolean{
 const value=key(text);if(filter.operator==='empty')return value==='';if(filter.operator==='notEmpty')return value!=='';
 if(filter.mode==='text'){const a=value.toLocaleLowerCase('ru-RU'),b=key(filter.value).toLocaleLowerCase('ru-RU');return filter.operator==='equals'?a===b:a.includes(b);}
 if(!value)return false;try{const cmp=compareNonempty(value,key(filter.value),filter.mode);return filter.operator==='equals'?cmp===0:['lt','before'].includes(filter.operator)?cmp<0:cmp>0;}catch{return false;}
}
export function applyRichTableView(table:RichTable,value:RichTableViewState,activeRow?:number):{rows:number[];columns:number[];matched:number;total:number;manualHidden:number;keptActive:boolean}{
 const v=validateRichTableView(table,value),top=richTableHeaderModes(table).top,rows:number[]=[],columns=table.content[0]!.content.map((_,i)=>i).filter(i=>!v.hiddenColumns.includes(i));let matched=0,keptActive=false;
 table.content.forEach((row,i)=>{if(top&&i===0){rows.push(i);return;}const match=v.filters.every(f=>matches(richTableCellText(row.content[f.column]),f));if(match)matched++;if(!v.hiddenRows.includes(i)&&(match||i===activeRow)){rows.push(i);if(!match)keptActive=true;}});
 return{rows,columns,matched,total:table.content.length-(top?1:0),manualHidden:v.hiddenRows.length,keptActive};
}
/** Maps contain the old index at each new index; undefined denotes insertion. */
export function remapRichTableView(v:RichTableViewState,rows:readonly(number|undefined)[],columns:readonly(number|undefined)[]):RichTableViewState{
 const unique=(m:readonly(number|undefined)[])=>{const old=m.filter((i):i is number=>i!==undefined);return old.every(i=>Number.isSafeInteger(i)&&i>=0)&&new Set(old).size===old.length;};if(!unique(rows)||!unique(columns))fail('Некорректная перестановка координат.');
 return{...v,hiddenRows:rows.flatMap((old,i)=>old!==undefined&&v.hiddenRows.includes(old)?[i]:[]),hiddenColumns:columns.flatMap((old,i)=>old!==undefined&&v.hiddenColumns.includes(old)?[i]:[]),filters:v.filters.flatMap(f=>{const column=columns.indexOf(f.column);return column<0?[]:[{...f,column}];})};
}
export interface RichTableRectangle{readonly top:number;readonly bottom:number;readonly left:number;readonly right:number;}
export function rangeCrossesOmittedCells(table:RichTable,v:RichTableViewState,range:RichTableRectangle,activeRow?:number):boolean{
 const visible=applyRichTableView(table,v,activeRow);if(!Object.values(range).every(n=>Number.isSafeInteger(n)&&n>=0)||range.bottom<range.top||range.right<range.left||range.bottom>=table.content.length||range.right>=table.content[0]!.content.length)fail('Некорректный диапазон ячеек.');
 for(let i=range.top;i<=range.bottom;i++)if(!visible.rows.includes(i))return true;for(let i=range.left;i<=range.right;i++)if(!visible.columns.includes(i))return true;return false;
}
export function visibleRichTable(table:RichTable,v:RichTableViewState,activeRow?:number):RichTable{
 const visible=applyRichTableView(table,v,activeRow);if(visible.rows.length<=(richTableHeaderModes(table).top?1:0))return fail('Нет видимых строк данных для копирования.');
 return{...table,content:visible.rows.map(i=>({...table.content[i]!,content:visible.columns.map(c=>table.content[i]!.content[c]!)}))};
}

export function richDocumentTable(doc:RichDocument,index:number):RichTable|undefined{const node=doc.content[index];return node?.type==='table'?node:undefined;}
