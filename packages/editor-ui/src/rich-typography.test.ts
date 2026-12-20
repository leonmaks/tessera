import {it,expect} from 'vitest';import {getSchema,type Editor} from '@tiptap/core';import {EditorState,TextSelection,type Transaction} from '@tiptap/pm/state';
import * as api from './index.js';import {parseRichDocument,editorDocumentToCanonical} from '@tessera-ts/domain';
import fc from 'fast-check';
type Patch={fontFamily?:string;fontSize?:number};const command=(state:EditorState,patch:Patch,dispatch?:(tr:Transaction)=>void)=>(api as unknown as {setRowTypography:(s:EditorState,p:Patch,d?:typeof dispatch)=>boolean}).setRowTypography(state,patch,dispatch);
const p=(text:string)=>({type:'paragraph',content:text?[{type:'text',text,marks:[{type:'bold'}]}]:[]});
function make(){const schema=getSchema(api.richBlockExtensions()),doc=schema.nodeFromJSON({type:'doc',content:[p('Alpha Beta'),{type:'details',content:[{type:'detailsSummary',content:[{type:'text',text:'Title'}]},{type:'detailsContent',content:[p('Body'),p('Other')]}]},{type:'heading',attrs:{level:2,style:{fontSize:24}},content:[{type:'text',text:'Heading'}]},p('Tail')]});return EditorState.create({schema,doc,selection:TextSelection.create(doc,3,7)});}
it('reports the journal base size and removes a redundant explicit override',()=>{
 let state=make();
 const dispatch=(transaction:Transaction)=>{state=state.apply(transaction);};
 expect(api.rowTypographyContext(state).fontSize).toBe(14);
 expect(api.rowTypographyContext(state,16).fontSize).toBe(16);
 expect(api.setRowTypography(state,{fontSize:14},dispatch,16)).toBe(true);
 expect(state.selection.$from.parent.attrs.style.fontSizeOverride).toBe(14);
 expect(api.rowTypographyContext(state,16).fontSize).toBe(14);
 expect(api.setRowTypography(state,{fontSize:16},dispatch,16)).toBe(true);
 expect(state.selection.$from.parent.attrs.style?.fontSizeOverride).toBeUndefined();
 expect(api.rowTypographyContext(state,16).fontSize).toBe(16);
});
it('RTY03 changes one property of one row and retains reverse selection, text and siblings',()=>{
 let state=make();state=state.apply(state.tr.setSelection(TextSelection.create(state.doc,7,3)));const siblings=state.doc.content.cut(state.doc.child(0).nodeSize).toJSON(),text=state.doc.textContent;
 expect(command(state,{fontFamily:'serif',fontSize:18},tr=>{state=state.apply(tr);})).toBe(true);expect(state.doc.child(0).attrs.style).toMatchObject({fontFamily:'serif',fontSizeOverride:18});expect(state.selection.anchor).toBe(7);expect(state.selection.head).toBe(3);expect(state.doc.textContent).toBe(text);expect(state.doc.content.cut(state.doc.child(0).nodeSize).toJSON()).toEqual(siblings);expect(state.doc.child(0).child(0).marks[0]?.type.name).toBe('bold');
 let writes=0;expect(command(state,{fontFamily:'serif',fontSize:18},()=>{writes++;})).toBe(true);expect(writes).toBe(0);
});
it('RTY04 size preserves H2 and the heading command can reset its custom size',()=>{
 let state=make();let pos=0;state.doc.descendants((n,p)=>{if(n.type.name==='heading')pos=p;});state=state.apply(state.tr.setSelection(TextSelection.create(state.doc,pos+2)));command(state,{fontSize:16},tr=>{state=state.apply(tr);});expect(state.selection.$from.parent.attrs.level).toBe(2);expect(state.selection.$from.parent.attrs.style).toMatchObject({fontSize:24,fontSizeOverride:16});api.setRowStyle(state,2,tr=>{state=state.apply(tr);});expect(state.selection.$from.parent.attrs.style.fontSizeOverride).toBeUndefined();
});
it('RTY05 an empty summary can persist its own typography and unwrap retains it',()=>{
 const schema=getSchema(api.richBlockExtensions()),doc=schema.nodeFromJSON({type:'doc',content:[{type:'details',content:[{type:'detailsSummary',content:[]},{type:'detailsContent',content:[p('Body')]}]}]});let state=EditorState.create({schema,doc,selection:TextSelection.create(doc,2)});command(state,{fontFamily:'monospace',fontSize:20},tr=>{state=state.apply(tr);});expect(state.doc.child(0).child(0).attrs.style).toMatchObject({fontFamily:'monospace',fontSizeOverride:20});expect(()=>parseRichDocument(editorDocumentToCanonical(state.doc.toJSON()))).not.toThrow();
 state=state.apply(state.tr.insertText('Title'));api.unwrapRichSection(state,tr=>{state=state.apply(tr);});expect(state.doc.child(0).attrs.style).toMatchObject({fontFamily:'monospace',fontSizeOverride:20});expect(state.selection.$from.parent.textContent).toBe('Body');
});
it('RTY02 canonical font marks load and only the chosen property is normalized',()=>{
 const schema=getSchema(api.richBlockExtensions()),doc=schema.nodeFromJSON({type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Marked',marks:[{type:'bold'},{type:'fontFamily',attrs:{value:'serif'}},{type:'fontSize',attrs:{value:24}},{type:'link',attrs:{href:'https://example.test/'}}]}]},p('Tail')]});let state=EditorState.create({schema,doc,selection:TextSelection.create(doc,2)});command(state,{fontSize:18},tr=>{state=state.apply(tr);});const names=state.doc.child(0).child(0).marks.map(m=>m.type.name);expect(names).toContain('fontFamily');expect(names).toContain('bold');expect(names).toContain('link');expect(names).not.toContain('fontSize');expect(()=>parseRichDocument(editorDocumentToCanonical(state.doc.toJSON()))).not.toThrow();
});
it('RTY06 invalid and multirow targets never dispatch',()=>{
 let state=make();const reject=()=>{throw Error('unexpected mutation');};for(const size of [0,513,-1,1.5])expect(command(state,{fontSize:size},reject)).toBe(false);expect(command(state,{fontFamily:'bad; color:red'},reject)).toBe(false);state=state.apply(state.tr.setSelection(TextSelection.create(state.doc,1,state.doc.content.size-1)));expect(command(state,{fontSize:18},reject)).toBe(false);
});
it('RTY03 200 command cases preserve reverse selection and independent siblings',()=>{
 fc.assert(fc.property(fc.integer({min:1,max:512}),fc.constantFrom('Inter','serif','monospace'),(size,family)=>{let state=make();state=state.apply(state.tr.setSelection(TextSelection.create(state.doc,7,3)));const original=state.doc,sibling=original.child(1).toJSON();expect(command(state,{fontFamily:family,fontSize:size},tr=>{state=state.apply(tr);})).toBe(true);expect(state.selection.anchor).toBe(7);expect(state.selection.head).toBe(3);expect(state.doc.child(1).toJSON()).toEqual(sibling);expect(state.doc.textContent).toBe(original.textContent);expect(state.doc.child(0).child(0).marks[0]!.type.name).toBe('bold');}),{seed:20261105,numRuns:200});
});
it('RTY03 existing canonical colors survive font editing rather than disappearing',()=>{
 const schema=getSchema(api.richBlockExtensions()),doc=schema.nodeFromJSON({type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Colored',marks:[{type:'foreground',attrs:{color:'#123456'}},{type:'background',attrs:{color:'#abcdef'}},{type:'highlight',attrs:{color:'#ff0'}},{type:'fontSize',attrs:{value:22}}]}]}]});let state=EditorState.create({schema,doc,selection:TextSelection.create(doc,3)});command(state,{fontSize:18},tr=>{state=state.apply(tr);});expect(state.doc.child(0).child(0).marks.map(m=>m.type.name).sort()).toEqual(['background','foreground','highlight']);expect(()=>parseRichDocument(editorDocumentToCanonical(state.doc.toJSON()))).not.toThrow();
});

it('RTY06 a detached ended editing pass never dispatches typography',()=>{
 let state=make(),writes=0,mutations=0;
 const editor={get state(){return state;},isDestroyed:false,isEditable:true,isFocused:false,view:{dom:{isConnected:false,getAttribute:()=> 'block-A'},dispatch:(tr:Transaction)=>{writes++;state=state.apply(tr);},focus:()=>{}},on:()=>{},off:()=>{}} as unknown as Editor;
 const intent=api.captureRowTypographyIntent(editor,()=>{mutations++;});expect(intent.apply(editor,{fontSize:18})).toBe(false);expect(writes).toBe(0);expect(mutations).toBe(0);intent.release();
});
