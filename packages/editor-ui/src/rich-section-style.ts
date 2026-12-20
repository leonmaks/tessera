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
 const override=state.selection.$from.parent.attrs.style?.fontSizeOverride;
 if(context.level===level&&override===undefined)return true;
 if(dispatch){const node=state.selection.$from.parent,attrs={...node.attrs};let type=node.type;
  if(node.type.name==='detailsSummary'){attrs.level=level||undefined;const style={...((attrs.style as Record<string,unknown>|null)??{})};delete style.fontSizeOverride;attrs.style=Object.keys(style).length?style:undefined;}else{
   type=state.schema.nodes[level?'heading':'paragraph']!;attrs.level=level||undefined;
   const style={...((attrs.style as Record<string,unknown>|null)??{})};delete style.fontSize;delete style.fontSizeOverride;if(level)style.fontSize=headingFontSizes[level-1];attrs.style=Object.keys(style).length?style:undefined;
  }
  const {anchor,head}=state.selection;const tr=closeHistory(state.tr).setNodeMarkup(context.position,type,attrs).setMeta(sectionEditMeta,true);tr.setSelection(TextSelection.create(tr.doc,anchor,head));dispatch(tr.scrollIntoView());
 }return true;
}
/** The mounted editor is the editing-pass identity. Bookmarks map through every live transaction. */
export function captureRowIntent<T>(editor:Editor,command:(state:EditorState,value:T,dispatch?:(tr:Transaction)=>void)=>boolean){
 let bookmark:SelectionBookmark=editor.state.selection.getBookmark();const initial=rowStyleContext(editor.state);let valid=initial.available;
 let targetFrom=(initial.position??0)+1,targetTo=(initial.position??0)+(initial.position===undefined?0:editor.state.doc.nodeAt(initial.position)!.nodeSize)-1;
 const blockUUID=editor.view.dom.getAttribute('data-block');
 const map=({transaction}:{transaction:Transaction})=>{
  if(!valid)return;const from=transaction.mapping.mapResult(targetFrom,1),to=transaction.mapping.mapResult(targetTo,-1);
  // A bookmark resolves to nearby text after deletion; that nearby row is never the original target.
  if(from.deletedAcross&&to.deletedAcross){valid=false;return;}targetFrom=from.pos;targetTo=to.pos;bookmark=bookmark.map(transaction.mapping);
  if(transaction.selectionSet&&editor.isFocused){const context=rowStyleContext(editor.state);if(!context.available||context.position===undefined){valid=false;return;}bookmark=editor.state.selection.getBookmark();targetFrom=context.position+1;targetTo=context.position+editor.state.doc.nodeAt(context.position)!.nodeSize-1;}
 };editor.on('transaction',map);
 return{apply(current:Editor,value:T,restoreFocus=true):boolean{if(!valid||current!==editor||editor.isDestroyed||!editor.isEditable||editor.view.dom.isConnected===false||blockUUID!==editor.view.dom.getAttribute('data-block'))return false;
  try{const selection=bookmark.resolve(editor.state.doc),from=editor.state.doc.resolve(targetFrom),to=editor.state.doc.resolve(targetTo);if(!from.sameParent(selection.$from)||!to.sameParent(selection.$to))return false;const state=editor.state.apply(editor.state.tr.setSelection(selection));const applied=command(state,value,tr=>editor.view.dispatch(tr));if(applied&&restoreFocus){if(!editor.state.selection.eq(selection))editor.view.dispatch(editor.state.tr.setSelection(selection).setMeta('addToHistory',false));editor.view.focus();}return applied;}catch{return false;}
 },release(){valid=false;editor.off('transaction',map);}};
}
export function captureRowStyleIntent(editor:Editor){return captureRowIntent(editor,setRowStyle);}
