import {Extension,type Editor} from '@tiptap/core';
import {DOMParser as PMDOMParser,Fragment,Slice,type Schema,type Node as PMNode} from '@tiptap/pm/model';
import {Plugin,PluginKey} from '@tiptap/pm/state';
import {closeHistory} from '@tiptap/pm/history';
import {TableMap} from '@tiptap/pm/tables';
import {Marked} from 'marked';
import {isSafeRichHref,parseRichDocument,assertRichTableProjection,hasRichTableContent} from '@tessera-ts/domain';
import {tableEditMeta} from './rich-table-extension.js';
import {editorDocumentToCanonical,canonicalDocumentToEditor,importRichTableHTML,assertRichTableProfilePaste} from './rich-document-adapter.js';

const pasteUndo=new PluginKey<boolean>('tesseraArticlePaste');
const markdown=new Marked({gfm:true,async:false});
const tags=new Set('P DIV BR STRONG B EM I S DEL CODE PRE BLOCKQUOTE UL OL LI H1 H2 H3 H4 H5 H6 TABLE THEAD TBODY TFOOT TR TH TD A HR'.split(' '));
function validateTablePaste(node:PMNode,inTable=false,listDepth=0):void{
 const table=node.type.name==='table';if(table){if(inTable)throw Error('Вложенные таблицы недоступны на этом этапе.');const map=TableMap.get(node),columns=map.width;let rows=node.childCount;node.forEach((row,_offset,index)=>row.forEach(cell=>{rows=Math.max(rows,index+Number(cell.attrs.rowspan??1));}));if(rows>100||columns>50||rows*columns>5000)throw Error('Максимум 100 строк, 50 столбцов и 5000 логических ячеек.');if(map.problems?.some(problem=>['missing','collision','overlong_rowspan'].includes(problem.type)))throw Error('Для вставки требуется прямоугольная таблица с корректными объединениями.');}
 const inside=inTable||table,depth=inside&&['bulletList','orderedList'].includes(node.type.name)?listDepth+1:listDepth;if(depth>8)throw Error('Максимальная вложенность списка в таблице: 8 уровней.');
 node.forEach(child=>validateTablePaste(child,inside,depth));
}
/** Parse into an inert template; only allow-listed structural markup reaches ProseMirror. */
export function articleClipboardSlice(schema:Schema,html:string,text:string,literal=false):Slice {
 const input=!literal&&html?html:text;
 if(input.length>1_000_000)throw Error('Вставка слишком большая: максимум 1 000 000 символов.');
 if(literal){const lines=text.replace(/\r\n?/g,'\n').split('\n');const nodes=lines.flatMap((line,i)=>[...(i?[schema.nodes.hardBreak!.create()]:[]),...(line?[schema.text(line)]:[])]);return new Slice(Fragment.from(schema.nodes.paragraph!.create(null,nodes)),1,1);}
 if(html){const table=importRichTableHTML(document,html);if(table){assertRichTableProfilePaste(table);const native=schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[table]}));native.check();validateTablePaste(native);return new Slice(native.content,0,0);}}
 const template=document.createElement('template');
 template.innerHTML=html||markdown.parse(text,{async:false});
 const stack:{node:Node;depth:number}[]=[{node:template.content,depth:0}];
 while(stack.length){const current=stack.pop()!;if(current.depth>100)throw Error('Вставка слишком вложенная: максимум 100 уровней.');for(const child of current.node.childNodes)stack.push({node:child,depth:current.depth+1});}
 const elements=[...template.content.querySelectorAll('*')];
 for(const element of elements){
  if(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','LINK','META','BASE','SVG','MATH','VIDEO','AUDIO'].includes(element.tagName)){element.remove();continue;}
  if(!tags.has(element.tagName)){element.replaceWith(...element.childNodes);continue;}
  for(const attr of [...element.attributes]){
   const name=attr.name.toLowerCase(),keep=element.tagName==='A'&&(name==='href'&&isSafeRichHref(attr.value)||name==='title')||['TD','TH'].includes(element.tagName)&&(['colspan','rowspan','colwidth','align'].includes(name)||name==='scope'&&['row','col'].includes(attr.value))||element.tagName==='OL'&&name==='start';
   if(!keep)element.removeAttribute(attr.name);
  }
 }
 const blocks=new Set('P DIV PRE BLOCKQUOTE UL OL LI H1 H2 H3 H4 H5 H6 TABLE THEAD TBODY TFOOT TR HR'.split(' '));
 for(const container of [template.content,...template.content.querySelectorAll('div,blockquote,ul,ol,table,thead,tbody,tfoot,tr')]){
  for(const child of [...container.childNodes]){
   if(child.nodeType!==3||child.textContent?.trim())continue;
   const before=child.previousSibling,after=child.nextSibling;
   if(before instanceof Element&&blocks.has(before.tagName)||after instanceof Element&&blocks.has(after.tagName))child.remove();
  }
 }
 const slice=PMDOMParser.fromSchema(schema).parseSlice(template.content);
 slice.content.forEach(node=>validateTablePaste(node));
 // Paragraph edges merge into the user's selection; structural edges must remain whole nodes.
 return new Slice(slice.content,slice.content.firstChild?.type.name==='paragraph'?Math.min(1,slice.openStart):0,slice.content.lastChild?.type.name==='paragraph'?Math.min(1,slice.openEnd):0);
}
/** A synchronous editor-local offer before the application consumes structural CtrlZ. */
export function undoImmediateArticlePaste(editor:Editor):boolean { return pasteUndo.getState(editor.state)===true&&editor.commands.undo(); }
export function articlePasteExtension(onError:(message:string)=>void):Extension {
 return Extension.create({name:'tesseraArticlePaste',addProseMirrorPlugins(){let literal=false;return[new Plugin<boolean>({key:pasteUndo,state:{init:()=>false,apply:(tr,ready)=>tr.docChanged?tr.getMeta(pasteUndo)===true:ready},props:{
  handleKeyDown:(_view,event)=>{literal=(event.ctrlKey||event.metaKey)&&event.shiftKey&&event.code==='KeyV';return false;},
  handleDOMEvents:{paste:(view,event)=>{
   const clipboard=event.clipboardData;if(!clipboard)return false;event.preventDefault();const plain=literal;literal=false;
   try{
    const slice=articleClipboardSlice(view.state.schema,clipboard.getData('text/html'),clipboard.getData('text/plain'),plain);
    if(slice.content.size===0){onError('');return true;}
    const tr=closeHistory(view.state.tr).replaceSelection(slice).setMeta(pasteUndo,true);tr.doc.check();validateTablePaste(tr.doc);const canonical=parseRichDocument(editorDocumentToCanonical(tr.doc.toJSON()));assertRichTableProjection(canonical);if(hasRichTableContent(canonical))tr.setMeta(tableEditMeta,true);
    view.dispatch(tr.scrollIntoView());view.dispatch(closeHistory(view.state.tr));onError('');
   }catch(error){onError(error instanceof Error?error.message:'Не удалось вставить статью. Исходный текст не изменён.');}
   return true;
  }},
 }} )];}});
}
