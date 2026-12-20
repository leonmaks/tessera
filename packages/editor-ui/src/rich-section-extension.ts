import {Extension,Node as TiptapNode} from '@tiptap/core';
import {Details,DetailsSummary,DetailsContent} from '@tiptap/extension-details';
import {Fragment,type Node as PMNode} from '@tiptap/pm/model';
import {Plugin,PluginKey,TextSelection,type Command,type EditorState,type Transaction} from '@tiptap/pm/state';
import {closeHistory} from '@tiptap/pm/history';
import {parseRichDocument,editorDocumentToCanonical,headingFontSizes} from '@tessera-ts/domain';
import {articleClipboardSlice} from './article-paste.js';
import {typographyHTMLAttributes} from './rich-typography-attributes.js';
import {consumeTableRowPermutation} from './rich-document-validation.js';

const openKey=new PluginKey<ReadonlyMap<number,boolean>>('richSectionDisclosure');
export const sectionEditMeta='tesseraRichSectionEdit';
export const sectionEditHistoryKey=new PluginKey<boolean>('richSectionEditHistory');
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const editableInline=(value:unknown):boolean=>record(value)&&(value.type==='hardBreak'||value.type==='text'&&(!Array.isArray(value.marks)||value.marks.every(m=>record(m)&&['bold','italic','strike','code','link','fontFamily','fontSize','foreground','background','highlight'].includes(String(m.type)))));
function editableSection(value:Record<string,unknown>):boolean{
 const parts=value.content;if(!Array.isArray(parts)||parts.length!==2)return false;
 const [title,body]=parts;return record(title)&&title.type==='detailsSummary'&&Array.isArray(title.content)&&title.content.every(editableInline)&&record(body)&&body.type==='detailsContent'&&Array.isArray(body.content)&&body.content.length>0&&body.content.every(n=>record(n)&&(n.type==='details'?editableSection(n):['paragraph','heading'].includes(String(n.type))&&Array.isArray(n.content)&&n.content.every(editableInline)));
}
/** Unsafe legacy sections stay readable atomic nodes and retain the exact original subtree. */
export function sectionDocumentForEditor(value:unknown):unknown{
 if(!record(value))return value;
 if(value.type==='columns'||value.type==='details'&&!editableSection(value))return{type:'sectionFallback',attrs:{original:value}};
 const out={...value};if(Array.isArray(value.content))out.content=value.content.map(sectionDocumentForEditor);
 return out;
}
/** Strip view-only attributes and restore legacy payloads before the existing semantic save boundary. */
export function sectionDocumentFromEditor(value:unknown):unknown{
 if(!record(value))return value;
 if(value.type==='sectionFallback'&&record(value.attrs))return value.attrs.original;
 const out={...value};if(Array.isArray(value.content))out.content=value.content.map(sectionDocumentFromEditor);
 // The pending preview sees this before the worker applies canonical defaults.
 else if(value.type==='detailsSummary'&&value.content===undefined)out.content=[];
 if(record(value.attrs)&&['details','detailsSummary','paragraph','heading'].includes(String(value.type))){
  const {sectionAttrsPresent,...raw}=value.attrs;const attrs=Object.fromEntries(Object.entries(raw).filter(([,v])=>v!==null&&v!==undefined));
  if(Object.keys(attrs).length||sectionAttrsPresent===true)out.attrs=attrs;else delete out.attrs;
 }
 return out;
}
export function sectionAtSelection(state:EditorState):{node:PMNode;position:number}|undefined{
 const {$from,$to}=state.selection;for(let depth=$from.depth;depth>0;depth--)if($from.node(depth).type.name==='details'){
  const position=$from.before(depth);if($to.pos<position+$from.node(depth).nodeSize)return{node:$from.node(depth),position};
 }return undefined;
}
const isSectionRow=(node:PMNode)=>node.type.name==='paragraph'||node.type.name==='heading';
export function sectionInsertionReason(state:EditorState):string{
 const {selection}=state,{$from,$to}=selection;
 const unsupported='Установите курсор в абзаце или заголовке на верхнем уровне либо в теле секции';
 const crossing='Выделение должно содержать только абзацы и заголовки одного блока или тела секции';
 if(!(selection instanceof TextSelection)||!isSectionRow($from.parent)||!isSectionRow($to.parent))return unsupported;
 for(let depth=1;depth<$from.depth;depth+=2){
  if($from.node(depth).type.name!=='details'||$from.node(depth+1).type.name!=='detailsContent')return unsupported;
 }
 const parentDepth=$from.depth-1;
 if($to.depth!==$from.depth||$from.start(parentDepth)!==$to.start(parentDepth))return crossing;
 const parent=$from.node(parentDepth);
 for(let index=$from.index(parentDepth);index<=$to.index(parentDepth);index++){
  if(!isSectionRow(parent.child(index)))return crossing;
 }
 return'';
}
export const insertRichSection:Command=(state,dispatch)=>{
 if(sectionInsertionReason(state))return false;
 if(dispatch){
  const {$from,$to,empty}=state.selection,{schema}=state;
  const parentDepth=$from.depth-1,parent=$from.node(parentDepth);
  const first=$from.index(parentDepth),last=$to.index(parentDepth);
  const body:PMNode[]=[];
  if(!empty){
   for(let index=first;index<=last;index++){
    const row=parent.child(index);
    const from=index===first?$from.parentOffset:0,to=index===last?$to.parentOffset:row.content.size;
    if(from<to||(index>first&&index<last))body.push(row.cut(from,to));
   }
  }
  if(body.length===0)body.push(schema.nodes.paragraph!.create());
  const section=schema.nodes.details!.create(null,[schema.nodes.detailsSummary!.create(),schema.nodes.detailsContent!.create(null,body)]);
  const start=$from.before(),end=$to.after();
  const left=$from.parentOffset>0?$from.parent.cut(0,$from.parentOffset):undefined;
  const right=$to.parent.cut($to.parentOffset);
  const rows=left?[left,section]:[section];
  if(right.content.size>0||(empty&&parentDepth>0))rows.push(right);
  else if(end===state.doc.content.size)rows.push(schema.nodes.paragraph!.create());

  const pos=start+(left?.nodeSize??0);
  const tr=closeHistory(state.tr).replaceWith(start,end,Fragment.fromArray(rows));
  tr.setMeta(openKey,{openAt:pos}).setMeta(sectionEditMeta,true);
  tr.setSelection(TextSelection.create(tr.doc,pos+2));
  dispatch(tr.scrollIntoView());
 }return true;
};
export const unwrapRichSection:Command=(state,dispatch)=>{
 const section=sectionAtSelection(state);if(!section)return false;
 if(dispatch){const title=section.node.child(0),body=section.node.child(1),level=title.attrs.level as number|null;
  const titleStyle=record(title.attrs.style)?title.attrs.style:{};const rows:PMNode[]=[];if(title.content.size)rows.push(state.schema.nodes[level?'heading':'paragraph']!.create(level?{level,style:{...titleStyle,fontSize:headingFontSizes[level-1]}}:Object.keys(titleStyle).length?{style:titleStyle}:null,title.content));
  const bodyStart=section.position+(rows[0]?.nodeSize??0);let caret:number|undefined;
  body.descendants((node,position)=>{if(caret===undefined&&node.isText)caret=bodyStart+position;});
  body.forEach(n=>rows.push(n));const tr=closeHistory(state.tr).replaceWith(section.position,section.position+section.node.nodeSize,Fragment.fromArray(rows)).setMeta(sectionEditMeta,true);tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(caret??section.position+1,tr.doc.content.size))));dispatch(tr.scrollIntoView());
 }return true;
};
/** Match the reader's direct section ordinals, including legacy fallback slots. */
function forEachSectionPath(doc: PMNode, onSection: (pos: number, path: string) => void): void {
 const visit = (parent: PMNode, contentStart: number, prefix: string) => {
  let index = 0;
  parent.forEach((node, offset) => {
   if (node.type.name === 'sectionFallback') {
    const original: unknown = node.attrs.original;
    if (record(original) && original.type === 'details') index++;
    return;
   }
   if (node.type.name !== 'details') return;
   const pos = contentStart + offset;
   const path = prefix + index++;
   onSection(pos, path);
   const summary = node.child(0);
   visit(node.child(1), pos + summary.nodeSize + 2, path + '.');
  });
 };
 visit(doc, 0, '');
}

