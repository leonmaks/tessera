import {openJournalMenu} from '../support/journal-bullet.js';
import {groupedControl} from '../support/editor-menu.js';
import {test,expect,type Page,type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {ProjectJournalDriver,holdRequest} from '../support/project-journal-ui.js';
import {awaitSaved} from '../support/save-state.js';
const fixture=JSON.parse(readFileSync('tests/fixtures/editor/rich-editor-section-caret-ack.json','utf8')) as unknown;
const p=(text:string)=>({type:'paragraph',content:text?[{type:'text',text}]:[]});
const section=(text='Title',open?:boolean,level?:number)=>({type:'details',...(open===undefined?{}:{attrs:{open}}),content:[{type:'detailsSummary',...(level?{attrs:{level}}:{}),content:text?[{type:'text',text}]:[]},{type:'detailsContent',content:[p('Body'),p('Body2')]}]});
const doc=(content:unknown[])=>({type:'doc',schema:1,content});
const surface=(page:Page,id:string)=>page.locator(`[data-block="${id}"][contenteditable=true]`);
const host=(page:Page,id:string)=>page.locator(`[data-testid=block-row][data-uuid="${id}"]`);
async function seed(page:Page,document:unknown=fixture){const d=new ProjectJournalDriver(page);await d.go('/');const root=(await d.legacy({kind:'journal.open',date:'2041-05-07'})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;await d.legacy({kind:'block.content.set',uuid:id,document});await d.go('/journal/2041-05-07');return{d,id,root};}
async function seedContext(page:Page,context:string){if(context==='journal day')return seed(page);const d=new ProjectJournalDriver(page);await d.go('/');if(context==='event field'){const event=await d.capture('note');await d.legacy({kind:'block.content.set',uuid:event.body,document:fixture});await d.go(`/events/${event.uuid}`);return{d,id:event.body,root:event.notesRoot};}const root=(await d.legacy({kind:'page.create',title:`Sections ${Date.now()}`})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;await d.legacy({kind:'block.content.set',uuid:id,document:fixture});await d.go(`/pages/${root}`);return{d,id,root};}
async function activate(page:Page,id:string){await page.locator(`[data-block="${id}"]`).locator('p').first().click();await expect(surface(page,id)).toBeFocused();}
async function caret(target:Locator,offset=0,head=offset){await target.evaluate((el,{offset,head})=>{const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes:Text[]=[];while(walk.nextNode())nodes.push(walk.currentNode as Text);const locate=(n:number):[Node,number]=>{for(const node of nodes){if(n<=node.length)return[node,n];n-=node.length;}return[el,0];};const[a,ai]=locate(offset),[h,hi]=locate(head);const s=getSelection()!;s.setBaseAndExtent(a,ai,h,hi);(el.closest('[contenteditable=true]') as HTMLElement).focus();el.dispatchEvent(new KeyboardEvent('keyup',{bubbles:true,key:'ArrowRight'}));},{offset,head});await expect.poll(()=>target.evaluate(el=>{const s=getSelection();return !!s?.anchorNode&&el.contains(s.anchorNode);})).toBe(true);}
async function menu(page:Page,id:string){await surface(page,id).press('Control+Shift+P');await expect(host(page,id).locator('.rich-toolbar')).toBeVisible();}
const title=(page:Page,id:string,index=0)=>surface(page,id).locator('[data-type=detailsSummary]').nth(index);
const body=(page:Page,id:string)=>surface(page,id).locator('[data-type=detailsContent]').first();
const style=(page:Page,id:string)=>groupedControl(host(page,id),'combobox',{name:'Стиль строки',exact:true});
async function stored(d:ProjectJournalDriver,id:string){return(await d.snapshot()).blocks.find(b=>b.uuid===id)?.document;}

test('RES20-02 a top-level heading splits exactly at the caret and saves both styled fragments',async({page})=>{
 const h=(text:string)=>({type:'heading',attrs:{style:{fontSize:24,fontFamily:'serif'}},content:[{type:'text',text,marks:[{type:'bold'}]}]});
 const {d,id}=await seed(page,doc([h('AlphaBeta'),p('Tail')]));
 await page.locator(`[data-block="${id}"] h2`).first().click();
 await menu(page,id);
 const editor=surface(page,id);
 await caret(editor.locator('h2'),5);
 await groupedControl(host(page,id),'button',{name:'Вставить секцию',exact:true}).click();
 await expect(editor.locator(':scope > h2 strong')).toHaveText(['Alpha','Beta']);
 await expect(title(page,id)).toHaveText('');
 await editor.press('Control+Enter');
 const inserted={...section(''),content:[section('').content[0],{type:'detailsContent',content:[p('')]}]};
 await expect.poll(()=>stored(d,id)).toEqual(doc([h('Alpha'),inserted,h('Beta'),p('Tail')]));
});

test('RES20-01 a backwards multirow selection moves into the section body, then saved page Undo restores it',async({page})=>{
 const d=new ProjectJournalDriver(page);
 await d.go('/');
 const root=(await d.legacy({kind:'page.create',title:'Multirow section range '+Date.now()})).focus!;
 const id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;
 const original=doc([p('AlphaBeta'),p('GammaDelta'),p('Tail')]);
 await d.legacy({kind:'block.content.set',uuid:id,document:original});
 await d.go('/pages/'+root);
 await page.locator(`[data-block="${id}"].rich-readonly`).click();
 await menu(page,id);
 const editor=surface(page,id);
 await editor.evaluate(root=>{
  const rows=root.querySelectorAll(':scope > p');
  getSelection()!.setBaseAndExtent(rows[1]!.firstChild!,5,rows[0]!.firstChild!,5);
 });
 await groupedControl(host(page,id),'button',{name:'Вставить секцию',exact:true}).click({timeout:3000});
 await expect(body(page,id).locator('p')).toHaveText(['Beta','Gamma']);
 await expect(editor.locator(':scope > p')).toHaveText(['Alpha','Delta','Tail']);
 await editor.press('Control+Enter');
 const inserted={...section(''),content:[section('').content[0],{type:'detailsContent',content:[p('Beta'),p('Gamma')]}]};
 await expect.poll(()=>stored(d,id)).toEqual(doc([p('Alpha'),inserted,p('Delta'),p('Tail')]));
 await awaitSaved(page);
 await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();
 await expect.poll(()=>stored(d,id)).toEqual(original);
 await expect(page.locator(`[data-block="${id}"] [data-rich-section-read]`)).toHaveCount(0);
});

for(const control of ['page','block'])test(`RES20-03 ${control} immediate Undo cancels only creation and keeps earlier pending typing`,async({page})=>{
 const {d,id}=await seed(page,doc([p('AlphaBeta'),p('Tail')]));
 await activate(page,id);
 const editor=surface(page,id);
 await menu(page,id);
 const insert=groupedControl(host(page,id),'button',{name:'Вставить секцию',exact:true});
 await caret(editor.locator(':scope > p').first(),5);
 await page.keyboard.insertText('X');
 await insert.click();
 if(control==='page')await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();
 else{
  await openJournalMenu(host(page,id));
  await groupedControl(page,'menuitem',{name:'Отменить действие',exact:true}).click();
 }
 await expect(editor).toBeFocused();
 await expect(editor.locator('[data-rich-section]')).toHaveCount(0);
 await expect(editor.locator(':scope > p')).toHaveText(['AlphaXBeta','Tail']);
 await editor.press('Control+Enter');
 await expect.poll(()=>stored(d,id)).toEqual(doc([p('AlphaXBeta'),p('Tail')]));
});

test('RES20-04 Undo after autosave removes only creation even when earlier typing was pending',async({page})=>{
 const original=doc([p('AlphaBeta'),p('Tail')]);
 const previous=doc([p('AlphaXBeta'),p('Tail')]);
 const {d,id}=await seed(page,original);
 const before=(await d.snapshot()).revision;
 await activate(page,id);
 const editor=surface(page,id);
 await menu(page,id);
 await caret(editor.locator(':scope > p').first(),5);
 await page.keyboard.insertText('X');
 await groupedControl(host(page,id),'button',{name:'Вставить секцию',exact:true}).click();
 await expect.poll(async()=>JSON.stringify(await stored(d,id))).toContain('"type":"details"');
 await awaitSaved(page);
 await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();
 await expect.poll(()=>stored(d,id)).toEqual(previous);
 expect((await d.snapshot()).revision).toBe(before+3);
});

test('RES20-05 block-menu Undo shows the restored block after the section has autosaved',async({page})=>{
 const original=doc([p('AlphaBeta'),p('Tail')]);
 const {d,id}=await seed(page,original);
 await activate(page,id);
 const editor=surface(page,id);
 await menu(page,id);
 await caret(editor.locator(':scope > p').first(),5);
 await groupedControl(host(page,id),'button',{name:'Вставить секцию',exact:true}).click();
 await expect.poll(async()=>JSON.stringify(await stored(d,id))).toContain('"type":"details"');
 await awaitSaved(page);
 await openJournalMenu(host(page,id));
 await groupedControl(page,'menuitem',{name:'Отменить действие',exact:true}).click();
 await expect.poll(()=>stored(d,id)).toEqual(original);
 await expect(host(page,id).locator('[data-rich-section], [data-rich-section-read]')).toHaveCount(0);
 await activate(page,id);
 await caret(editor.locator(':scope > p').first(),5);
 await page.keyboard.insertText('X');
 await editor.press('Control+Enter');
 await expect.poll(()=>stored(d,id)).toEqual(doc([p('AlphaXBeta'),p('Tail')]));
});

test('RES20-06 consecutive local undo removes cancelled sections from future graph history',async({page})=>{
 const original=doc([p('AlphaBeta'),p('Tail')]);
 const {d,id}=await seed(page,original);
 const before=(await d.snapshot()).revision;
 await activate(page,id);
 const editor=surface(page,id);
 await menu(page,id);
 await caret(editor.locator(':scope > p').first(),5);
 await page.evaluate(()=>{
  const schedule=window.setTimeout.bind(window);
  Object.defineProperty(window,'setTimeout',{value:(handler:TimerHandler,ms?:number,...args:unknown[])=>schedule(handler,ms===700?20000:ms,...args),configurable:true});
 });
 await page.keyboard.insertText('X');
 const insert=groupedControl(host(page,id),'button',{name:'Вставить секцию',exact:true});
 await insert.click();
 await caret(editor.locator(':scope > p').first(),2);
 await insert.click();
 await expect(editor.locator('[data-rich-section]')).toHaveCount(2);
 await editor.press('Control+z');
 await editor.press('Control+z');
 await expect(editor.locator('[data-rich-section]')).toHaveCount(0);
 await editor.press('Control+Enter');
 await expect.poll(()=>stored(d,id)).toEqual(doc([p('AlphaXBeta'),p('Tail')]));
 expect((await d.snapshot()).revision).toBe(before+1);
 await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();
 await expect.poll(()=>stored(d,id)).toEqual(original);
});

test('RES20-07 Ctrl+Enter persists the same selected section recreated after worker Undo',async({page})=>{
 const original=doc([p('AlphaPickOmega'),p('Tail')]);
 const {d,id}=await seed(page,original);
 const editor=surface(page,id),insert=groupedControl(host(page,id),'button',{name:'Вставить секцию',exact:true});
 await page.evaluate(()=>{
  const schedule=window.setTimeout.bind(window);
  Object.defineProperty(window,'setTimeout',{value:(handler:TimerHandler,ms?:number,...args:unknown[])=>schedule(handler,ms===700?20000:ms,...args),configurable:true});
 });
 const create=async()=>{
  await activate(page,id);
  await menu(page,id);
  await caret(editor.locator(':scope > p').first(),9,5);
  await insert.click();
  await expect(body(page,id)).toHaveText('Pick');
  await editor.press('Control+Enter');
 };
 await create();
 await expect.poll(async()=>JSON.stringify(await stored(d,id))).toContain('"type":"details"');
 const created=await stored(d,id);
 await awaitSaved(page);
 await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();
 await expect.poll(()=>stored(d,id)).toEqual(original);
 await activate(page,id);
 await page.locator('.page-title--static').click();
 await expect(editor).toHaveCount(0);
 await awaitSaved(page);
 expect(await stored(d,id)).toEqual(original);
 await create();
 await expect.poll(()=>stored(d,id)).toEqual(created);
});

test('RES01-01 insert empty section between paragraphs without graph changes',async({page})=>{const{d,id}=await seed(page,doc([p('A'),p('B')]));const before=await d.snapshot();await activate(page,id);await caret(surface(page,id).locator('p').first(),1);await menu(page,id);await groupedControl(host(page,id),'button',{name:'Вставить секцию',exact:true}).click();await expect(title(page,id)).toHaveText('');await expect(body(page,id)).toBeVisible();expect(await title(page,id).evaluate(el=>el.contains(getSelection()?.anchorNode??null))).toBe(true);await page.keyboard.type('Created');await page.keyboard.press('Control+Enter');await awaitSaved(page);const after=await d.snapshot();expect(after.blocks.map(b=>b.uuid)).toEqual(before.blocks.map(b=>b.uuid));expect(JSON.stringify(await stored(d,id))).toContain('Created');});
test('RES01-02 section title insertion is disabled with reason',async({page})=>{const{id}=await seed(page);await activate(page,id);await menu(page,id);await caret(title(page,id),3);const insert=groupedControl(host(page,id),'button',{name:'Вставить секцию',exact:true});await expect(insert).toBeDisabled();expect(await insert.getAttribute('title')).toBeTruthy();});
test('RES01-03 edit title and body with marks and breaks',async({page})=>{const{d,id}=await seed(page);await activate(page,id);await caret(title(page,id),6);await page.keyboard.type('X');await page.keyboard.press('Shift+Enter');await page.keyboard.type('Y');await caret(body(page,id).locator('p').first(),0,4);await page.keyboard.press('Control+b');await page.keyboard.press('Control+Enter');await awaitSaved(page);const raw=JSON.stringify(await stored(d,id));expect(raw).toContain('Alpha X');expect(raw).toContain('hardBreak');expect(raw).toContain('bold');});
test('RES01-04 legacy opaque and unusual section parts remain readable unchanged',async({page})=>{const legacy=doc([p('Intro'),{type:'details',content:[{type:'detailsContent',content:[{type:'future',content:[{type:'text',text:'Opaque payload'}]}]},{type:'detailsSummary',content:[{type:'text',text:'Late title'}]}]},p('Tail')]);const{d,id}=await seed(page,legacy);const before=await stored(d,id);await activate(page,id);await expect(surface(page,id).locator('[data-section-fallback]')).toContainText('Opaque payload');await expect(surface(page,id)).toContainText('только для чтения');await caret(surface(page,id).locator('p').first(),5);await page.keyboard.type('X');await page.keyboard.press('Control+Enter');await awaitSaved(page);const after=await stored(d,id) as {content:unknown[]};expect(after.content[1]).toEqual((before as {content:unknown[]}).content[1]);});
test('RES01-04 unsupported table paste inside a section is rejected atomically',async({page})=>{const{d,id}=await seed(page);const before=await d.snapshot();await activate(page,id);await caret(body(page,id).locator('p').first(),2);const text=await surface(page,id).innerText();await surface(page,id).evaluate(el=>{const data=new DataTransfer();data.setData('text/html','<table><tr><td>A</td><td>B</td></tr></table>');data.setData('text/plain','A\tB');el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));});await expect(groupedControl(host(page,id),'alert')).toContainText('В секцию можно вставлять текст и заголовки');expect(await surface(page,id).innerText()).toBe(text);await surface(page,id).press('Control+Enter');await awaitSaved(page);expect(await d.snapshot()).toEqual(before);});
for(const mode of ['reading','editing'])test(`RES01-05 disclosure has no graph/save mutation ${mode}`,async({page})=>{const{d,id}=await seed(page);if(mode==='editing')await activate(page,id);else await groupedControl(host(page,id),'button',{name:'Изменить высоту блока',exact:true}).press('End');const before=await d.snapshot();const toggle=mode==='editing'?surface(page,id).locator('.rich-section-toggle').first():page.locator(`[data-block="${id}"] [data-rich-section-read-icon]`).first();await toggle.click();await toggle.click();expect(await d.snapshot()).toEqual(before);if(mode==='reading')await expect(surface(page,id)).toHaveCount(0);});
test('RES01-05 reading disclosure is named by its own title for assistive technology',async({page})=>{const{id}=await seed(page);await groupedControl(host(page,id),'button',{name:'Изменить высоту блока',exact:true}).press('End');await expect(page.locator(`[data-block="${id}"] summary`).first()).toHaveAccessibleName('Alpha Beta Gamma');await expect(page.locator(`[data-block="${id}"] summary`).nth(1)).toHaveAccessibleName('Other title');});
test('RES01-06 saved open true false and absent seed local presentation',async({page})=>{const{id}=await seed(page,doc([p('Intro'),section('A',true),section('B',false),section('C')]));await activate(page,id);await expect(surface(page,id).locator('[data-type=detailsContent]').nth(0)).toBeVisible();await expect(surface(page,id).locator('[data-type=detailsContent]').nth(1)).toBeHidden();await expect(surface(page,id).locator('[data-type=detailsContent]').nth(2)).toBeHidden();});
for(const empty of [false,true])test(`RES01-${empty?'08':'07'} unwrap preserves ordered body ${empty?'empty':'marked'} title`,async({page})=>{const{id}=await seed(page,doc([p('Intro'),section(empty?'':'Title',true),p('Tail')]));await activate(page,id);await caret(title(page,id));await menu(page,id);await groupedControl(host(page,id),'button',{name:'Убрать секцию',exact:true}).click();await expect(surface(page,id).locator('[data-rich-section]')).toHaveCount(0);await expect(surface(page,id)).toHaveText(empty?'IntroBodyBody2Tail':'IntroTitleBodyBody2Tail');});
test('RES01-09 autosave and reload retain the edited section',async({page})=>{const{d,id}=await seed(page);await activate(page,id);await caret(title(page,id),6);await page.keyboard.type('Saved ');await awaitSaved(page);await page.keyboard.press('Control+Enter');await page.reload();await activate(page,id);await expect(title(page,id)).toContainText('Alpha Saved Beta');expect(JSON.stringify(await stored(d,id))).toContain('Other body');});
for(const part of ['title','body'])for(const key of ['Enter','Shift+Enter'])test(`RES01-14 ${part} ${key} and CtrlEnter save exactly one break`,async({page})=>{const{d,id}=await seed(page);const before=(await d.snapshot()).blocks.length;await activate(page,id);const target=part==='title'?title(page,id):body(page,id).locator('p').first();await caret(target,2);await page.keyboard.press(key);await page.keyboard.press('Control+Enter');await awaitSaved(page);expect(JSON.stringify(await stored(d,id)).match(/hardBreak/g)).toHaveLength(1);expect((await d.snapshot()).blocks.length).toBe(before);});
test('RES01-15 collapse body caret and keyboard reopen retain control focus',async({page})=>{const{d,id}=await seed(page);await activate(page,id);await caret(body(page,id).locator('p').first(),2);const before=await d.snapshot();const toggle=surface(page,id).locator('.rich-section-toggle').first();await toggle.click();await expect(toggle).toBeFocused();await expect(toggle).toHaveAttribute('aria-expanded','false');await toggle.press('Space');await expect(body(page,id)).toBeVisible();expect(await d.snapshot()).toEqual(before);});
test('RES01-16 boundary Backspace preserves section and trailing paragraph accepts text',async({page})=>{const{id}=await seed(page,doc([p('Intro')]));await activate(page,id);await caret(surface(page,id).locator('p').first(),5);await menu(page,id);await groupedControl(host(page,id),'button',{name:'Вставить секцию',exact:true}).click();await page.keyboard.type('Title');await caret(title(page,id),0);await page.keyboard.press('Backspace');await expect(title(page,id)).toHaveText('Title');await surface(page,id).press('Control+End');await page.keyboard.type('После секции');await expect(surface(page,id).locator(':scope > p').last()).toHaveText('После секции');});
test('RES04-01 one selector in the existing top menu has all seven styles',async({page})=>{const{id}=await seed(page);await activate(page,id);await menu(page,id);await expect(style(page,id)).toHaveCount(1);expect(await style(page,id).locator('option').allTextContents()).toEqual(['Обычный текст','Heading 1','Heading 2','Heading 3','Heading 4','Heading 5','Heading 6']);await expect(surface(page,id).locator('select')).toHaveCount(0);});
test('RES04-01 existing heading shortcuts format only the caret title and consume multirow selection',async({page})=>{const{id}=await seed(page);await activate(page,id);await menu(page,id);await caret(title(page,id),6);for(const level of [1,2,3,4,5,6,0]){await page.keyboard.press(`Control+Alt+${level}`);await expect(style(page,id)).toHaveValue(String(level));await expect(title(page,id)).toHaveText('Alpha Beta Gamma');await expect(title(page,id,1).locator('h3')).toHaveText('Other title');await expect(body(page,id).locator('p').first()).toHaveText('Body');}await surface(page,id).press('Control+a');const before=await surface(page,id).innerHTML();await page.keyboard.press('Control+Alt+2');expect(await surface(page,id).innerHTML()).toBe(before);await expect(style(page,id)).toBeDisabled();});
test('RES04-02 independent titles and new section default ordinary',async({page})=>{const{id}=await seed(page);await activate(page,id);await menu(page,id);await caret(title(page,id),3);await style(page,id).selectOption('2');await caret(title(page,id,1),2);await style(page,id).selectOption('3');await expect(title(page,id).locator('h2')).toHaveText('Alpha Beta Gamma');await expect(title(page,id,1).locator('h3')).toHaveText('Other title');await caret(surface(page,id).locator(':scope > p').last(),2);await groupedControl(host(page,id),'button',{name:'Вставить секцию',exact:true}).click();await expect(style(page,id)).toHaveValue('0');});
test('RES04-03 style only body row and preserve its marks',async({page})=>{const{id}=await seed(page);await activate(page,id);await menu(page,id);await caret(body(page,id).locator('p').first(),2);await style(page,id).selectOption('4');await expect(body(page,id).locator('h4')).toHaveText('Body');await expect(title(page,id).locator('h1,h2,h3,h4,h5,h6')).toHaveCount(0);await expect(title(page,id,1).locator('h3')).toHaveText('Other title');});
for(const input of ['pointer','keyboard'])test(`RES04-04 selector follows caret without mutation ${input}`,async({page})=>{const{d,id}=await seed(page);await activate(page,id);await menu(page,id);const before=await d.snapshot();await caret(title(page,id,1),1);await expect(style(page,id)).toHaveValue('3');if(input==='keyboard')await surface(page,id).press('Control+Home');else await caret(surface(page,id).locator('p').first(),1);await expect(style(page,id)).toHaveValue('0');expect(await d.snapshot()).toEqual(before);});
for(const part of ['title','body row'])test(`RES04-05 restore caret after menu formatting ${part}`,async({page})=>{const{id}=await seed(page);await activate(page,id);await menu(page,id);const target=part==='title'?title(page,id):body(page,id).locator(':scope > :first-child');if(part!=='title'){await caret(target,0,4);await page.keyboard.type('Alpha Beta Gamma');}await caret(target,6);await style(page,id).click();await style(page,id).selectOption('2');await page.keyboard.type('X');await expect(target).toHaveText('Alpha XBeta Gamma');expect(await target.evaluate(el=>getSelection()?.focusOffset)).toBe(7);});
test('RES04-06 multi-row selection disables style without formatting previous target',async({page})=>{const{id}=await seed(page);await activate(page,id);await menu(page,id);await surface(page,id).press('Control+a');await expect(style(page,id)).toBeDisabled();await expect(title(page,id).locator('h2')).toHaveCount(0);});
test('RES04-07 repeated style is no-op and shared undo restores preceding document',async({page})=>{const{d,id}=await seed(page);const before=await stored(d,id);await activate(page,id);await menu(page,id);await caret(title(page,id),6);await style(page,id).selectOption('2');await awaitSaved(page);const revision=(await d.snapshot()).revision;await style(page,id).selectOption('2');await surface(page,id).press('Control+Enter');await awaitSaved(page);expect((await d.snapshot()).revision).toBe(revision);await d.legacy({kind:'history.undo'});expect(await stored(d,id)).toEqual(before);});
test('RES04-08 reload retains independent title and body heading semantics',async({page})=>{const{id}=await seed(page);await activate(page,id);await menu(page,id);await caret(title(page,id),6);await style(page,id).selectOption('2');await surface(page,id).press('Control+Enter');await awaitSaved(page);await page.reload();await groupedControl(host(page,id),'button',{name:'Изменить высоту блока',exact:true}).press('End');await expect(page.locator(`[data-block="${id}"] summary h2`)).toHaveText('Alpha Beta Gamma');await activate(page,id);await expect(title(page,id,1).locator('h3')).toHaveText('Other title');await expect(surface(page,id).locator('[data-type=detailsContent]').nth(1).locator('h4')).toHaveText('Other body');});
test('RES04-09 untouched legacy title is ordinary with no rewrite',async({page})=>{const{d,id}=await seed(page);const before=await d.snapshot();await activate(page,id);await menu(page,id);await caret(title(page,id),2);await expect(style(page,id)).toHaveValue('0');await surface(page,id).press('Control+Enter');await awaitSaved(page);expect(await d.snapshot()).toEqual(before);});
test('RES04-10 unwrap H3 title retains level',async({page})=>{const{id}=await seed(page);await activate(page,id);await menu(page,id);await caret(title(page,id,1),2);await groupedControl(host(page,id),'button',{name:'Убрать секцию',exact:true}).click();await expect(surface(page,id).locator(':scope > h3')).toHaveText('Other title');});
test('RES01-07 unwrap continues typing in the first retained body text',async({page})=>{const content=section('Title',true,3);content.content[1]!.content=[p(''),p('Body'),p('Later')];const{id}=await seed(page,doc([p('Intro'),content,p('Tail')]));await activate(page,id);await menu(page,id);await caret(title(page,id),2);await groupedControl(host(page,id),'button',{name:'Убрать секцию',exact:true}).click();await expect(surface(page,id)).toBeFocused();await page.keyboard.type('X');await expect(surface(page,id).locator(':scope > h3')).toHaveText('Title');await expect(surface(page,id).locator(':scope > p').filter({hasText:'XBody'})).toHaveCount(1);});
for(const move of [false,true])test(`RES04-11 delayed acknowledgement keeps ${move?'newer manual':'original'} caret`,async({page})=>{const{id}=await seed(page);await activate(page,id);await menu(page,id);await caret(title(page,id),6);const hold=await holdRequest(page,p=>p.command!==null&&typeof p.command==='object'&&Reflect.get(p.command,'kind')==='block.content.set',true);await style(page,id).selectOption('2');await expect.poll(hold.entered).toBe(true);if(move)await caret(title(page,id),16);hold.release();await awaitSaved(page);await page.keyboard.type('X');await expect(title(page,id)).toHaveText(move?'Alpha Beta GammaX':'Alpha XBeta Gamma');await hold.dispose();});
test('RES04-12 narrow wrapping and inline hardBreak keep the logical row target',async({page})=>{const{id}=await seed(page,doc([p('Intro'),{type:'details',attrs:{open:true},content:[{type:'detailsSummary',content:[{type:'text',text:'Alpha Beta Gamma'},{type:'hardBreak'},{type:'text',text:'Wrapped '.repeat(35)}]},{type:'detailsContent',content:[p('Unchanged')]}]},p('Tail')]));await page.setViewportSize({width:480,height:800});await activate(page,id);await menu(page,id);await caret(title(page,id),20);await style(page,id).selectOption('2');await expect(title(page,id).locator('h2')).toContainText('Wrapped');await expect(title(page,id).locator('br')).toHaveCount(1);await expect(body(page,id)).toHaveText('Unchanged');});
test('RES01-12 rejected save retains independently styled draft and explicit Retry saves once',async({page})=>{const{d,id}=await seed(page);const before=await stored(d,id);let reject=true,accepted=0;await page.route('**/local/editor',async route=>{const raw:unknown=route.request().postDataJSON();if(raw&&typeof raw==='object'&&'command'in raw&&raw.command&&typeof raw.command==='object'&&Reflect.get(raw.command,'kind')==='block.content.set'&&Reflect.get(raw.command,'uuid')===id){if(reject){await route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:'section save blocked'})});return;}accepted++;}await route.continue();});await activate(page,id);await menu(page,id);await caret(title(page,id),6);await style(page,id).selectOption('2');await caret(body(page,id).locator('p').first(),2);await style(page,id).selectOption('4');await expect(groupedControl(page,'alert').filter({hasText:'section save blocked'})).toBeVisible();expect(await stored(d,id)).toEqual(before);await expect(title(page,id).locator('h2')).toBeVisible();await expect(body(page,id).locator('h4')).toBeVisible();reject=false;await groupedControl(page,'button',{name:/Повторить/}).first().click();await awaitSaved(page);expect(accepted).toBe(1);expect(JSON.stringify(await stored(d,id))).toContain('"level":2');});
test('RES01-07 dirty unwrap uses editor undo and retains the same editing pass',async({page})=>{const{d,id}=await seed(page);const before=await stored(d,id);await activate(page,id);await menu(page,id);await caret(title(page,id),6);const hold=await holdRequest(page,p=>p.command!==null&&typeof p.command==='object'&&Reflect.get(p.command,'kind')==='block.content.set');await groupedControl(host(page,id),'button',{name:'Убрать секцию',exact:true}).click();await expect(surface(page,id)).toHaveCount(1);await page.keyboard.press('Control+z');await expect(title(page,id)).toHaveText('Alpha Beta Gamma');await expect(surface(page,id)).toBeFocused();hold.release();await awaitSaved(page);expect(await stored(d,id)).toEqual(before);await hold.dispose();});
test('RES01-13 stale save preserves foreign authority and recoverable styled draft',async({page})=>{const{d,id}=await seed(page);await activate(page,id);await menu(page,id);const hold=await holdRequest(page,p=>p.command!==null&&typeof p.command==='object'&&Reflect.get(p.command,'kind')==='block.content.set'&&Reflect.get(p.command,'uuid')===id);await caret(title(page,id),6);await style(page,id).selectOption('2');await expect.poll(hold.entered).toBe(true);await d.legacy({kind:'block.update',uuid:id,content:'Foreign writer'});const foreign=await d.snapshot();hold.release();await expect(groupedControl(page,'alert').filter({hasText:/STALE/})).toBeVisible();expect(await d.snapshot()).toEqual(foreign);await expect(title(page,id).locator('h2')).toHaveText('Alpha Beta Gamma');await hold.dispose();});
for(const context of ['ordinary page','journal day','event field'])test(`RES01-17 independent disclosure and block presentation ${context}`,async({page})=>{const{d,id}=await seedContext(page,context);const child=(await d.legacy({kind:'block.insert',parent:id,content:'Child'})).focus!;await page.reload();await activate(page,id);const before=await d.snapshot();await surface(page,id).locator('.rich-section-toggle').first().click();await expect(body(page,id)).toBeHidden();await surface(page,id).locator('.rich-section-toggle').first().click();await expect(body(page,id)).toBeVisible();await expect(surface(page,id)).toContainText('Other body');await page.setViewportSize({width:480,height:800});if(context==='journal day'){const resize=groupedControl(host(page,id),'button',{name:'Изменить высоту блока',exact:true});await resize.press('End');}else if(context==='ordinary page'){await menu(page,id);await groupedControl(host(page,id),'button',{name:'Развернуть блок на весь экран',exact:true}).click();}await surface(page,id).focus();await expect(body(page,id)).toBeVisible();expect((await d.snapshot()).blocks.find(b=>b.uuid===child)?.parent).toBe(id);expect(await d.snapshot()).toEqual(before);});
