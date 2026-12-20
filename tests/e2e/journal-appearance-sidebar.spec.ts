import {expect,test,type Page} from '@playwright/test';
import {documentToPlainText,parseRichDocument,type EditorCommand,type EditorReply} from '@tessera-ts/domain';
import {groupedControl} from '../support/editor-menu.js';

const separator=(page:Page)=>page.getByRole('separator',{name:'Изменить ширину боковой панели',exact:true});
const sidebarWidth=(page:Page)=>page.locator('.sidebar').evaluate(el=>el.getBoundingClientRect().width);
const settled=(page:Page)=>page.locator('.sidebar').evaluate(async el=>{await Promise.all(el.getAnimations().map(a=>a.finished));});
async function snapshot(page:Page):Promise<EditorReply>{const r=await page.request.post('/local/editor',{data:null});expect(r.ok()).toBe(true);return await r.json() as EditorReply;}
async function command(page:Page,command:EditorCommand){const before=await snapshot(page);const r=await page.request.post('/local/editor',{data:{operationId:crypto.randomUUID(),revision:before.snapshot.revision,command}});expect(r.ok()).toBe(true);return await r.json() as EditorReply;}
async function seed(page:Page,lines:number,italic=false,kind:'note'|'meeting'|'task'='note'){
 await page.goto('/');const day=(await command(page,{kind:'journal.open',date:'2026-10-14'})).focus!;
 const richDocument={type:'doc',schema:1,content:Array.from({length:lines},(_,i)=>({type:'paragraph',content:[{type:'text',text:`Кириллица: встреча и заметки ${i}`,...(italic?{marks:[{type:'italic'}]}:{})}]}))};
 const id=(await command(page,{kind:'block.insert',parent:day,content:documentToPlainText(parseRichDocument(richDocument)),document:richDocument})).focus!;
 if(kind!=='note')await command(page,{kind:'block.metadata.set',uuid:id,patch:{kind}});
 await page.goto('/journal/2026-10-14');const row=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);await expect(row).toBeVisible();await page.evaluate(()=>document.fonts.ready.then(()=>undefined));return row;
}
async function resize(page:Page,x:number){const b=(await separator(page).boundingBox())!;await page.mouse.move(b.x+b.width/2,b.y+100);await page.mouse.down();await page.mouse.move(x,b.y+100,{steps:5});await page.mouse.up();await settled(page);}

test('appearance: neutral journal hover, 16px blocks and shared delayed edge accent',async({page})=>{
 for(const lines of [1,5,30]){
  const row=await seed(page,lines),surface=row.locator('.rich-block'),edge=row.locator('.basic-resize-edge');const before=await snapshot(page);
  await expect(surface).toHaveCSS('font-size','16px');await expect(surface).toHaveCSS('font-family','Inter');
  if(lines>1)await surface.click({position:{x:40,y:12}});
  const h=await surface.evaluate(el=>el.getBoundingClientRect().height);await surface.hover();
  await expect(row.locator('.basic-block-view')).toHaveCSS('border-radius','0px');
  const brush=await row.locator('.basic-block-view').evaluate(el=>getComputedStyle(el).backgroundImage);expect(brush).toBe('none');
  const handle=separator(page);await handle.hover();await expect.poll(()=>handle.evaluate(el=>getComputedStyle(el,'::after').backgroundColor)).toBe('rgb(89, 122, 97)');
  await edge.hover();await page.waitForTimeout(250);expect(await edge.evaluate(el=>getComputedStyle(el,'::after').backgroundColor)).toBe('rgb(228, 233, 222)');
  await expect.poll(()=>edge.evaluate(el=>getComputedStyle(el,'::after').backgroundColor)).toBe('rgb(89, 122, 97)');
  expect(await surface.evaluate(el=>el.getBoundingClientRect().height)).toBe(h);expect(await snapshot(page)).toEqual(before);
 }
 await page.screenshot({path:test.info().outputPath('sage-journal.png')});
});