export type RichEmptyRowCaret = {
 readonly sectionPath: string;
 readonly row: number | 'summary';
 readonly offset: number;
};

/** Resolve a reader's local row address without collapsing adjacent textblocks into one offset. */
export function emptyRowCaretToPosition(doc: PMNode, caret: RichEmptyRowCaret): number | undefined {
 const { sectionPath, row, offset } = caret;
 if (!Number.isInteger(offset) || offset < 0) return undefined;
 const emptyPosition = (node: PMNode, start: number) => {
  if (offset > node.content.size) return undefined;
  if (offset > 0 && node.childBefore(offset).node?.type.name !== 'hardBreak') return undefined;
  if (offset < node.content.size && node.childAfter(offset).node?.type.name !== 'hardBreak') return undefined;
  return start + offset;
 };
 const directRow = (parent: PMNode, contentStart: number, ordinal: number) => {
  let index = 0;
  let position: number | undefined;
  parent.forEach((node, childOffset) => {
   if ((node.type.name === 'paragraph' || node.type.name === 'heading') && index++ === ordinal) {
    position = emptyPosition(node, contentStart + childOffset + 1);
   }
  });
  return position;
 };
 if (sectionPath === '') return row === 'summary' ? undefined : directRow(doc, 0, row);
 let position: number | undefined;
 forEachSectionPath(doc, (pos, path) => {
  if (path !== sectionPath) return;
  const section = doc.nodeAt(pos);
  if (!section) return;
  const title = section.child(0);
  position = row === 'summary' ? emptyPosition(title, pos + 2) :
   directRow(section.child(1), pos + title.nodeSize + 2, row);
 });
 return position;
}

