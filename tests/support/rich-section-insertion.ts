import {groupedControl,revealEditorMenuGroup} from './editor-menu.js';
import{expect,type Locator,type Page}from'@playwright/test';import{randomUUID}from'node:crypto';import{parseRichDocument,type RichDocument}from'@tessera-ts/domain';import{ProjectJournalDriver,holdRequest}from'./project-journal-ui.js';import{logicalCaret,paintedNavigationCaret,setNavigationEndpoint}from'./rich-vertical-navigation.js';import{awaitSaved}from'./save-state.js';
export interface CreationOptions{depth?:number;offset?:number;heading?:boolean;empty?:boolean;breaks?:boolean;localParent?:boolean;context?:'page'|'journal'|'event';}
const p=(text:string)=>({type:'paragraph',content:text?[{type:'text',text}]:[]});
// Link precedes Bold in the existing editor mark schema, including before any insertion.
const combinedMarks=[{type:'link',attrs:{href:'https://example.test/split'}},{type:'bold'}];
const beforeInline=(o:CreationOptions)=>o.empty?[]:o.breaks?[{type:'text',text:'Alpha',marks:[{type:'bold'}]},{type:'hardBreak'},{type:'hardBreak'},{type:'text',text:'Beta',marks:[{type:'link',attrs:{href:'https://example.test/split'}}]}]:[{type:'text',text:'AlphaBeta',marks:combinedMarks}];
const rowAttrs=(o:CreationOptions)=>({align:'center',style:{fontFamily:'serif',fontSizeOverride:20,...(o.heading?{fontSize:24}:{})}});
export function creationDocument(o:CreationOptions={},created=false,title=''):RichDocument{
 const row={type:o.heading?'heading':'paragraph',attrs:rowAttrs(o),content:beforeInline(o)},offset=o.offset??5;
 let body:unknown[]=[row,p('Body tail')];
 if(created){
  const mark=combinedMarks,plain=o.empty?'':'AlphaBeta';
  const left=o.breaks?[{type:'text',text:'Alpha',marks:[{type:'bold'}]},{type:'hardBreak'}]:offset>0?[{type:'text',text:plain.slice(0,offset),marks:mark}]:[];
  const right=o.breaks?[{type:'hardBreak'},{type:'text',text:'Beta',marks:[{type:'link',attrs:{href:'https://example.test/split'}}]}]:plain.slice(offset)?[{type:'text',text:plain.slice(offset),marks:mark}]:[];
  const child={type:'details',content:[{type:'detailsSummary',content:title?[{type:'text',text:title}]:[]},{type:'detailsContent',content:[p('')]}]};
  body=[...(left.length?[{...row,content:left}]:[]),child,{...row,content:right},p('Body tail')];
 }
 let section:unknown={type:'details',attrs:{open:!o.localParent||(o.depth??1)>1},content:[{type:'detailsSummary',content:[{type:'text',text:'Parent title'}]},{type:'detailsContent',content:body}]};
 for(let i=(o.depth??1)-1;i>0;i--)section={type:'details',attrs:{open:!o.localParent||i!==1},content:[{type:'detailsSummary',content:[{type:'text',text:'Ancestor '+i}]},{type:'detailsContent',content:[p('Before child'),section,p('After child')]}]};
 return parseRichDocument({type:'doc',schema:1,content:[p('Intro'),section,p('Tail')]});
}
export async function creationCaret(row:Locator,offset:number){await row.scrollIntoViewIfNeeded();await row.evaluate((row,offset)=>{const root=row.closest('[contenteditable=true]')as HTMLElement;root.focus();const walk=document.createTreeWalker(row,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let remaining=offset,node:Node=row,at=0;while(walk.nextNode()){const n=walk.currentNode;if(n.nodeType===3){if(remaining<=n.textContent!.length){node=n;at=remaining;break;}remaining-=n.textContent!.length;}else if(n.nodeName==='BR'&&!(n as Element).classList.contains('ProseMirror-trailingBreak')){if(remaining===0){node=n.parentNode!;at=Array.from(node.childNodes).indexOf(n as ChildNode);break;}remaining--;if(remaining===0){node=n.parentNode!;at=Array.from(node.childNodes).indexOf(n as ChildNode)+1;break;}}}getSelection()!.setBaseAndExtent(node,at,node,at);root.dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowRight',bubbles:true}));document.dispatchEvent(new Event('selectionchange'));},offset);await expect.poll(()=>logicalCaret(row)).toBe(offset);}
export async function creationFixture(page:Page,d:ProjectJournalDriver,o:CreationOptions={},seedFirst=false){
 if(!seedFirst)await d.go(page.url().startsWith('tessera://')?'tessera://app/':'/');
 let id:string,parent:string,path:string;
 if(o.context==='event'){const event=await d.capture('note');id=event.body;parent=event.notesRoot;path='/events/'+event.uuid;}
 else{parent=(await d.legacy(o.context==='journal'?{kind:'journal.open',date:'2041-05-08'}:{kind:'page.create',title:'Nested insertion '+randomUUID()})).focus!;id=(await d.legacy({kind:'block.insert',parent,content:'Seed'})).focus!;path=o.context==='journal'?'/journal/2041-05-08':'/pages/'+parent;}
 await d.legacy({kind:'block.content.set',uuid:id,document:creationDocument(o)});
 await d.go(path);return openCreationFixture(page,d,{id,parent,path},o);
}
export async function openCreationFixture(page:Page,d:ProjectJournalDriver,{id,parent,path}:{id:string;parent:string;path:string},o:CreationOptions){
 await page.locator(`[data-block="${id}"] p`).first().click();const editor=page.locator(`[data-block="${id}"][contenteditable=true]`),host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);
 await expect(editor).toBeVisible();const sections=editor.locator('[data-rich-section]'),parentSection=sections.nth((o.depth??1)-1),body=parentSection.locator(':scope > div > [data-type=detailsContent]'),row=body.locator(':scope > :first-child');
 if(o.localParent){const outer=sections.first().locator(':scope > button');await expect(outer).toHaveAttribute('aria-expanded','false');await outer.click();await expect(outer).toHaveAttribute('aria-expanded','true');}
 await creationCaret(row,o.offset??5);await editor.press('Control+Shift+P');const insert=groupedControl(host,'button',{name:'Вставить секцию',exact:true});return{page,d,id,parent,path,editor,host,sections,parentSection,body,row,insert,options:o};
}
export type CreationFixture=Awaited<ReturnType<typeof openCreationFixture>>;
export const createdTitle=(f:CreationFixture)=>f.sections.last().locator(':scope > div > [data-type=detailsSummary]');
export async function chooseNestedCreation(f:CreationFixture,keyboard=false){await revealEditorMenuGroup(f.host,'Вставка');await expect(f.insert).toBeEnabled();await expect(f.insert).toHaveAttribute('title',/позиции курсора/);if(keyboard){await f.insert.focus();await f.insert.press('Enter');}else await f.insert.click();await expect(f.sections).toHaveCount((f.options.depth??1)+1);const child=f.sections.last();await expect(child.locator(':scope > button')).toHaveAttribute('aria-expanded','true');const title=createdTitle(f);await expect(title).toHaveText('');await expect.poll(()=>title.evaluate(el=>!!getSelection()?.focusNode&&el.contains(getSelection()!.focusNode))).toBe(true);await expect(groupedControl(f.host,'combobox',{name:'Стиль строки',exact:true})).toHaveValue('0');await expect(groupedControl(f.host,'combobox',{name:'Шрифт',exact:true})).toHaveValue('Inter');await expect(groupedControl(f.host,'spinbutton',{name:'Размер шрифта',exact:true})).toHaveValue(f.options.context==='journal'?'16':'14');}
export const savedCreation=async(f:CreationFixture)=>(await f.d.snapshot()).blocks.find(b=>b.uuid===f.id)!.document;
export const creationContentSet=(v:unknown):v is {command:{kind:'block.content.set';document?:unknown}}=>!!v&&typeof v==='object'&&'command'in v&&!!v.command&&typeof v.command==='object'&&Reflect.get(v.command,'kind')==='block.content.set';
export async function commitCreation(f:CreationFixture,title='',options=f.options){await f.editor.press('Control+Enter');await expect.poll(()=>savedCreation(f)).toEqual(creationDocument(options,true,title));await awaitSaved(f.page);}
export async function rejectCreationThenRetry(f:CreationFixture){
 const {page}=f,before=await f.d.snapshot();let reject=true;
 await page.route('**/local/editor',async route=>{
  const v:unknown=route.request().postDataJSON();
  if(reject&&creationContentSet(v))return route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:'nested creation rejected'})});
  await route.fallback();
 });
 await chooseNestedCreation(f);
 await expect(groupedControl(page,'alert').filter({hasText:'nested creation rejected'})).toBeVisible();
 expect(await f.d.snapshot()).toEqual(before);await expect(f.sections).toHaveCount((f.options.depth??1)+1);
 reject=false;await groupedControl(page,'button',{name:/Повторить/}).first().click();
 await expect.poll(()=>savedCreation(f)).toEqual(creationDocument(f.options,true));await awaitSaved(page);
}
export async function assertStaleCreation(f:CreationFixture){
 const {page}=f,hold=await holdRequest(page,creationContentSet);
 try{
  await chooseNestedCreation(f);await expect.poll(hold.entered).toBe(true);
  await f.d.legacy({kind:'block.update',uuid:f.id,content:'Foreign'});const foreign=await f.d.snapshot();
  hold.release();await expect(groupedControl(page,'alert').filter({hasText:/STALE/})).toBeVisible();
  await expect(f.sections).toHaveCount((f.options.depth??1)+1);expect(await f.d.snapshot()).toEqual(foreign);
  // Capture the complete document produced by editing the retained draft. This second
  // intentional edit is rejected by the test adapter so the foreign state is preserved.
  let edited:unknown;const submitted:unknown[]=[];
  await page.route('**/local/editor',async route=>{
   const v:unknown=route.request().postDataJSON();
   if(creationContentSet(v)){
    edited=v.command.document;submitted.push(edited);
    return route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:'keep foreign state for inspection'})});
   }
   await route.fallback();
  });
  await creationCaret(createdTitle(f),0);await page.keyboard.insertText('Retained');await expect(createdTitle(f)).toHaveText('Retained');
  // Inspect through the existing explicit recovery action; rejected drafts never auto-rebase.
  await expect(groupedControl(page,'button',{name:/Повторить/}).first()).toBeVisible();
  expect(await f.d.snapshot()).toEqual(foreign);
  await groupedControl(page,'button',{name:/Повторить/}).first().click();
  await expect(groupedControl(page,'alert').filter({hasText:'keep foreign state for inspection'})).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect.poll(()=>edited===undefined?undefined:parseRichDocument(edited)).toEqual(creationDocument(f.options,true,'Retained'));
  expect(submitted.length).toBeGreaterThan(0);
  for(const document of submitted)expect(parseRichDocument(document)).toEqual(creationDocument(f.options,true,'Retained')); 
  expect(await f.d.snapshot()).toEqual(foreign);
 }finally{await hold.dispose();}
}
export async function inspectPendingCreationPreview(f:CreationFixture){
 const {page}=f,before=await f.d.snapshot(),hold=await holdRequest(page,creationContentSet);
 try{
  await chooseNestedCreation(f);await expect.poll(hold.entered).toBe(true);
  await page.locator('.topbar').getByRole('button',{name:/левый сайдбар/}).focus();
  await expect(f.editor).toHaveCount(0);
  const summary=f.host.locator('summary[aria-label="Секция без заголовка"]');
  await expect(summary).toHaveCount(1);await expect(summary).toHaveText('');
  expect(await f.d.snapshot()).toEqual(before);
  hold.release();await expect.poll(()=>savedCreation(f)).toEqual(creationDocument(f.options,true));
 }finally{await hold.dispose();}
}
export async function typeCreatedBlankRows(f:CreationFixture,part:'title'|'body'){
 const row=part==='title'?createdTitle(f):f.sections.last().locator(':scope > div > [data-type=detailsContent] > p');
 await creationCaret(row,0);await f.page.keyboard.type('New');
 await f.editor.press('Enter');await f.editor.press('Enter');await f.page.keyboard.type('After');
 await awaitSaved(f.page);return row;
}
export async function inspectCreatedBlankRows(f:CreationFixture,row:Locator){
 const {page,editor,host}=f,before=await f.d.snapshot();
 await setNavigationEndpoint(row,'down');const reference=await paintedNavigationCaret(page,editor,row);
 const inheritedSize=f.options.context==='journal'?'16':'14';
 const checkTypography=async()=>{
  await expect(groupedControl(host,'combobox',{name:'Шрифт',exact:true})).toHaveValue('Inter');
  await expect(groupedControl(host,'spinbutton',{name:'Размер шрифта',exact:true})).toHaveValue(inheritedSize);
  expect(await row.evaluate(el=>{
   const focus=getSelection()?.focusNode,target=focus instanceof Element?focus:focus?.parentElement;
   if(!target||!el.contains(target))throw Error('Caret left the created row');
   const css=getComputedStyle(target);return {font:css.fontFamily,size:css.fontSize};
  })).toEqual({font:'Inter',size:inheritedSize+'px'});
 };
 await checkTypography();
 for(const direction of ['down','up'] as const){
  if(direction==='up')await setNavigationEndpoint(row,'up');
  await editor.press(direction==='up'?'ArrowUp':'ArrowDown');await expect.poll(()=>logicalCaret(row)).toBe(4);
  await checkTypography();
  expect(Math.abs(await paintedNavigationCaret(page,editor,row)-reference)).toBeLessThanOrEqual(1);
 }
 expect(await f.d.snapshot()).toEqual(before);
}
