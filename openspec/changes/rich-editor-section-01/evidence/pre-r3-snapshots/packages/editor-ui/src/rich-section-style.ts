import type {Editor} from '@tiptap/core';
import {TextSelection,type EditorState,type Transaction,type SelectionBookmark} from '@tiptap/pm/state';
import {closeHistory} from '@tiptap/pm/history';
import {headingFontSizes} from '@tessera-ts/domain';
import {sectionEditMeta} from './rich-section-extension.js';
export interface RowStyleContext {readonly available:boolean;readonly level:number;readonly reason:string;readonly position?:number;}
export function rowStyleContext(state:EditorState):RowStyleContext{
 const {$from,$to}=state.selection;
 if(!(state.selection instanceof TextSelection)||!$from.sameParent($to)||!['paragraph','heading','detailsSummary'].includes($from.parent.type.name))return{available:false,level:0,reason:'Выберите текст в одной строке'};
 return{available:true,level:typeof $from.parent.attrs.level==='number'?$from.parent.attrs.level:0,reason:'',position:$from.before()};
}
export function setRowStyle(state:EditorState,level:number,dispatch?:((tr:Transaction)=>void)):boolean{
 const context=rowStyleContext(state);if(!Number.isInteger(level)||level<0||level>6||!context.available||context.position===undefined)return false;
 if(context.level===level)return true;
 if(dispatch){const node=state.selection.$from.parent,attrs={...node.attrs};let type=node.type;
  if(node.type.name==='detailsSummary'){attrs.level=level||undefined;}else{
   type=state.schema.nodes[level?'heading':'paragraph']!;attrs.level=level||undefined;
   const style={...((attrs.style as Record<string,unknown>|null)??{})};delete style.fontSize;if(level)style.fontSize=headingFontSizes[level-1];attrs.style=Object.keys(style).length?style:undefined;
  }
  const {anchor,head}=state.selection;const tr=closeHistory(state.tr).setNodeMarkup(context.position,type,attrs).setMeta(sectionEditMeta,true);tr.setSelection(TextSelection.create(tr.doc,anchor,head));dispatch(tr.scrollIntoView());
 }return true;
}
/** The mounted editor is the editing-pass identity. Bookmarks map through every live transaction. */
export function captureRowStyleIntent(editor:Editor){
 let bookmark:SelectionBookmark=editor.state.selection.getBookmark();let valid=true;
 const blockUUID=editor.view.dom.getAttribute('data-block');
 const map=({transaction}:{transaction:Transaction})=>{bookmark=bookmark.map(transaction.mapping);if(transaction.selectionSet&&editor.isFocused)bookmark=editor.state.selection.getBookmark();};editor.on('transaction',map);
 return{apply(current:Editor,level:number):boolean{if(!valid||current!==editor||editor.isDestroyed||!editor.isEditable||blockUUID!==editor.view.dom.getAttribute('data-block'))return false;
  try{const selection=bookmark.resolve(editor.state.doc),state=editor.state.apply(editor.state.tr.setSelection(selection));return setRowStyle(state,level,tr=>{editor.view.dispatch(tr);editor.view.focus();});}catch{return false;}
 },release(){valid=false;editor.off('transaction',map);}};
}
