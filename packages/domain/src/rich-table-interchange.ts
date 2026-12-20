import {parseRichDocument,isSafeRichHref,markSchema,type RichMark} from './rich-document.js';
import type {RichTable} from './rich-table-content.js';
import {stableJson} from './transactions.js';

export interface RichTableLoss{readonly path:string;readonly reason:string;}
export interface RichTableSerialization{readonly format:'gfm'|'html';readonly text:string;readonly losses:readonly RichTableLoss[];}
type Node={type:string;attrs?:Record<string,unknown>;content?:Node[];text?:string;marks?:RichMark[]};
const escape=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll('\r','&#13;');
const metadata=(name:string,value:unknown)=>value===undefined?'':` data-tessera-${name}="${escape(JSON.stringify(value))}"`;
const cssValue=(value:unknown)=>typeof value==='string'&&/^[\p{L}\p{N} #(),.%'"_-]{1,128}$/u.test(value)?value:undefined;
function styles(attrs:Record<string,unknown>|undefined):string{
 const style=attrs?.style as Record<string,unknown>|undefined,parts:string[]=[];
 if(attrs?.align)parts.push(`text-align:${String(attrs.align)}`);
 for(const[key,property]of [['fontFamily','font-family'],['foreground','color'],['background','background-color']]as const){const value=cssValue(style?.[key]);if(value)parts.push(`${property}:${value}`);}
 const size=style?.fontSizeOverride??style?.fontSize;if(typeof size==='number')parts.push(`font-size:${size}px`);
 return parts.length?` style="${escape(parts.join(';'))}"`:'';
}
function markedHTML(node:Node):string{
 let text=escape(node.text??'');
 for(const mark of node.marks??[]){switch(mark.type){
  case'bold':text=`<strong>${text}</strong>`;break;
  case'italic':text=`<em>${text}</em>`;break;
  case'strike':text=`<s>${text}</s>`;break;
  case'code':text=`<code>${text}</code>`;break;
  case'link':if(isSafeRichHref(mark.attrs.href))text=`<a href="${escape(mark.attrs.href)}"${mark.attrs.title?` title="${escape(mark.attrs.title)}"`:''}>${text}</a>`;break;
  default:{let style='';if(mark.type==='fontSize')style=`font-size:${mark.attrs.value}px`;else if(mark.type==='fontFamily'){const value=cssValue(mark.attrs.value);if(value)style=`font-family:${value}`;}else{const value=cssValue(mark.attrs?.color);if(value)style=`${mark.type==='foreground'?'color':'background-color'}:${value}`;}text=`<span${style?` style="${escape(style)}"`:''}>${text}</span>`;}
 }}
 return `<span data-tessera-node="text"${metadata('marks',node.marks)}>${text}</span>`;
}
const keys:Record<string,readonly string[]>={table:['tesseraHeaderRows','tesseraHeaderColumns'],tableRow:[],tableHeaderRow:[],tableCell:['header','width','colwidth','colspan','rowspan'],paragraph:['align','style'],heading:['align','style'],bulletList:[],orderedList:['start','type'],listItem:[],hardBreak:[],text:[]};
function lossesOf(node:Node,path:string,losses:RichTableLoss[],depth=0):void{
 if(depth>100){losses.push({path,reason:'Превышена глубина профиля обмена (100).'});return;}
 const allowed=keys[node.type];if(!allowed){losses.push({path,reason:`Неподдерживаемый узел ${node.type}.`});return;}
 if(Object.keys(node).some(key=>!(node.type==='text'?['type','text','marks']:['type','attrs','content']).includes(key)))losses.push({path,reason:'Неподдерживаемые поля узла.'});
 if(node.type==='text'&&(typeof node.text!=='string'||node.marks?.some(mark=>{const parsed=markSchema.safeParse(mark);return!parsed.success||stableJson(parsed.data)!==stableJson(mark);})))losses.push({path,reason:'Некорректные текст или форматирование.'});
 if(node.type==='text'&&/[\u0000\u000b\u000c\ud800-\udfff]/u.test(node.text??''))losses.push({path,reason:'HTML не сохраняет эти управляющие символы или непарные суррогаты.'});
 const children:Record<string,readonly string[]>={table:['tableRow','tableHeaderRow'],tableRow:['tableCell'],tableHeaderRow:['tableCell'],tableCell:['paragraph','heading','bulletList','orderedList'],paragraph:['text','hardBreak'],heading:['text','hardBreak'],bulletList:['listItem'],orderedList:['listItem'],listItem:['paragraph','heading','bulletList','orderedList'],text:[],hardBreak:[]};
 if(node.content?.some(child=>!children[node.type]!.includes(child.type))) {
  // Preserve the precise descendant path in the loss report below.
  node.content.forEach((child,index)=>{if(keys[child.type]&&!children[node.type]!.includes(child.type))losses.push({path:`${path}/${index}`,reason:'Узел недопустим в этом контейнере.'});});
 }
 if(node.type==='orderedList'&&(node.attrs?.start!==undefined&&(!Number.isInteger(node.attrs.start)||Number(node.attrs.start)<1)||node.attrs?.type!==undefined&&node.attrs.type!==null&&!['1','a','A','i','I'].includes(String(node.attrs.type))))losses.push({path,reason:'Некорректные атрибуты нумерованного списка.'});
 if(['paragraph','heading'].includes(node.type)&&!parseRichDocumentSafe(node))losses.push({path,reason:'Некорректный абзац или заголовок.'});
 if(Object.keys(node.attrs??{}).some(key=>!allowed.includes(key)))losses.push({path,reason:'Неподдерживаемые атрибуты узла.'});
 node.content?.forEach((child,index)=>lossesOf(child,`${path}/${index}`,losses,depth+1));
}
function parseRichDocumentSafe(node:Node):boolean{try{parseRichDocument({type:'doc',schema:1,content:[node]});return true;}catch{return false;}}
function htmlNode(node:Node,headerRow=false):string{
 if(node.type==='text')return markedHTML(node);
 const header=node.type==='tableCell'&&(headerRow||node.attrs?.header===true);
 const level=Number((node.attrs?.style as Record<string,unknown>|undefined)?.fontSize??28);
 const tag=node.type==='heading'?`h${level>=28?1:level>=24?2:level>=20?3:level>=18?4:level>=16?5:6}`:({table:'table',tableRow:'tr',tableHeaderRow:'tr',tableCell:header?'th':'td',paragraph:'p',bulletList:'ul',orderedList:'ol',listItem:'li',hardBreak:'br'}[node.type]);
 if(!tag)return'';
 let attrs=` data-tessera-node="${node.type}"${metadata('attrs',node.attrs)}`;
 if(node.type==='table')attrs+=' data-tessera-table="1"';
 if(header)attrs+=` scope="${headerRow?'col':'row'}"`;
 if(node.type==='orderedList'&&typeof node.attrs?.start==='number')attrs+=` start="${node.attrs.start}"`;
 if(node.type==='tableCell'){
  for(const name of ['colspan','rowspan']as const)if(typeof node.attrs?.[name]==='number')attrs+=` ${name}="${node.attrs[name]}"`;
  const width=Array.isArray(node.attrs?.colwidth)?node.attrs.colwidth[0]:node.attrs?.width;if(typeof width==='number')attrs+=` style="width:${width}px"`;
 }else attrs+=styles(node.attrs);
 if(node.type==='hardBreak')return`<br${attrs}>`;
 return`<${tag}${attrs}>${(node.content??[]).map(child=>htmlNode(child,node.type==='tableHeaderRow')).join('')}</${tag}>`;
}
function simple(table:Node):boolean{
 if(table.content?.[0]?.type!=='tableHeaderRow'||table.attrs?.tesseraHeaderRows===false||table.attrs?.tesseraHeaderColumns===true)return false;
 const columns=table.content[0].content?.length??0;if(columns===0)return false;
 return(table.content??[]).every((row,index)=>row.type===(index===0?'tableHeaderRow':'tableRow')&&row.content?.length===columns&&(row.content??[]).every(cell=>{
  if(cell.attrs&&Object.entries(cell.attrs).some(([key,value])=>!(key==='header'&&value===false||['colspan','rowspan'].includes(key)&&value===1)))return false;
  const p=cell.content?.[0];if(cell.content?.length!==1||p?.type!=='paragraph'||Object.values(p.attrs??{}).some(value=>value!==null&&value!==undefined))return false;
  const runs=p.content??[];if(!runs.every(n=>n.type==='text'&&!/[\r\n\t]/.test(n.text??'')&&(n.marks??[]).every(mark=>['bold','italic','strike'].includes(mark.type))))return false;
  const text=runs.map(run=>run.text??'').join('');if(text!==text.trim()||/ {2}/.test(text))return false;
  // GFM trims cells and HTML parsing collapses whitespace. Mixed delimiter runs
  // also have context-dependent meaning; the rich profile preserves them exactly.
  if(runs.some(run=>run.marks?.length))return runs.length===1&&runs[0]!.marks?.length===1&&/^[\p{L}\p{N}](?:.*[\p{L}\p{N}])?$/u.test(text);
  return true;
 }));
}
function markdownText(node:Node):string{
 let text=(node.text??'').replace(/([\\|`*_~[\]<>&:@.])/g,'\\$1');
 for(const mark of node.marks??[]){const token=mark.type==='bold'?'**':mark.type==='italic'?'*':'~~';text=token+text+token;}return text;
}
/** A narrow, explicit table profile. Unsupported nodes produce a loss report, never a partial export. */
export function serializeRichTable(table:RichTable):RichTableSerialization{
 parseRichDocument({type:'doc',schema:1,content:[table]});
 const node=table as unknown as Node,losses:RichTableLoss[]=[];lossesOf(node,'table',losses);
 if(losses.length)return{format:'html',text:'',losses};
 if(simple(node)){
  const lines=node.content!.map(row=>`| ${row.content!.map(cell=>(cell.content![0]!.content??[]).map(markdownText).join('')).join(' | ')} |`);
  lines.splice(1,0,`| ${node.content![0]!.content!.map(()=>'---').join(' | ')} |`);return{format:'gfm',text:lines.join('\n'),losses};
 }
 return{format:'html',text:htmlNode(node),losses};
}
export function richTableMarkdown(table:RichTable):string{
 const result=serializeRichTable(table);if(result.losses.length)throw Error(`Невозможно экспортировать таблицу без потерь: ${result.losses.map(loss=>`${loss.path}: ${loss.reason}`).join('; ')}`);return result.text;
}
export function richTableHTML(table:RichTable):string{
 const result=serializeRichTable(table);if(result.losses.length)throw Error(`Невозможно скопировать таблицу без потерь: ${result.losses.map(loss=>`${loss.path}: ${loss.reason}`).join('; ')}`);return htmlNode(table as unknown as Node);
}