function initialDisclosure(doc: PMNode, reading?: ReadonlyMap<string, boolean>): ReadonlyMap<number, boolean> {
 const open = new Map<number, boolean>();
 doc.descendants((node, pos) => {
  if (node.type.name === 'details') open.set(pos, node.attrs.open === true);
 });
 if (reading?.size) forEachSectionPath(doc, (pos, path) => {
  const local = reading.get(path);
  if (local !== undefined) open.set(pos, local);
 });
 return open;
}

export function editorSectionDisclosure(state: EditorState): ReadonlyMap<string, boolean> {
 const open = openKey.getState(state);
 const flags = new Map<string, boolean>();
 if (open?.size) forEachSectionPath(state.doc, (pos, path) => {
  const local = open.get(pos);
  if (local !== undefined) flags.set(path, local);
 });
 return flags;
}

export function createRichSectionDocumentFilter(onError:(message:string)=>void): (transaction:Transaction)=>boolean{
 const validated=new WeakSet<PMNode>();
 const validate=(document:PMNode)=>parseRichDocument(editorDocumentToCanonical(sectionDocumentFromEditor(document.toJSON())));
 return transaction=>{if(!transaction.docChanged)return true;const base=consumeTableRowPermutation(transaction.doc);if(validated.has(transaction.doc))return true;
  if(base){if(validated.has(base)){validated.add(transaction.doc);return true;}try{validate(base);validated.add(base);validated.add(transaction.doc);return true;}catch{/* Preserve ordinary validation when an unseen base cannot establish validity. */}}
  try{validate(transaction.doc);validated.add(transaction.doc);return true;}catch{onError('Формат не поддерживается внутри секции. Исходный текст сохранён.');return false;}
 };
}
export function richSectionExtensions(onError:(message:string)=>void=()=>{}, readingDisclosure?: ReadonlyMap<string, boolean>, onToggle?: () => void){
 const observers=new Set<()=>void>();
 const details=Details.extend({
  addAttributes(){return{open:{default:undefined,rendered:false}};},
  addCommands(){return{setDetails:()=>({state,dispatch})=>insertRichSection(state,dispatch),unsetDetails:()=>({state,dispatch})=>unwrapRichSection(state,dispatch)};},
  addKeyboardShortcuts(){return{};},
  addNodeView(){return({editor,getPos,node})=>{
   const dom=document.createElement('div'),toggle=document.createElement('button'),content=document.createElement('div');dom.dataset.richSection='';toggle.type='button';toggle.contentEditable='false';toggle.className='rich-section-toggle';dom.append(toggle,content);
   let current=node;const update=()=>{const pos=getPos();const open=typeof pos==='number'?(openKey.getState(editor.state)?.get(pos)??current.attrs.open===true):false;dom.classList.toggle('is-open',open);toggle.setAttribute('aria-label',open?'Свернуть секцию':'Раскрыть секцию');toggle.setAttribute('aria-expanded',String(open));};observers.add(update);update();
   toggle.addEventListener('mousedown',e=>e.stopPropagation());
   toggle.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const pos=getPos();if(typeof pos!=='number')return;const open=toggle.getAttribute('aria-expanded')==='true';
    if(open){const body=content.querySelector('[data-type="detailsContent"]');const selection=document.getSelection();if(selection?.anchorNode&&body?.contains(selection.anchorNode)){editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc,pos+2)).setMeta('addToHistory',false));toggle.focus({preventScroll:true});}}
    editor.view.dispatch(editor.state.tr.setMeta(openKey,{toggleAt:pos}).setMeta('addToHistory',false));
    onToggle?.();
   });
   return{dom,contentDOM:content,update(next){if(next.type!==current.type)return false;current=next;update();return true;},stopEvent:e=>toggle.contains(e.target as globalThis.Node),ignoreMutation:m=>m.type!=='selection'&&(m.target===dom||toggle.contains(m.target)),destroy(){observers.delete(update);}};
  };}
 }).configure({persist:false});
 const summary=DetailsSummary.extend({content:'inline*',addAttributes(){return{level:{default:undefined,rendered:false},style:{default:undefined,rendered:false}};},renderHTML({node}){const attrs={'data-type':'detailsSummary','data-placeholder':'Заголовок секции'};return node.attrs.level?['div',attrs,[`h${node.attrs.level}`,typographyHTMLAttributes(node.attrs),0]]:['div',{...attrs,...typographyHTMLAttributes(node.attrs)},0];}});
 const body=DetailsContent.extend({content:'(paragraph | heading | details)+',addNodeView(){return null;},addKeyboardShortcuts(){return{};}});
 const fallback=TiptapNode.create({name:'sectionFallback',group:'block',atom:true,addAttributes(){return{original:{default:null,rendered:false}};},renderHTML(){return['div',{'data-section-fallback':'','contenteditable':'false'},'Секция доступна только для чтения'];},addNodeView(){return({node})=>{const dom=document.createElement('div');dom.dataset.sectionFallback='';dom.contentEditable='false';const text=document.createElement('div'),notice=document.createElement('p');const project=(v:unknown):string=>!record(v)?'':v.type==='text'?String(v.text??''):v.type==='hardBreak'?'\n':Array.isArray(v.content)?v.content.map(project).join('\n'):'';text.textContent=project(node.attrs.original);notice.textContent='Секция доступна только для чтения: её формат пока не поддерживает безопасное редактирование.';dom.append(text,notice);return{dom};};}});
 const guard=Extension.create({name:'richSectionGuards',priority:2000,
  addGlobalAttributes(){return[{types:['paragraph','heading'],attributes:{align:{default:undefined,rendered:false},style:{default:undefined,renderHTML:typographyHTMLAttributes}}}];},
  addKeyboardShortcuts(){const boundary=(direction:'start'|'end')=>()=>{const {selection}=this.editor.state;return!!sectionAtSelection(this.editor.state)&&selection.empty&&(direction==='start'?selection.$from.parentOffset===0:selection.$from.parentOffset===selection.$from.parent.content.size);};
   // Tiptap's stock hardBreak command rejects isolating parents; summary is intentionally isolating.
   const titleBreak=()=>{const {state,view}=this.editor;if(state.selection.$from.parent.type.name!=='detailsSummary')return false;const marks=state.storedMarks??state.selection.$from.marks();view.dispatch(state.tr.replaceSelectionWith(state.schema.nodes.hardBreak!.create()).ensureMarks(marks).scrollIntoView());return true;};
   return{Backspace:boundary('start'),Delete:boundary('end'),Enter:titleBreak,'Shift-Enter':titleBreak};},
  addProseMirrorPlugins(){return[new Plugin<ReadonlyMap<number,boolean>>({key:openKey,state:{init:(_,state)=>initialDisclosure(state.doc,readingDisclosure),apply:(tr,prior)=>{const mapped=new Map<number,boolean>();for(const[pos,open]of prior){const next=tr.mapping.mapResult(pos,1);if(!next.deleted&&tr.doc.nodeAt(next.pos)?.type.name==='details')mapped.set(next.pos,open);}tr.doc.descendants((n,p)=>{if(n.type.name==='details'&&!mapped.has(p))mapped.set(p,n.attrs.open===true);});const meta=tr.getMeta(openKey) as {openAt?:number;toggleAt?:number}|undefined;if(meta?.openAt!==undefined)mapped.set(meta.openAt,true);if(meta?.toggleAt!==undefined)mapped.set(meta.toggleAt,!mapped.get(meta.toggleAt));return mapped;}},view:()=>({update:()=>{for(const update of observers)update();}}),filterTransaction:createRichSectionDocumentFilter(onError),props:{handleDOMEvents:{paste:(view,event)=>{if(!sectionAtSelection(view.state)||!event.clipboardData)return false;try{const slice=articleClipboardSlice(view.state.schema,event.clipboardData.getData('text/html'),event.clipboardData.getData('text/plain'));let valid=true;slice.content.forEach(n=>{if(!['paragraph','heading','text','hardBreak'].includes(n.type.name))valid=false;});if(valid)return false;}catch{/* atomic rejection below */}event.preventDefault();onError('В секцию можно вставлять текст и заголовки. Исходный текст сохранён.');return true;}}}})];}
 });
 const history=Extension.create({name:'richSectionEditHistory',addProseMirrorPlugins(){return[new Plugin<boolean>({key:sectionEditHistoryKey,state:{init:()=>false,apply:(tr,ready)=>typeof tr.getMeta(sectionEditHistoryKey)==='boolean'?tr.getMeta(sectionEditHistoryKey) as boolean:tr.getMeta(sectionEditMeta)===true||ready}})];}});
 return[details,summary,body,fallback,guard,history];
}
