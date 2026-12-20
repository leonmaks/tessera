import {groupedControl} from './editor-menu.js';
import {expect,type Locator,type Page} from '@playwright/test';
import type {RichDocument} from '@tessera-ts/domain';
import {parseRichDocument} from '@tessera-ts/domain';
import {ProjectJournalDriver} from './project-journal-ui.js';
import {logicalCaret,setNavigationEndpoint,paintedNavigationCaret} from './rich-vertical-navigation.js';

export interface NestedOptions {depth?:number;part?:'title'|'body';heading?:boolean;styled?:boolean;count?:number;edge?:'leading'|'trailing';}
export const nestedBefore='Before wrapped text '.repeat(8),nestedAfter='After wrapped text '.repeat(8);
const paragraph=(text:string)=>({type:'paragraph',content:[{type:'text',text}]});
export function nestedDocumentInput(o:NestedOptions={}):unknown {
  const depth=o.depth??3,part=o.part??'body',count=o.count??3;
  const inline=[...(o.edge==='leading'?[]:[{type:'text',text:nestedBefore}]),...Array.from({length:o.edge?count:count+1},()=>({type:'hardBreak'})),...(o.edge==='trailing'?[]:[{type:'text',text:nestedAfter}])];
  const style=o.styled?{fontFamily:'serif',fontSizeOverride:20}:{};
  const title={type:'detailsSummary',...(o.heading?{attrs:{level:2,...(o.styled?{style}:{})}}:o.styled?{attrs:{style}}:{}),content:part==='title'?inline:[{type:'text',text:'Inner title'}]};
  const row={type:o.heading?'heading':'paragraph',...(o.heading||o.styled?{attrs:{style:{...(o.heading?{fontSize:24}:{}),...style}}}:{}),content:part==='body'?inline:[{type:'text',text:'Inner body'}]};
  let section:unknown={type:'details',attrs:{open:true},content:[title,{type:'detailsContent',content:[row,paragraph('Body tail')]}]};
  for(let i=depth-1;i>0;i--)section={type:'details',attrs:{open:true},content:[{type:'detailsSummary',content:[{type:'text',text:'Parent '+i}]},{type:'detailsContent',content:[paragraph('Parent body '+i),section,paragraph('Parent tail '+i)]}]};
  return {type:'doc',schema:1,content:[paragraph('Intro'),section,paragraph('Tail')]};
}
export const nestedDocument=(o:NestedOptions={}):RichDocument=>parseRichDocument(nestedDocumentInput(o));
export async function nestedFixture(page:Page,d:ProjectJournalDriver,o:NestedOptions={},existingId?:string,seedFirst=false){
  // Isolated BDD owns a direct semantic transport before its browser page exists.
  // Other fixtures retain the initial HTTP/authentication bootstrap.
  if(!seedFirst)await d.go(page.url().startsWith('tessera://')?'tessera://app/':'/');
  const parent=(await d.legacy({kind:'journal.open',date:'2026-10-14'})).focus!;
  const id=existingId??(await d.legacy({kind:'block.insert',parent,content:'Nested navigation'})).focus!;
  await d.legacy({kind:'block.content.set',uuid:id,document:nestedDocument(o)});
  await d.go('/journal/2026-10-14');
  await page.locator(`[data-block="${id}"] p`).first().click();
  const editor=page.locator(`[data-block="${id}"][contenteditable=true]`),host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);
  await expect(editor).toBeVisible();
  await expect(editor.locator('[data-section-fallback]'),'safe saved nested sections must be editable').toHaveCount(0);
  const sections=editor.locator('[data-rich-section]');await expect(sections).toHaveCount(o.depth??3);
  const section=sections.last(),container=(o.part??'body')==='title'?section.locator(':scope > div > [data-type=detailsSummary]'):section.locator(':scope > div > [data-type=detailsContent] > :first-child');
  const row=(o.part==='title'&&o.heading)?container.locator('h2'):container;
  return {page,d,id,editor,host,row,sections,options:o};
}
export type NestedFixture=Awaited<ReturnType<typeof nestedFixture>>;
export function expectedNestedInsertion(o:NestedOptions):RichDocument {
  const transform=(v:unknown):unknown=>{
    if(Array.isArray(v)){
      const values=v.map(transform),first=values[0];
      if(first&&typeof first==='object'&&'text'in first&&first.text===nestedBefore)values.splice((o.count??3)+1,0,{type:'text',text:'X'});
      return values;
    }
    return v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,transform(x)])):v;
  };
  return parseRichDocument(transform(nestedDocument(o)));
}
export function nestedRow(editor:Locator,o:NestedOptions){const section=editor.locator('[data-rich-section]').last();const container=(o.part??'body')==='title'?section.locator(':scope > div > [data-type=detailsSummary]'):section.locator(':scope > div > [data-type=detailsContent] > :first-child');return o.part==='title'&&o.heading?container.locator('h2'):container;}
export async function inspectNestedTraversal(f:NestedFixture,paint=true){
  const {page,editor,row,host,options:o}=f,count=o.count??3;
  await editor.press('Control+Shift+P');
  if(o.styled)await page.evaluate(()=>{document.documentElement.style.zoom='1.25';});
  const expectedFont=o.styled?'serif':'Inter',expectedSize=o.styled?'20':o.heading?'24':'14';
  const observations:{direction:string;logical:number;height:number|null;font:string;size:string}[]=[];
  for(const direction of ['up','down']as const){
    await setNavigationEndpoint(row,direction);
    for(let i=0;i<=count+1;i++){
      if(i){await editor.press(direction==='up'?'ArrowUp':'ArrowDown');if(i<=count){const expected=direction==='up'?nestedBefore.length+count+1-i:nestedBefore.length+i;await expect.poll(()=>logicalCaret(row)).toBe(expected);}else await expect.poll(async()=>{const p=await logicalCaret(row);return p!==null&&(direction==='up'?p<=nestedBefore.length:p>=nestedBefore.length+count+1);}).toBe(true);}
      await expect(groupedControl(host,'combobox',{name:'Шрифт',exact:true})).toHaveValue(expectedFont);
      await expect(groupedControl(host,'spinbutton',{name:'Размер шрифта',exact:true})).toHaveValue(expectedSize);
      const css=await row.evaluate(el=>({font:getComputedStyle(el).fontFamily,size:getComputedStyle(el).fontSize}));expect(css.font).toBe(expectedFont);expect(css.size).toBe(expectedSize+'px');
      observations.push({direction,logical:(await logicalCaret(row))!,height:paint?await paintedNavigationCaret(page,editor,row):null,...css});
    }
  }
  if(paint){const reference=observations[0]!.height!;for(const x of observations)expect(Math.abs(x.height!-reference)).toBeLessThanOrEqual(1);}
  await editor.evaluate(el=>(el as HTMLElement).style.removeProperty('caret-color'));
  return observations;
}
export async function inspectNestedEdges(f:NestedFixture){
  const {row,editor,host,page,options:o}=f,count=o.count??2,forward=o.edge==='leading'?'up':'down',key=forward==='up'?'ArrowUp':'ArrowDown';
  if(o.styled)await page.evaluate(()=>{document.documentElement.style.zoom='1.25';});
  if(o.edge==='leading'){
    const geometry=()=>row.evaluate(row=>{const box=row.getBoundingClientRect(),walker=document.createTreeWalker(row,NodeFilter.SHOW_TEXT),rects:number[][]=[];while(walker.nextNode()){const range=document.createRange();range.selectNode(walker.currentNode);for(const r of range.getClientRects())rects.push([r.x,r.y,r.width,r.height]);}return{width:box.width,height:box.height,rects};});
    const current=await geometry(),legacy=await page.addStyleTag({content:'.rich-block img.ProseMirror-separator:first-child:has(+br){display:inline!important}'}),old=await geometry();await legacy.evaluate(el=>el.parentNode?.removeChild(el));
    expect(await geometry()).toEqual(current);expect(current).toEqual(old);
  }
  await editor.press('Control+Shift+P');await setNavigationEndpoint(row,forward,o.edge);
  const reference=await paintedNavigationCaret(page,editor,row),positions:number[]=[];
  const expectedFont=o.styled?'serif':'Inter',expectedSize=o.styled?'20':o.heading?'24':'14';
  const inspect=async()=>{
    await expect(groupedControl(host,'combobox',{name:'Шрифт',exact:true})).toHaveValue(expectedFont);
    await expect(groupedControl(host,'spinbutton',{name:'Размер шрифта',exact:true})).toHaveValue(expectedSize);
    const css=await row.evaluate(el=>({font:getComputedStyle(el).fontFamily,size:getComputedStyle(el).fontSize}));
    expect(css).toEqual({font:expectedFont,size:expectedSize+'px'});
    expect(Math.abs(await paintedNavigationCaret(page,editor,row)-reference)).toBeLessThanOrEqual(1);
  };
  await inspect();
  for(let i=1;i<=count;i++){
    await editor.press(key);const expected=o.edge==='leading'?count-i:nestedBefore.length+i;
    await expect.poll(()=>logicalCaret(row)).toBe(expected);positions.push(expected);
    await inspect();
  }
  for(let i=count-1;i>=0;i--){await editor.press(forward==='up'?'ArrowDown':'ArrowUp');if(i>0)await expect.poll(()=>logicalCaret(row)).toBe(positions[i-1]!);else await expect.poll(async()=>{const p=await logicalCaret(row);return p!==null&&(o.edge==='leading'?p>=count:p<=nestedBefore.length);}).toBe(true);await inspect();}
  await editor.evaluate(el=>(el as HTMLElement).style.removeProperty('caret-color'));
}

export function expectedNestedBodyFont(o:NestedOptions,fontFamily:string):RichDocument {
 const transform=(v:unknown):unknown=>{
  if(Array.isArray(v))return v.map(transform);
  if(!v||typeof v!=='object')return v;
  const out=Object.fromEntries(Object.entries(v).map(([k,x])=>[k,transform(x)])),content=out.content;
  if((out.type==='paragraph'||out.type==='heading')&&Array.isArray(content)&&content[0]?.text===nestedBefore){const attrs=out.attrs&&typeof out.attrs==='object'?out.attrs as Record<string,unknown>:{},style=attrs.style&&typeof attrs.style==='object'?attrs.style:{};out.attrs={...attrs,style:{...style,fontFamily}};}
  return out;
 };return parseRichDocument(transform(nestedDocument(o)));
}