test('typography: offline local normal and italic Inter actually renders Cyrillic',async({page,context})=>{
 const fonts:string[]=[];page.on('response',r=>{if(r.url().endsWith('.woff2')&&r.ok())fonts.push(r.url());});
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 for(const italic of [false,true]){
  const row=await seed(page,1,italic),surface=row.locator('.rich-block');await expect(surface).toHaveCSS('font-family','Inter');
  const selector=`[data-uuid="${await row.getAttribute('data-uuid')}"] .rich-block ${italic?'em':'p'}`;
  const session=await context.newCDPSession(page);await session.send('DOM.enable');await session.send('CSS.enable');
  const {root}=await session.send('DOM.getDocument');const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector});expect(nodeId).toBeGreaterThan(0);
  const rendered=await session.send('CSS.getPlatformFontsForNode',{nodeId});expect(rendered.fonts.length).toBeGreaterThan(0);for(const font of rendered.fonts){expect(font.isCustomFont).toBe(true);expect(font.familyName).toMatch(/Inter/);}
  await session.detach();await surface.click();await expect(row.locator('[contenteditable=true]')).toHaveCSS('font-size','16px');await surface.press('Control+Enter');
 }
 expect(fonts.some(url=>url.includes('InterVariable.woff2'))).toBe(true);expect(fonts.some(url=>url.includes('InterVariable-Italic.woff2'))).toBe(true);
 const license=await page.request.get('/fonts/Inter-OFL.txt');expect(license.ok()).toBe(true);expect(await license.text()).toContain('SIL OPEN FONT LICENSE');
 await page.reload();await page.evaluate(()=>document.fonts.ready.then(()=>undefined));expect(await page.evaluate(()=>document.fonts.check('16px Inter','Кириллица'))).toBe(true);
});

test('journal text: notes, meetings and tasks share 16px text and 24px lines',async({page})=>{
 for(const kind of ['note','meeting','task'] as const){
  const row=await seed(page,2,false,kind);
  const before=await snapshot(page);
  const expectTypography=async(editing:boolean)=>{
   const selector=editing?'.rich-block[contenteditable=true] > p':'.rich-block.rich-readonly > p';
   const text=row.locator(selector).first();
   await expect(text).toHaveCSS('font-family','Inter');
   await expect(text).toHaveCSS('font-size','16px');
   await expect(text).toHaveCSS('line-height','24px');
  };
  await expectTypography(false);
  await row.locator('.rich-block').click();
  await expectTypography(true);
  await row.locator('[contenteditable=true]').press('Control+Enter');
  await expectTypography(false);
  await row.locator('.journal-bullet').click();
  await expect(page.getByTestId('block-row')).toHaveCount(1);
  await expectTypography(true);
  const editor=row.locator('[contenteditable=true]');
  await editor.press('Control+Shift+P');
  await expect(groupedControl(row,'spinbutton',{name:'Размер шрифта',exact:true})).toHaveValue('16');
  await editor.press('Control+Enter');
  await expectTypography(false);
  expect((await snapshot(page)).snapshot.revision).toBe(before.snapshot.revision);
 }
});

test('journal spacing: one-line siblings start 31px apart at each depth',async({page})=>{
 const date='2037-03-16';
 await page.goto('/');
 const day=(await command(page,{kind:'journal.open',date})).focus!;
 async function addSiblings(parent:string){
  const rows=[];
  for(const [kind,text] of [['note','Заметка'],['meeting','Встреча'],['task','Задача']] as const){
   const uuid=(await command(page,{kind:'block.insert',parent,content:text})).focus!;
   if(kind!=='note')await command(page,{kind:'block.metadata.set',uuid,patch:{kind}});
   rows.push({uuid,row:page.locator(`[data-testid=block-row][data-uuid="${uuid}"]`)});
  }
  return rows;
 }
 const root=await addSiblings(day);
 const nested=await addSiblings(root[2]!.uuid);
 await page.goto('/journal/'+date);
 await page.evaluate(()=>document.fonts.ready.then(()=>undefined));
 const before=await snapshot(page);
 const start=(item:typeof root[number])=>item.row.locator('.rich-block p').first();
 const rowTop=async(item:typeof root[number])=>(await item.row.boundingBox())!.y;
 const expectLayout=async()=>{
  for(const group of [root,nested]){
   for(const item of group){
    await expect(item.row).toHaveCSS('height','31px');
    await expect(start(item)).toHaveCSS('line-height','24px');
   }
   for(let i=1;i<group.length;i++){
    expect(await rowTop(group[i]!)-await rowTop(group[i-1]!)).toBeCloseTo(31,2);
   }
  }
  expect((await start(nested[0]!).boundingBox())!.x-(await start(root[0]!).boundingBox())!.x).toBeCloseTo(31,2);
  expect(await rowTop(nested[0]!)-await rowTop(root[2]!)).toBeCloseTo(31,2);
 };
 await expectLayout();
 for(const item of [...root,...nested]){
  await start(item).click();
  const editor=item.row.locator('[contenteditable=true]');
  await expect(editor).toBeFocused();
  await expect(item.row.getByRole('toolbar')).toHaveCount(0);
  await expectLayout();
  await editor.press('Control+Enter');
  await expect(editor).toHaveCount(0);
 }
 expect((await snapshot(page)).snapshot.revision).toBe(before.snapshot.revision);
});

