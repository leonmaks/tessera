import {expect,type Locator,type Page} from '@playwright/test';
import {ProjectJournalDriver} from './project-journal-ui.js';
export type NavigationContext='paragraph'|'heading'|'summary'|'body';
export interface NavigationOptions {context?:NavigationContext;count?:number;edge?:'leading'|'trailing';styled?:boolean;wrap?:boolean;}
export const beforeText='Wrapped before '.repeat(14),afterText='Wrapped after '.repeat(14);
export function navigationDocument(o:NavigationOptions={}){
 const context=o.context??'paragraph',count=o.count??2,text=o.wrap===false?'Before':beforeText,after=o.wrap===false?'After':afterText;
 const content=[...(o.edge==='leading'?[]:[{type:'text',text}]),...Array.from({length:o.edge?count:count+1},()=>({type:'hardBreak'})),...(o.edge==='trailing'?[]:[{type:'text',text:after}])];
 const style=o.styled?{fontFamily:'serif',fontSizeOverride:20}:{};
 const row=context==='heading'?{type:'heading',attrs:{style:{fontSize:24,...style}},content}:{type:'paragraph',...(o.styled?{attrs:{style}}:{}),content};
 const p=(text:string)=>({type:'paragraph',content:[{type:'text',text}]});
 const section={type:'details',attrs:{open:true},content:[{type:'detailsSummary',...(context==='summary'?{attrs:{level:2,...(o.styled?{style}:{})},content}:{content:[{type:'text',text:'Title'}]})},{type:'detailsContent',content:context==='body'?[row]:[p('Body')]}]};
 return {type:'doc',schema:1,content:[...(context==='summary'||context==='body'?[p('Intro'),section]:[row]),p('Sibling')]};
}
export function navigationRow(editor:Locator,context:NavigationContext='paragraph'){return context==='summary'?editor.locator('[data-type=detailsSummary]'):context==='body'?editor.locator('[data-type=detailsContent] p').first():context==='heading'?editor.locator('h2').first():editor.locator('p').first();}
export async function seedNavigation(page:Page,o:NavigationOptions={},provided?:ProjectJournalDriver){const d=provided??new ProjectJournalDriver(page);await d.go('/');const parent=(await d.legacy({kind:'journal.open',date:'2026-10-14'})).focus!,id=(await d.legacy({kind:'block.insert',parent,content:'Navigation'})).focus!;await d.legacy({kind:'block.content.set',uuid:id,document:navigationDocument(o)});await d.go('/journal/2026-10-14');await page.locator(`[data-block="${id}"]`).locator(o.context==='heading'?'h2':'p').first().click();const editor=page.locator(`[data-block="${id}"][contenteditable=true]`);await expect(editor).toBeVisible();const row=navigationRow(editor,o.context);return{d,id,editor,row,host:page.locator(`[data-testid=block-row][data-uuid="${id}"]`),options:o};}
export type NavigationFixture=Awaited<ReturnType<typeof seedNavigation>>;
export async function logicalCaret(row:Locator){return row.evaluate(row=>{const s=getSelection();if(!s?.focusNode||!row.contains(s.focusNode))return null;const r=document.createRange();r.selectNodeContents(row);r.setEnd(s.focusNode,s.focusOffset);const f=r.cloneContents();return(f.textContent??'').length+f.querySelectorAll('br:not(.ProseMirror-trailingBreak)').length;});}
export async function setNavigationEndpoint(row:Locator,direction:'up'|'down',edge?:'leading'|'trailing'){
 await row.scrollIntoViewIfNeeded();await row.evaluate((row,{direction,edge})=>{const walker=document.createTreeWalker(row,NodeFilter.SHOW_TEXT),texts:Node[]=[];while(walker.nextNode())texts.push(walker.currentNode);const root=row.closest('[contenteditable]') as HTMLElement;root.focus();const node=edge==='trailing'&&direction==='up'?row:direction==='up'?texts.at(-1)!:texts[0]!,offset=edge==='trailing'&&direction==='up'?row.childNodes.length-(row.lastChild instanceof Element&&row.lastChild.classList.contains('ProseMirror-trailingBreak')?1:0):direction==='up'?0:node.textContent!.length;getSelection()!.setBaseAndExtent(node,offset,node,offset);root.dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowRight',bubbles:true}));document.dispatchEvent(new Event('selectionchange'));},{direction,edge});
}
export async function traverseEmptyRows(f:NavigationFixture,direction:'up'|'down'){
 const count=f.options.count??2,base=f.options.edge==='leading'?0:(f.options.wrap===false?6:beforeText.length),edge=f.options.edge;
 await setNavigationEndpoint(f.row,direction,edge);const visited:number[]=[];
 for(let i=1;i<=count;i++){await f.editor.press(direction==='up'?'ArrowUp':'ArrowDown');const expected=edge==='leading'?count-i:edge==='trailing'?base+i:direction==='up'?base+count+1-i:base+i;await expect.poll(()=>logicalCaret(f.row)).toBe(expected);visited.push((await logicalCaret(f.row))!);}
 return visited;
}
export async function paintedNavigationCaret(page:Page,editor:Locator,row:Locator){await row.scrollIntoViewIfNeeded();await editor.evaluate(el=>(el as HTMLElement).style.caretColor='rgb(255,0,0)');let height:number|null=null;await expect.poll(async()=>{const b=await row.boundingBox();if(!b)throw Error('Row missing');const png=await page.screenshot({clip:{x:b.x-1,y:b.y,width:b.width+2,height:b.height},caret:'initial'});height=await page.evaluate(async data=>{const im=new Image();im.src='data:image/png;base64,'+data;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d')!;g.drawImage(im,0,0);const a=g.getImageData(0,0,c.width,c.height).data;let lo=Infinity,hi=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(a[i]!>180&&a[i+1]!<80&&a[i+2]!<80){lo=Math.min(lo,y);hi=Math.max(hi,y);}}return hi<0?null:hi-lo+1;},png.toString('base64'));return height!==null;}).toBe(true);return height!;}
