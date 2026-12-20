import {Mark,type Editor} from '@tiptap/core';
import type {Node as PMNode,Mark as PMMark} from '@tiptap/pm/model';
import {TextSelection,type EditorState,type Transaction} from '@tiptap/pm/state';
import {closeHistory} from '@tiptap/pm/history';
import {sectionEditMeta} from './rich-section-extension.js';
import {captureRowIntent,rowStyleContext} from './rich-section-style.js';
import {fontStyleRecord,rowFontPresentation,safeFontFamily,validFontSize} from './rich-typography-attributes.js';

export interface RowTypographyPatch {readonly fontFamily?:string;readonly fontSize?:number;}
const defaultBodySize = 14;
function effective(node:PMNode,marks:readonly PMMark[],bodySize:number){
 const row=rowFontPresentation(node.attrs),code=marks.some(m=>m.type.name==='code');
 const familyMark=marks.find(m=>m.type.name==='fontFamily'),sizeMark=marks.find(m=>m.type.name==='fontSize');
 return{family:safeFontFamily(familyMark?.attrs.value)??row.family??(code?'monospace':'Inter'),size:validFontSize(sizeMark?.attrs.value)?sizeMark.attrs.value as number:(row.size??bodySize)*(code&&!row.override?0.9:1)};
}
export function rowTypographyContext(state:EditorState,bodySize=defaultBodySize){
 const row=rowStyleContext(state);if(!row.available)return{...row,fontFamily:null,fontSize:null};const node=state.selection.$from.parent;
 const values:ReturnType<typeof effective>[]=[];
 if(state.selection.empty)values.push(effective(node,state.storedMarks??state.selection.$from.marks(),bodySize));
 else state.doc.nodesBetween(state.selection.from,state.selection.to,n=>{if(n.isText)values.push(effective(node,n.marks,bodySize));});
 if(!values.length)values.push(effective(node,[],bodySize));
 const families=new Set(values.map(v=>v.family)),sizes=new Set(values.map(v=>Math.round(v.size*1000)/1000));
 return{...row,fontFamily:families.size===1?values[0]!.family:null,fontSize:sizes.size===1?Math.round(values[0]!.size*1000)/1000:null};
}
export function setRowTypography(state:EditorState,patch:RowTypographyPatch,dispatch?:(tr:Transaction)=>void,bodySize=defaultBodySize):boolean{
 const context=rowStyleContext(state),keys=Object.keys(patch),family=keys.includes('fontFamily'),size=keys.includes('fontSize');
 if(!context.available||context.position===undefined||!keys.length||keys.some(k=>k!=='fontFamily'&&k!=='fontSize')||family&&!safeFontFamily(patch.fontFamily)||size&&!validFontSize(patch.fontSize))return false;
 const node=state.selection.$from.parent,values:ReturnType<typeof effective>[]=[],marks:PMMark[]=[];
 node.descendants(n=>{if(n.isText){values.push(effective(node,n.marks,bodySize));marks.push(...n.marks);}});if(!values.length)values.push(effective(node,[],bodySize));
 if(values.every(v=>(!family||v.family===patch.fontFamily)&&(!size||v.size===patch.fontSize)))return true;
 if(dispatch){
  const style={...fontStyleRecord(node.attrs.style)};if(family)style.fontFamily=patch.fontFamily;
  if(size){const base=rowFontPresentation({...node.attrs,style:{...style,fontSizeOverride:undefined}}).size??bodySize;if(patch.fontSize===base&&!marks.some(m=>m.type.name==='code'))delete style.fontSizeOverride;else style.fontSizeOverride=patch.fontSize;}
  const from=context.position+1,to=context.position+node.nodeSize-1,tr=closeHistory(state.tr);
  if(family&&state.schema.marks.fontFamily)tr.removeMark(from,to,state.schema.marks.fontFamily);
  if(size&&state.schema.marks.fontSize)tr.removeMark(from,to,state.schema.marks.fontSize);
  tr.setNodeMarkup(context.position,undefined,{...node.attrs,style:Object.keys(style).length?style:undefined});
  tr.setSelection(TextSelection.create(tr.doc,state.selection.anchor,state.selection.head));
  const current=state.storedMarks??state.selection.$from.marks();tr.ensureMarks(current.filter(m=>!(family&&m.type.name==='fontFamily'||size&&m.type.name==='fontSize')));
  dispatch(tr.setMeta(sectionEditMeta,true).scrollIntoView());
 }return true;
}
export function captureRowTypographyIntent(editor:Editor,onMutation?:()=>void,bodySize=defaultBodySize){
 return captureRowIntent(editor,(state,patch:RowTypographyPatch,dispatch)=>setRowTypography(state,patch,tr=>{onMutation?.();dispatch?.(tr);},bodySize));
}

/** Canonical mark names/attrs: no additional textStyle envelope crosses the worker boundary. */
export function richTypographyMarks(){return[
 Mark.create({name:'fontFamily',addAttributes(){return{value:{default:'Inter',rendered:false}};},parseHTML(){return[{tag:'span[data-rich-font-family-mark]',getAttrs:el=>({value:el.getAttribute('data-rich-font-family-mark')??'Inter'})}];},renderHTML({mark}){const family=safeFontFamily(mark.attrs.value);return['span',{'data-rich-font-family-mark':String(mark.attrs.value),...(family?{style:`font-family:${family}`}:{})},0];}}),
 Mark.create({name:'fontSize',addAttributes(){return{value:{default:14,rendered:false}};},parseHTML(){return[{tag:'span[data-rich-font-size-mark]',getAttrs:el=>{const value=Number(el.getAttribute('data-rich-font-size-mark'));return{value:validFontSize(value)?value:14};}}];},renderHTML({mark}){return['span',{'data-rich-font-size-mark':String(mark.attrs.value),...(validFontSize(mark.attrs.value)?{style:`font-size:${mark.attrs.value}px`}:{})},0];}}),
 // Retention adapters for already-canonical colors; font edits must not discard other marks.
 ...(['foreground','background','highlight']as const).map(name=>Mark.create({name,addAttributes(){return{color:{default:name==='foreground'?'#000000':name==='background'?'#ffffff':'#ffff00',rendered:false}};},renderHTML({mark}){const color=mark.attrs.color as unknown;const safe=typeof color==='string'&&/^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\)|hsla?\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%\s*(,\s*(0|1|0?\.\d+)\s*)?\))$/.test(color);return[name==='highlight'?'mark':'span',safe?{style:`${name==='foreground'?'color':'background-color'}:${color}`}:{},0];}}))
];}