test('navigation: double-click restores chosen width and persists visibility without graph writes',async({page})=>{
 await page.goto('/journal/2026-10-14');await expect(separator(page)).toBeVisible();await resize(page,450);const width=await sidebarWidth(page),before=await snapshot(page),url=page.url();
 await separator(page).click();await settled(page);expect(await sidebarWidth(page)).toBe(width);
 await separator(page).dblclick();await expect.poll(()=>sidebarWidth(page)).toBe(0);await expect(separator(page)).toBeVisible();
 const hit=(await separator(page).boundingBox())!,rail=(await page.locator('.activity-bar').boundingBox())!;expect(hit.x).toBeGreaterThanOrEqual(rail.x+rail.width-1);
 await separator(page).dblclick();await settled(page);expect(await sidebarWidth(page)).toBeCloseTo(width,0);expect(page.url()).toBe(url);
 await separator(page).dblclick();await page.reload();await expect.poll(()=>sidebarWidth(page)).toBe(0);await separator(page).dblclick();await expect.poll(()=>sidebarWidth(page)).toBeGreaterThan(0);expect(await snapshot(page)).toEqual(before);
});

test('navigation: section widths, zoom, keyboard and blocked optional storage',async({page})=>{
 await page.goto('/journal');await resize(page,440);const journal=await sidebarWidth(page);const nav=page.getByRole('navigation',{name:'Разделы'});
 await nav.getByRole('link',{name:'База знаний',exact:true}).click();await resize(page,360);const knowledge=await sidebarWidth(page);
 await separator(page).dblclick();await nav.getByRole('link',{name:'Журнал',exact:true}).click();await expect.poll(()=>sidebarWidth(page)).toBe(0);
 await separator(page).focus();await page.keyboard.press('Enter');await settled(page);expect(await sidebarWidth(page)).toBeCloseTo(journal,0);
 await nav.getByRole('link',{name:'База знаний',exact:true}).click();await settled(page);expect(await sidebarWidth(page)).toBeCloseTo(knowledge,0);
 await page.evaluate(()=>{document.documentElement.style.zoom='1.3';window.dispatchEvent(new Event('resize'));});await resize(page,460);const zoomed=await sidebarWidth(page);
 await separator(page).dblclick();await expect.poll(()=>sidebarWidth(page)).toBe(0);await separator(page).dblclick();await settled(page);expect(await sidebarWidth(page)).toBeCloseTo(zoomed,0);
 await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('optional storage blocked');};});await separator(page).focus();await page.keyboard.press('Space');await expect.poll(()=>sidebarWidth(page)).toBe(0);await page.keyboard.press('Space');await expect.poll(()=>sidebarWidth(page)).toBeGreaterThan(0);
 await expect(page.locator('body')).not.toHaveClass(/sidebar-resizing/);
});

test('navigation: narrow overlay retains existing controls and omits divider',async({page})=>{
 await page.goto('/knowledge');await separator(page).dblclick();await expect.poll(()=>sidebarWidth(page)).toBe(0);await page.setViewportSize({width:400,height:800});await expect(separator(page)).toHaveCount(0);
 await page.getByRole('button',{name:'Поиск на панели'}).click();await expect(page.getByRole('textbox',{name:'Поиск',exact:true})).toBeFocused();await page.getByRole('button',{name:'Закрыть навигатор'}).click();await page.setViewportSize({width:1280,height:720});await expect(separator(page)).toBeVisible();await expect.poll(()=>sidebarWidth(page)).toBe(0);
});
