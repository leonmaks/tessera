import { expect, test, type Page } from '@playwright/test';
import { documentToPlainText, parseRichDocument, type EditorCommand, type EditorReply } from '@tessera-ts/domain';
import { awaitSaved } from '../support/save-state.js';
import { ProjectJournalDriver } from '../support/project-journal-ui.js';
const p = (text: string) => ({ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] });
const doc = (...content: unknown[]) => ({ type: 'doc', schema: 1, content });
async function snapshot(page: Page): Promise<EditorReply> { const response=await page.request.post('/local/editor',{data:null}); expect(response.ok()).toBe(true); return await response.json() as EditorReply; }
async function command(page: Page, command: EditorCommand): Promise<EditorReply> { const before=await snapshot(page); const response=await page.request.post('/local/editor',{data:{operationId:crypto.randomUUID(),revision:before.snapshot.revision,command}}); expect(response.ok()).toBe(true); return await response.json() as EditorReply; }
async function seed(page: Page, documents: unknown[]) {
  await page.goto('/'); const day=(await command(page,{kind:'journal.open',date:'2026-10-14'})).focus!;
  const ids: string[]=[];
  for(const document of documents) ids.push((await command(page,{kind:'block.insert',parent:day,content:documentToPlainText(parseRichDocument(document)),document})).focus!);
  await page.goto('/journal/2026-10-14');
  for(const id of ids) await expect(surface(page,id)).toBeVisible();
  return ids;
}
const row=(page:Page,id:string)=>page.locator(`[data-testid="block-row"][data-uuid="${id}"]`);
const surface=(page:Page,id:string)=>page.locator(`[data-block="${id}"]`);
const view=(page:Page,id:string)=>row(page,id).locator('.basic-block-view');
const toggle=(page:Page,id:string)=>row(page,id).locator('.basic-text-disclosure > summary');
const edge=(page:Page,id:string)=>row(page,id).getByRole('button',{name:'Изменить высоту блока',exact:true});
const multi=()=>doc(p('Первая строка'),p('Вторая строка'),p('Последняя строка'));

async function descendantCenter(page:Page,id:string) {
 return row(page,id).locator('.basic-descendants > summary').evaluate(el=>{
  const box=el.getBoundingClientRect(),scale=box.width/(el as HTMLElement).offsetWidth;
  return box.x+parseFloat(getComputedStyle(el,'::before').width)*scale/2;
 });
}
async function descendantGuideAxis(page:Page,child:string,level:number) {
 const box=(await row(page,child).locator('.basic-level-guide').nth(level).boundingBox())!;
 return box.x+box.width/2;
}

test('descendant triangle center follows its own guide at every depth in reading editing and zoom',async({page})=>{
 const [root,child,grand,leaf]=await seed(page,[multi(),multi(),multi(),doc(p('Лист'))]);
 for(const [parent,nested] of [[root!,child!],[child!,grand!],[grand!,leaf!]])await command(page,{kind:'block.move',uuids:[nested!],target:parent!,placement:'inside'});
 await page.reload();const before=await snapshot(page);
 await expect(row(page,leaf!).locator('.basic-descendants')).toHaveCount(0);
 for(const zoom of [1,1.3]) {
  await page.evaluate(zoom=>{document.documentElement.style.zoom=String(zoom);},zoom);
  for(const [parent,nested,level] of [[root!,child!,0],[child!,grand!,1],[grand!,leaf!,2]] as const) {
   const marker=row(page,parent).locator('.basic-descendants > summary'),footer=row(page,parent).locator('.basic-block-controls');
   const axis=await descendantGuideAxis(page,nested,level);
   for(const editing of [false,true]) {
    if(editing){await surface(page,parent).click({position:{x:35,y:12}});await expect(surface(page,parent)).toHaveAttribute('contenteditable','true');await surface(page,parent).evaluate(el=>Reflect.set(window,'__guideEditor',el));await surface(page,parent).press('Control+Shift+P');await expect(row(page,parent).getByRole('toolbar')).toBeVisible();}
    const dates=await footer.locator('.basic-block-timestamps').textContent();
    expect(await descendantCenter(page,parent)).toBeCloseTo(axis,0);
    await marker.press('Space');await expect(row(page,nested)).toHaveCount(0);await expect(marker).toHaveAttribute('aria-expanded','false');expect(await descendantCenter(page,parent)).toBeCloseTo(axis,0);
    await marker.press('Enter');await expect(row(page,nested)).toBeVisible();await expect(marker).toHaveAttribute('aria-expanded','true');expect(await descendantCenter(page,parent)).toBeCloseTo(await descendantGuideAxis(page,nested,level),0);
    expect(await footer.locator('.basic-block-timestamps').textContent()).toBe(dates);await expect(footer).toHaveCSS('height','20px');
    if(editing){expect(await surface(page,parent).evaluate(el=>Reflect.get(window,'__guideEditor')===el)).toBe(true);await surface(page,parent).press('Control+Shift+P');await surface(page,parent).press('Control+Enter');}
   }
   await dragEdge(page,parent,40);expect(await descendantCenter(page,parent)).toBeCloseTo(await descendantGuideAxis(page,nested,level),0);
  }
  await page.locator('main').evaluate(el=>{el.scrollTop=0;});await page.screenshot({path:test.info().outputPath(`descendant-axis-${zoom}.png`),fullPage:true});
 }
 expect(await snapshot(page)).toEqual(before);
});

test('OPFS timestamp projection persists authoritative block dates across replay and reopen',async({page})=>{
 await page.goto('/');
 const result=await page.evaluate(async()=>{
  const worker=new Worker('/src/browser-sqlite.worker.ts',{type:'module'}),graphName=`timestamps-${crypto.randomUUID()}`;
  const invoke=(payload:Record<string,unknown>)=>new Promise<EditorReply>((resolve,reject)=>{
   const id=crypto.randomUUID(),timeout=setTimeout(()=>reject(new Error('timestamp worker timeout')),15000);
   const listen=(event:MessageEvent)=>{if(event.data?.id!==id)return;clearTimeout(timeout);worker.removeEventListener('message',listen);if(!event.data.ok)reject(new Error(String(event.data.error)));else resolve(event.data.result as EditorReply);};
   worker.addEventListener('message',listen);worker.postMessage({id,graphName,...payload});
  });
  const read=()=>invoke({query:{name:'workspace.identity',input:{}}});
  try {
   let state=await read();
   const page=await invoke({command:{operationId:crypto.randomUUID(),revision:state.snapshot.revision,command:{kind:'page.create',title:'OPFS metadata'}}});state=page;
   const inserted=await invoke({command:{operationId:crypto.randomUUID(),revision:state.snapshot.revision,command:{kind:'block.insert',parent:page.focus!,content:'Before'}}});
   const uuid=inserted.focus!,created=inserted.snapshot.blocks.find(block=>block.uuid===uuid)!;
   const request={operationId:crypto.randomUUID(),revision:inserted.snapshot.revision,command:{kind:'block.update',uuid,content:'After'}};
   const edited=await invoke({command:request}),replayed=await invoke({command:request}),observed=await read();
   await invoke({close:true});const reopened=await read();
   return {created,edited:edited.snapshot.blocks.find(block=>block.uuid===uuid)!,replayed:replayed.snapshot,observed:observed.snapshot,reopened:reopened.snapshot};
  } finally {await invoke({close:true});worker.terminate();}
 });
 expect(Number.isSafeInteger(result.created.createdAt)).toBe(true);expect(result.created.createdAt).toBeGreaterThan(0);expect(result.created.updatedAt).toBeGreaterThanOrEqual(result.created.createdAt!);
 expect(result.edited).toMatchObject({uuid:result.created.uuid,content:'After',createdAt:result.created.createdAt});expect(result.edited.updatedAt).toBeGreaterThanOrEqual(result.created.updatedAt!);
 expect(result.replayed).toEqual(result.observed);
 expect(result.reopened.pages).toEqual(result.observed.pages);expect(result.reopened.blocks).toEqual(result.observed.blocks);expect(result.reopened.revision).toBe(result.observed.revision);
 expect(result.observed.canUndo).toBe(true);expect(result.reopened.canUndo).toBe(false);expect(result.reopened.canRedo).toBe(false);
});

async function dragEdge(page:Page,id:string,distance:number) { await edge(page,id).scrollIntoViewIfNeeded(); const b=(await edge(page,id).boundingBox())!; await page.mouse.move(b.x+b.width/2,b.y+b.height/2); await page.mouse.down(); await page.mouse.move(b.x+b.width/2,b.y+b.height/2+distance,{steps:4}); await page.mouse.up(); }

test('block control panel stays twenty pixels below text with real timestamps and descendant actions',async({page})=>{
 const [parent,long,mult,child]=await seed(page,[doc(p('Короткая')),doc(p('Длинная строка '.repeat(45))),multi(),doc(p('Лист'))]);
 await command(page,{kind:'block.move',uuids:[child!],target:parent!,placement:'inside'});await page.reload();
 const before=await snapshot(page),footer=(id:string)=>row(page,id).locator('.basic-block-controls');
 const ruleColor=await row(page,child!).locator('.basic-level-guide').last().evaluate(el=>getComputedStyle(el).borderLeftColor);
 expect(ruleColor).toBe('rgb(228, 233, 222)');
 const footerColor=await page.locator('.document > .breadcrumb').evaluate(el=>getComputedStyle(el).color);
 expect(footerColor).toBe('rgb(124, 139, 113)');
 await page.mouse.move(0,0);
 await expect.poll(()=>edge(page,parent!).evaluate(el=>getComputedStyle(el,'::after').backgroundColor)).toBe(ruleColor);
 const format=(value:number)=>{
  const parts=new Intl.DateTimeFormat('sv-SE',{year:'2-digit',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value));
  const get=(type:string)=>parts.find(part=>part.type===type)!.value;
  return `${get('year')}.${get('month')}.${get('day')} ${get('hour')}:${get('minute')}`;
 };
 const check=async(id:string)=>{
  const block=(await snapshot(page)).snapshot.blocks.find(block=>block.uuid===id)!;
  const f=footer(id);await expect(f).toHaveCount(1);await expect(f).toHaveCSS('height','20px');
  const metadata=f.locator('.basic-block-timestamps');
  for(const text of [metadata,...await metadata.locator('span,time').all()]) {
   await expect(text).toHaveCSS('font-size','8px');await expect(text).toHaveCSS('color',footerColor);
  }
  if(await f.locator('.basic-descendants').count())expect(await f.locator('summary').evaluate(el=>getComputedStyle(el,'::before').backgroundColor)).toBe(footerColor);
  await expect(f).toContainText(`Создан: ${format(block.createdAt!)}`);await expect(f).toContainText(`Изменен: ${format(block.updatedAt!)}`);
  await expect(f.locator('time').first()).toHaveAttribute('datetime',new Date(block.createdAt!).toISOString());await expect(f.locator('time').last()).toHaveAttribute('datetime',new Date(block.updatedAt!).toISOString());
  const fb=(await f.boundingBox())!,text=(await surface(page,id).boundingBox())!,wrap=(await view(page,id).boundingBox())!;
  expect(fb.y).toBeCloseTo(text.y+text.height,0);expect(fb.x).toBeCloseTo(wrap.x,0);expect(fb.width).toBeCloseTo(wrap.width,0);expect(text.x).toBeCloseTo(wrap.x,0);
  const labels=(await f.locator('.basic-block-timestamps').boundingBox())!;expect(fb.x+fb.width-labels.x-labels.width).toBeLessThanOrEqual(5);
 };
 for(const id of [parent!,long!,mult!,child!])await check(id);
 await expect(footer(parent!).locator('.basic-descendants')).toHaveCount(1);await expect(footer(child!).locator('.basic-descendants')).toHaveCount(0);
 const marker=()=>footer(parent!).locator('summary');await marker().click();await expect(row(page,child!)).toHaveCount(0);await check(parent!);await marker().press('Enter');await expect(row(page,child!)).toBeVisible();await check(parent!);await marker().press('Space');await expect(row(page,child!)).toHaveCount(0);await marker().click();await expect(row(page,child!)).toBeVisible();
 await page.screenshot({path:test.info().outputPath('block-control-panel-reading.png'),fullPage:true});
 await dragEdge(page,mult!,80);const chosen=(await surface(page,mult!).boundingBox())!.height;await check(mult!);
 await surface(page,mult!).click({position:{x:30,y:12}});const editor=surface(page,mult!);await expect(editor).toHaveAttribute('contenteditable','true');await editor.evaluate(el=>Reflect.set(window,'__panelEditor',el));
 await editor.press('Control+Shift+P');await expect(row(page,mult!).getByRole('toolbar')).toBeVisible();await check(mult!);
 expect(await editor.evaluate(el=>Reflect.get(window,'__panelEditor')===el)).toBe(true);
 await editor.press('Control+Shift+P');await edge(page,mult!).dblclick();await expect(view(page,mult!)).toHaveAttribute('data-basic-height-mode','auto');await edge(page,mult!).dblclick();await expect(view(page,mult!)).toHaveAttribute('data-basic-height-mode','fixed');expect((await surface(page,mult!).boundingBox())!.height).toBeCloseTo(chosen,0);await check(mult!);
 await page.screenshot({path:test.info().outputPath('block-control-panel-editing.png'),fullPage:true});
 await editor.press('Control+Enter');expect(await snapshot(page)).toEqual(before);
 await surface(page,mult!).click({position:{x:30,y:12}});await surface(page,mult!).fill('Сохранённое изменение');await surface(page,mult!).press('Control+Enter');await awaitSaved(page);
 const saved=(await snapshot(page)).snapshot.blocks.find(block=>block.uuid===mult!)!,original=before.snapshot.blocks.find(block=>block.uuid===mult!)!;
 expect(saved.createdAt).toBe(original.createdAt);expect(saved.updatedAt).toBeGreaterThan(original.updatedAt!);await check(mult!);
 await page.reload();await check(mult!);expect((await snapshot(page)).snapshot.blocks.find(block=>block.uuid===mult!)).toEqual(saved);
});

test('chosen height and full-width square resize edge survive editing focus navigation and reload',async({page})=>{
  const [id,other]=await seed(page,[doc(...Array.from({length:15},(_,i)=>p(`Строка ${i}`))),doc(p('Другой блок'))]);
  const before=await snapshot(page);
  await dragEdge(page,id!,105);const chosen=(await surface(page,id!).boundingBox())!.height;
  await surface(page,id!).click({position:{x:20,y:15}});
  await expect(row(page,id!).locator('[contenteditable=true]')).toBeVisible();
  await expect(edge(page,id!)).toHaveCount(1);
  expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  for(const active of [true,false,true]) {
    if(active)await surface(page,id!).click({position:{x:20,y:15}});else await surface(page,other!).click();
    await edge(page,id!).hover();
    await expect.poll(()=>edge(page,id!).evaluate(el=>({height:getComputedStyle(el,'::after').height,left:getComputedStyle(el,'::after').left,right:getComputedStyle(el,'::after').right,color:getComputedStyle(el,'::after').backgroundColor}))).toEqual({height:'3px',left:'0px',right:'0px',color:'rgb(89, 122, 97)'});
    const corners=await view(page,id!).evaluate(el=>{const c=getComputedStyle(el);return [c.borderTopLeftRadius,c.borderTopRightRadius,c.borderBottomLeftRadius,c.borderBottomRightRadius];});
    expect(corners).toEqual(['0px','0px','0px','0px']);
    expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  }
  await edge(page,id!).dblclick();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','full');
  await edge(page,id!).dblclick();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');
  expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  await page.getByRole('link',{name:'Проекты',exact:true}).click();await page.getByRole('link',{name:'Журнал',exact:true}).first().click();
  await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');
  await page.reload();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');
  expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  expect(await snapshot(page)).toEqual(before);
});

test('text-end triangle only for clipped text expands all and returns to chosen height in editing',async({page})=>{
  const [short,id]=await seed(page,[doc(p('Всё видно')),doc(...Array.from({length:90},(_,i)=>p(i===89?'Последняя строка':`Строка ${i} ${'текст '.repeat(25)}`)))]);
  const before=await snapshot(page);
  const disclosure=()=>row(page,id!).locator('.basic-text-disclosure > summary');
  await expect(row(page,short!).locator('.basic-text-disclosure')).toHaveCount(0);
  await expect(row(page,id!).locator('.content-fold-toggle,.block-expand')).toHaveCount(0);
  await dragEdge(page,id!,97);const chosen=(await surface(page,id!).boundingBox())!.height;
  await expect(disclosure()).toHaveAttribute('data-direction','right');
  await expect(disclosure()).toHaveCSS('color','rgb(148, 163, 184)');
  await disclosure().click();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','full');
  await expect(disclosure()).toHaveCount(0);
  expect((await surface(page,id!).boundingBox())!.height).toBeGreaterThan(2000);
  await surface(page,id!).locator('p').first().click();const editor=row(page,id!).locator('[contenteditable=true]');
  await expect(disclosure()).toHaveAttribute('data-direction','left');
  await editor.evaluate(el=>Reflect.set(window,'__heightEditor',el));
  await disclosure().scrollIntoViewIfNeeded();
  const marker=(await disclosure().boundingBox())!,last=await editor.locator('p').last().evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);const b=r.getBoundingClientRect();return {right:b.right,top:b.top,bottom:b.bottom};});
  expect(marker.x).toBeGreaterThanOrEqual(last.right);expect(marker.x-last.right).toBeLessThan(8);
  expect(marker.y+marker.height/2).toBeGreaterThan(last.top);expect(marker.y+marker.height/2).toBeLessThan(last.bottom);
  await disclosure().click();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');
  expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  expect(await editor.evaluate(el=>Reflect.get(window,'__heightEditor')===el)).toBe(true);await expect(editor).toBeFocused();
  await edge(page,id!).dblclick();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','full');
  await edge(page,id!).dblclick();expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  expect(await snapshot(page)).toEqual(before);
});

test('text-end disclosure tracks fitting content width font and editing without serializing controls',async({page})=>{
  const [id]=await seed(page,[multi()]);
  const marker=()=>row(page,id!).locator('.basic-text-disclosure > summary');
  await expect(marker()).toHaveAttribute('data-direction','right');
  const first=await surface(page,id!).locator('p').first().evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);return r.getBoundingClientRect().right;});
  expect((await marker().boundingBox())!.x-first).toBeGreaterThanOrEqual(0);expect((await marker().boundingBox())!.x-first).toBeLessThan(8);
  await dragEdge(page,id!,130);await expect(marker()).toHaveCount(0);
  await surface(page,id!).click({position:{x:20,y:15}});const editor=row(page,id!).locator('[contenteditable=true]');
  await expect(marker()).toHaveCount(0);await editor.press('Control+End');await page.keyboard.press('Enter');await page.keyboard.type('Новая строка '.repeat(60));await awaitSaved(page);
  await expect(marker()).toHaveAttribute('data-direction','right');await expect(editor.locator('summary,button')).toHaveCount(0);
  await editor.press('Control+Enter');await awaitSaved(page);const saved=(await snapshot(page)).snapshot.blocks.find(b=>b.uuid===id)!;
  expect(saved.content).toContain('Новая строка');expect(saved.content).not.toContain('Показать полный текст');
  await page.addStyleTag({content:'.basic-block-view .rich-block {font-size:22px}'});await expect(marker()).toHaveAttribute('data-direction','right');
  await page.screenshot({path:test.info().outputPath('journal-height-and-triangle.png'),fullPage:true});
});

test('keyboard presentation gestures inside an active rich block do not normalize its document',async({page})=>{
  const [id]=await seed(page,[doc({type:'bulletList',content:[{type:'listItem',content:[p('Первый пункт')]},{type:'listItem',content:[p('Второй пункт')]}]},{...p('Последняя строка'),attrs:{align:'center'}})]);
  const before=await snapshot(page);
  await dragEdge(page,id!,20);await toggle(page,id!).click();await surface(page,id!).locator('li').first().click();
  const editor=row(page,id!).locator('[contenteditable=true]');
  await toggle(page,id!).focus();await page.keyboard.press('Space');
  await edge(page,id!).focus();await page.keyboard.press('Enter');await page.keyboard.press('ArrowDown');await page.keyboard.press('End');
  await editor.press('Control+Enter');await awaitSaved(page);
  expect(await snapshot(page)).toEqual(before);
});

test('restored journal selection and row drop are inert while ordinary page selection remains available',async({page})=>{
  const [first,second]=await seed(page,[multi(),multi()]);
  const day=(await snapshot(page)).snapshot.pages.find(entry=>entry.journalDate==='2026-10-14')!.uuid;
  const ordinary=(await command(page,{kind:'page.create',title:`Ordinary ${crypto.randomUUID()}`})).focus!;
  const block=(await command(page,{kind:'block.insert',parent:ordinary,content:'Ordinary block'})).focus!;
  await page.goto(`/pages/${ordinary}`); await row(page,block).getByRole('button',{name:'Выбрать блок',exact:true}).click();
  await expect(row(page,block)).toHaveClass(/selected/); await expect(page.locator('.selection-bar')).toBeVisible(); await expect(row(page,block).locator('.bullet')).toHaveAttribute('draggable','true');
  await page.goto('/journal/2026-10-14'); await expect(surface(page,first!)).toBeVisible();
  await page.addInitScript(({day,first})=>{
    localStorage.setItem('tessera.session.v1',JSON.stringify({version:1,pageId:day,collapsed:[],selected:[first],maxBlock:null,scrollY:0,focus:null,drafts:[]}));
  },{day,first:first!});
  await page.reload(); await expect(view(page,first!)).toHaveAttribute('data-basic-mode','line');
  await expect(page.locator('.basic-block-list [draggable=true],.basic-block-list .basic-block-handle,.basic-block-list .basic-tree-gutter')).toHaveCount(0);
  await expect(row(page,first!)).not.toHaveClass(/selected/); await expect(page.locator('.selection-bar')).toHaveCount(0);
  await expect(page.locator('.hints')).not.toContainText('Выделение'); await expect(page.locator('.hints')).not.toContainText('Перетаскивание');
  const before=await snapshot(page);
  await page.locator('body').click({position:{x:1,y:1}}); await page.keyboard.press('Control+Shift+Space'); await expect(view(page,first!)).toHaveAttribute('data-basic-mode','line');
  const prevented=await row(page,second!).evaluate((el,first)=>{
    const dataTransfer=new DataTransfer(); dataTransfer.setData('text/tessera-block',first);
    return ['dragover','drop'].map(type=>!el.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer})));
  },first!);
  expect(prevented).toEqual([false,false]); expect(await snapshot(page)).toEqual(before);
});

test('inline event fields retain selection and their shortcut without reviving obsolete journal selection',async({page})=>{
  const [journal]=await seed(page,[multi()]);
  const day=(await snapshot(page)).snapshot.pages.find(entry=>entry.journalDate==='2026-10-14')!.uuid;
  await page.addInitScript(({day,journal})=>localStorage.setItem('tessera.session.v1',JSON.stringify({version:1,pageId:day,collapsed:[],selected:[journal],maxBlock:null,scrollY:0,focus:null,drafts:[]})),{day,journal:journal!});
  await page.reload(); await expect(view(page,journal!)).toBeVisible();
  const driver=new ProjectJournalDriver(page), capture=await driver.quick('note','Текст события');
  await driver.readyEvent(capture.body,'Текст события');
  await capture.editor.press('Control+Enter'); await awaitSaved(page);
  await command(page,{kind:'block.content.set',uuid:capture.body,document:multi()});
  await expect(page).toHaveURL(/\/journal\/2026-10-14$/);
  const body=row(page,capture.body), choose=body.getByRole('button',{name:'Выбрать блок',exact:true}), content=body.getByTestId('content-fold-toggle');
  await expect(body.locator('.basic-block-view')).toHaveCount(0);
  await choose.click({modifiers:['Control']}); await expect(body).toHaveClass(/selected/); await expect(page.locator('.selection-bar')).toContainText('Выбрано: 1');
  await expect(row(page,journal!)).not.toHaveClass(/selected/); await expect(view(page,journal!)).toHaveAttribute('data-basic-mode','line');
  const before=await snapshot(page), expanded=await content.getAttribute('aria-expanded');
  await choose.focus(); await page.keyboard.press('Control+Shift+Space'); await expect(content).toHaveAttribute('aria-expanded',expanded==='true'?'false':'true');
  await expect(page.locator('[contenteditable="true"]')).toHaveCount(0); expect(await snapshot(page)).toEqual(before);
  await expect(view(page,journal!)).toHaveAttribute('data-basic-mode','line');
});

test('three text cases expose only inline clipped-text disclosure without graph commands',async({page})=>{
  const [short,long,mult]=await seed(page,[doc(p('Короткая строка')),doc(p('Одна длинная строка '.repeat(50))),multi()]);
  const before=await snapshot(page), writes:unknown[]=[];
  page.on('request',request=>{if(request.url().endsWith('/local/editor')){const raw:unknown=request.postDataJSON();if(raw&&typeof raw==='object'&&'command'in raw)writes.push(raw);}});
  await expect(view(page,short!)).toHaveAttribute('data-basic-kind','short');await expect(toggle(page,short!)).toHaveCount(0);
  await expect(page.locator('.basic-block-list .block-expand,.basic-block-list .content-fold-toggle')).toHaveCount(0);
  for(const id of [long!,mult!])await expect(toggle(page,id)).toHaveAttribute('data-direction','right');
  for(const id of [short!,long!,mult!]){await expect(view(page,id)).toHaveAttribute('data-basic-mode','line');expect((await surface(page,id).boundingBox())!.height).toBeLessThan(42);}
  await toggle(page,mult!).press('Enter');await expect(view(page,mult!)).toHaveAttribute('data-basic-mode','full');await expect(toggle(page,mult!)).toHaveCount(0);
  await expect(surface(page,mult!).locator('p')).toHaveCount(3);
  const paragraphs=await surface(page,mult!).locator('p').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().top));expect(paragraphs[1]).toBeGreaterThan(paragraphs[0]!);expect(paragraphs[2]).toBeGreaterThan(paragraphs[1]!);
  await edge(page,mult!).dblclick();await expect(view(page,mult!)).toHaveAttribute('data-basic-mode','preview');
  await edge(page,mult!).focus();await page.keyboard.press('Enter');await expect(view(page,mult!)).toHaveAttribute('data-basic-mode','line');
  await page.keyboard.press('Space');await expect(view(page,mult!)).toHaveAttribute('data-basic-mode','preview');
  await page.keyboard.press('Home');await expect(view(page,mult!)).toHaveAttribute('data-basic-mode','line');
  await toggle(page,mult!).press('Space');await expect(view(page,mult!)).toHaveAttribute('data-basic-mode','full');
  expect(await snapshot(page)).toEqual(before);expect(writes).toEqual([]);await expect(page.locator('[contenteditable=true]')).toHaveCount(0);
  await page.screenshot({path:test.info().outputPath('three-basic-cases.png'),fullPage:true});
});

test('native descendant triangles, guides and uniform hover include leaves at every depth',async({page})=>{
  const [parent,child,leaf]=await seed(page,[multi(),multi(),doc(p('Лист'))]);
  await command(page,{kind:'block.move',uuids:[child!],target:parent!,placement:'inside'}); await command(page,{kind:'block.move',uuids:[leaf!],target:child!,placement:'inside'}); await page.reload();
  const before=await snapshot(page);
  const marker=(id:string)=>row(page,id).locator('.basic-descendants > summary');
  const expectDirection=async(id:string,expanded:boolean)=>{
    await expect(marker(id)).toHaveAttribute('aria-expanded',String(expanded));
    await expect.poll(()=>marker(id).evaluate(el=>{
      const style=getComputedStyle(el,'::before'), matrix=new DOMMatrixReadOnly(style.transform);
      return {paint:style.content,width:style.width,height:style.height,vertical:Math.round(matrix.b)};
    })).toEqual({paint:'""',width:'11px',height:'11px',vertical:expanded?-1:1});
    await expect(marker(id)).toHaveCSS('list-style-type','none');
  };
  await expect(page.locator('.basic-block-list .basic-tree-gutter,.basic-block-list .basic-block-handle')).toHaveCount(0);
  await expect(page.locator('.basic-block-list').getByRole('button',{name:'Выбрать блок',exact:true})).toHaveCount(0);
  for(const id of [parent!,child!]) {
    const wrap=row(page,id).locator('.rich-block-wrap'), marker=wrap.locator(':scope > .basic-block-controls > .basic-descendants > summary');
    await expect(marker).toHaveCount(1);
    const box=(await wrap.boundingBox())!, triangle=(await marker.boundingBox())!;
    expect(triangle.x).toBeGreaterThanOrEqual(box.x); expect(triangle.x+triangle.width).toBeLessThanOrEqual(box.x+box.width); expect(triangle.y).toBeGreaterThanOrEqual(box.y);
    expect(await descendantCenter(page,id)).toBeCloseTo(await descendantGuideAxis(page,id===parent?child!:leaf!,id===parent?0:1),0);
    await expectDirection(id,true);
  }
  const leafRow=(await row(page,leaf!).boundingBox())!, leafWrap=(await row(page,leaf!).locator('.rich-block-wrap').boundingBox())!;
  expect(leafWrap.x).toBeCloseTo(leafRow.x+52,0); expect((await surface(page,leaf!).boundingBox())!.x).toBeCloseTo(leafWrap.x,0);
  await expect(row(page,parent!).locator('.basic-descendants > summary')).toHaveCount(1); await expect(row(page,child!).locator('.basic-descendants > summary')).toHaveCount(1); await expect(row(page,leaf!).locator('.basic-descendants > summary')).toHaveCount(0);
  await expect(row(page,leaf!)).toHaveAttribute('data-depth','2'); await expect(row(page,leaf!).locator('.basic-level-guide')).toHaveCount(2); await expect(page.locator('.basic-block-list .bullet')).toHaveCount(0);
  for(const id of [parent!,child!,leaf!]) { await surface(page,id).hover(); await expect(row(page,id).locator('.rich-block-wrap')).toHaveCSS('background-image',/radial-gradient/); await expect(row(page,id).locator('.rich-block-wrap')).toHaveCSS('background-color','rgba(0, 0, 0, 0)'); await expect(row(page,id).locator('.rich-block-wrap')).toHaveCSS('border-bottom-width','1px'); await expect(surface(page,id)).toHaveCSS('outline-style','none'); }
  await expect(row(page,leaf!).locator('.basic-level-guide').first()).toHaveCSS('border-left-width','1px');
  await toggle(page,child!).click(); await toggle(page,parent!).click(); await expect(surface(page,leaf!)).toBeVisible();
  await marker(parent!).press('Enter'); await expect(row(page,child!)).toHaveCount(0); await expectDirection(parent!,false);
  await page.screenshot({path:test.info().outputPath('descendants-hidden-down.png'),fullPage:true});
  await marker(parent!).press('Space'); await expect(view(page,child!)).toHaveAttribute('data-basic-mode','line'); await expectDirection(parent!,true);
  const parentBox=(await row(page,parent!).boundingBox())!, childBox=(await row(page,child!).boundingBox())!; expect(childBox.y).toBeGreaterThanOrEqual(parentBox.y+parentBox.height);
  const shape=await marker(parent!).evaluate(el=>getComputedStyle(el,'::before').clipPath);
  expect(shape).not.toBe('none');
  await marker(parent!).click(); await expect(row(page,child!)).toHaveCount(0); await expectDirection(parent!,false); await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  expect(await marker(parent!).evaluate(el=>getComputedStyle(el,'::before').clipPath)).toBe(shape);
  await marker(parent!).click(); await expect(row(page,child!)).toBeVisible(); await expectDirection(parent!,true);
  await page.screenshot({path:test.info().outputPath('descendants-visible-up.png'),fullPage:true});
  await surface(page,parent!).click(); const editor=page.locator('[contenteditable="true"]');
  await expect(row(page,parent!).locator('.rich-block-wrap > .basic-block-controls > .basic-descendants > summary')).toHaveCount(1);
  await editor.evaluate(el=>Reflect.set(window,'__unitCardEditor',el)); await editor.press('Control+Shift+P');
  const toolbar=row(page,parent!).getByRole('toolbar'); await expect(toolbar).toBeVisible();
  expect((await row(page,parent!).locator('.basic-descendants > summary').boundingBox())!.y).toBeGreaterThanOrEqual((await toolbar.boundingBox())!.y+(await toolbar.boundingBox())!.height);
  await marker(parent!).click(); await expect(row(page,child!)).toHaveCount(0); await expectDirection(parent!,false);
  await marker(parent!).press('Enter'); await expect(row(page,child!)).toBeVisible(); await expectDirection(parent!,true);
  await page.screenshot({path:test.info().outputPath('descendants-editing-up.png'),fullPage:true});
  await editor.press('Control+Shift+P'); expect(await editor.evaluate(el=>Reflect.get(window,'__unitCardEditor')===el)).toBe(true);
  await editor.press('Control+Enter'); await expect(view(page,parent!)).toBeVisible();
  expect(await snapshot(page)).toEqual(before);
});

test('bottom edge sizes with pointer capture, keyboard, cancellation and chosen-height restoration',async({page})=>{
  const [id]=await seed(page,[doc(...Array.from({length:12},(_,i)=>p(`Строка ${i}`)))]); const before=await snapshot(page);
  await edge(page,id!).hover(); await expect(edge(page,id!)).toHaveCSS('cursor','ns-resize');
  await expect.poll(()=>edge(page,id!).evaluate(el=>({height:getComputedStyle(el,'::after').height,color:getComputedStyle(el,'::after').backgroundColor}))).toEqual({height:'3px',color:'rgb(89, 122, 97)'});
  const start=(await surface(page,id!).boundingBox())!.height; await dragEdge(page,id!,95); const chosen=(await surface(page,id!).boundingBox())!.height; expect(chosen-start).toBeCloseTo(95,0);
  await toggle(page,id!).click();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','full');
  await edge(page,id!).dblclick();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','line');
  await edge(page,id!).dblclick();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');
  expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  await edge(page,id!).focus(); await page.keyboard.press('ArrowDown'); const afterDown=(await surface(page,id!).boundingBox())!.height; expect(afterDown).toBeGreaterThan(chosen);
  await page.keyboard.press('Shift+ArrowDown'); expect((await surface(page,id!).boundingBox())!.height-afterDown).toBeCloseTo((afterDown-chosen)*3,0);
  await page.keyboard.press('Home'); await expect(view(page,id!)).toHaveAttribute('data-basic-mode','line'); await page.keyboard.press('End'); await expect(view(page,id!)).toHaveAttribute('data-basic-mode','full');
  for(const event of ['pointercancel','lostpointercapture','blur']) {
    await edge(page,id!).scrollIntoViewIfNeeded();const box=(await edge(page,id!).boundingBox())!;await page.mouse.move(box.x+20,box.y+4);await page.mouse.down();await expect(view(page,id!)).toHaveAttribute('data-basic-sizing','true');
    if(event==='blur')await page.evaluate(()=>window.dispatchEvent(new Event('blur')));else await edge(page,id!).dispatchEvent(event,{pointerId:1});
    await expect(view(page,id!)).not.toHaveAttribute('data-basic-sizing','true'); await page.mouse.up();
  }
  await dragEdge(page,id!,20); await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview'); expect(await snapshot(page)).toEqual(before);
});

test('reading resize leaves an unrelated editing pass, caret and saved graph intact without block selection',async({page})=>{
  const [editing,resizing]=await seed(page,[multi(),multi()]);
  await expect(row(page,resizing!).getByRole('button',{name:'Выбрать блок',exact:true})).toHaveCount(0);
  await surface(page,editing!).click(); const editor=page.locator('[contenteditable="true"]'); await editor.press('End');
  const caret=await editor.evaluate(()=>window.getSelection()?.anchorOffset); await editor.evaluate(el=>Reflect.set(window,'__basicActiveEditor',el)); const before=await snapshot(page);
  const writes:unknown[]=[];page.on('request',request=>{if(request.url().endsWith('/local/editor')){const raw:unknown=request.postDataJSON();if(raw&&typeof raw==='object'&&'command'in raw)writes.push(raw);}});
  await dragEdge(page,resizing!,60);
  expect(await editor.evaluate(el=>Reflect.get(window,'__basicActiveEditor')===el)).toBe(true); await expect(editor).toBeFocused(); expect(await editor.evaluate(()=>window.getSelection()?.anchorOffset)).toBe(caret);
  await expect(row(page,resizing!)).not.toHaveClass(/selected/); expect(await snapshot(page)).toEqual(before); expect(writes).toEqual([]);
});

test('full editing, menu identity, autosave and rejected draft preserve rich content and prior height',async({page})=>{
  const [id]=await seed(page,[doc({type:'paragraph',content:[{type:'text',text:'Жирная строка',marks:[{type:'bold'}]}]},p('Вторая строка'))]);
  await dragEdge(page,id!,70); const height=(await surface(page,id!).boundingBox())!.height; await surface(page,id!).click();const editor=page.locator('[contenteditable="true"]'); await expect(editor).toContainText('Вторая строка'); await expect(toggle(page,id!)).toHaveCount(0);
  await editor.evaluate(el=>Reflect.set(window,'__basicMenuEditor',el)); await editor.press('Control+Shift+P'); await expect(row(page,id!).getByRole('toolbar')).toBeVisible(); await expect(row(page,id!).locator('.rich-block-wrap')).toHaveCSS('outline-style','none'); await editor.press('Control+Shift+P'); expect(await editor.evaluate(el=>Reflect.get(window,'__basicMenuEditor')===el)).toBe(true);
  await editor.press('Control+End');await page.keyboard.type(' сохранено');await awaitSaved(page);await expect(editor).toContainText('сохранено');await editor.press('Control+Enter');await awaitSaved(page);
  await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(height,0);await expect(surface(page,id!).locator('strong')).toHaveText('Жирная строка');
  await page.reload();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');await expect(surface(page,id!)).toContainText('сохранено');await expect(surface(page,id!).locator('strong')).toHaveText('Жирная строка');
  await surface(page,id!).click();await page.route('**/local/editor',async route=>{const raw=route.request().postDataJSON() as {command?:{kind:string}}|null;if(raw?.command?.kind.startsWith('block.content.'))await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Controlled unavailable save'})});else await route.continue();});
  await editor.press('Control+End');await page.keyboard.type(' черновик');await editor.press('Control+Enter');await expect(page.getByRole('alert')).toBeVisible();await expect(editor).toContainText('черновик');await expect(toggle(page,id!)).toHaveCount(0);
  await page.unroute('**/local/editor');await editor.press('Control+Enter');await awaitSaved(page);await expect(surface(page,id!)).toContainText('черновик');
});

test('width and UI zoom remeasure logical overflow; large full content scrolls only the main pane',async({page})=>{
  await page.setViewportSize({width:1500,height:850});const [width,tall,after]=await seed(page,[doc(p('Ширина '.repeat(12))),doc(...Array.from({length:80},(_,i)=>p(`Абзац ${i} ${'текст '.repeat(20)}`))),doc(p('После текста'))]);
  await expect(toggle(page,width!)).toHaveCount(0);const sidebar=page.getByRole('button',{name:'Показать/скрыть левый сайдбар',exact:true});if(await sidebar.getAttribute('aria-expanded')==='true')await sidebar.click();await page.setViewportSize({width:400,height:850});await expect(toggle(page,width!)).toHaveAttribute('data-direction','right');
  await page.addStyleTag({content:'.basic-block-view .rich-block{font-size:22px}'});
  await expect.poll(()=>surface(page,width!).evaluate(el=>Math.abs((el as HTMLElement).offsetHeight-(parseFloat(getComputedStyle(el).lineHeight)+10)))).toBeLessThan(1);
  await page.keyboard.press('Control+=');await page.keyboard.press('Control+=');const start=await surface(page,width!).evaluate(el=>({css:(el as HTMLElement).offsetHeight,scale:el.getBoundingClientRect().height/(el as HTMLElement).offsetHeight}));await dragEdge(page,width!,60);expect(await surface(page,width!).evaluate(el=>(el as HTMLElement).offsetHeight)).toBeCloseTo(start.css+60/start.scale,0);
  await toggle(page,tall!).click();await expect(view(page,tall!)).toHaveAttribute('data-basic-mode','full');
  const main=page.locator('main');
  const geometry=await main.evaluate(el=>{const boundary=el.getBoundingClientRect();return {width:el.clientWidth,scroll:el.scrollWidth,outside:[...el.querySelectorAll('*')].map(node=>({tag:node.tagName,class:node.className,right:node.getBoundingClientRect().right,width:node.getBoundingClientRect().width})).filter(node=>node.right>boundary.right+1).slice(0,16)};});
  await test.info().attach('pane-geometry',{body:JSON.stringify(geometry,null,2),contentType:'application/json'});
  expect(await main.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);expect(geometry.scroll,JSON.stringify(geometry)).toBeLessThanOrEqual(geometry.width+1);await expect(surface(page,tall!)).toHaveCSS('overflow-y','visible');
  const tallBox=(await row(page,tall!).boundingBox())!, afterBox=(await row(page,after!).boundingBox())!;expect(afterBox.y).toBeGreaterThanOrEqual(tallBox.y+tallBox.height);await surface(page,after!).scrollIntoViewIfNeeded();await expect(surface(page,after!)).toBeInViewport();
});

test('midpoint switches the last painted text line and marker together in reading editing and zoom',async({page})=>{
 const [id]=await seed(page,[doc(...Array.from({length:6},(_,i)=>({type:'paragraph',content:[{type:'text',text:`Строка ${i} `},{type:'text',text:'жирная часть',marks:[{type:'bold'}]}]})))]);
 const before=await snapshot(page);
 for(const zoom of [1,1.3]){
  await page.evaluate(zoom=>{document.documentElement.style.zoom=String(zoom);},zoom);
  for(const editing of [false,true]){
   if(editing){await surface(page,id!).click({position:{x:20,y:12}});await surface(page,id!).evaluate(el=>Reflect.set(window,'__midpointEditor',el));}
   await edge(page,id!).scrollIntoViewIfNeeded();
   const origin=(await surface(page,id!).boundingBox())!;
   const lines=await surface(page,id!).locator('p').evaluateAll((nodes,origin)=>nodes.map(el=>{const r=document.createRange();r.selectNodeContents(el);const b=r.getBoundingClientRect();return {top:b.top-origin.y,bottom:b.bottom-origin.y,right:b.right-origin.x};}),origin);
   const target=lines[2]!;
   for(const offset of [4,1,-2,-5,2,5]){
    const bottom=(target.top+target.bottom)/2+offset*zoom;
    await dragEdge(page,id!,bottom-(await surface(page,id!).boundingBox())!.height);
    const expected=offset>=0?target:lines[1]!;
    await expect.poll(async()=>{const marker=(await toggle(page,id!).boundingBox())!;return marker.y+marker.height/2-(await surface(page,id!).boundingBox())!.y;}).toBeGreaterThanOrEqual(expected.top-zoom);
    const marker=(await toggle(page,id!).boundingBox())!,current=(await surface(page,id!).boundingBox())!;expect(marker.y+marker.height/2-current.y).toBeLessThan(expected.bottom+zoom);
    expect(marker.x-current.x-expected.right).toBeGreaterThanOrEqual(0);expect(marker.x-current.x-expected.right).toBeLessThan(8*zoom);
    if(offset<0){
     const hidden=await surface(page,id!).evaluate((el,point)=>{const hit=document.elementFromPoint(point.x,point.y);return !hit||!el.contains(hit);},{x:marker.x-15*zoom,y:current.y+target.top+zoom});
     expect(hidden,'no pixels or hit region from rejected line below the marker').toBe(true);
    }
    if(editing)expect(await surface(page,id!).evaluate(el=>Reflect.get(window,'__midpointEditor')===el)).toBe(true);
   }
   if(editing)await surface(page,id!).press('Control+Enter');
  }
 }
 expect(await snapshot(page)).toEqual(before);
 await page.screenshot({path:test.info().outputPath('midpoint-lines.png')});
});

test('journal straight rules match header, delay hover and bottom-align descendant control',async({page})=>{
 const [parent,child]=await seed(page,[multi(),doc(p('Ребёнок'))]);
 await command(page,{kind:'block.move',uuids:[child!],target:parent!,placement:'inside'});await page.reload();
 const before=await snapshot(page), underline=()=>edge(page,parent!).evaluate(el=>({color:getComputedStyle(el,'::after').backgroundColor,height:getComputedStyle(el,'::after').height,left:getComputedStyle(el,'::after').left,right:getComputedStyle(el,'::after').right}));
 const rule=await page.locator('.toolbar').evaluate(el=>getComputedStyle(el).borderBottomColor);
 expect(await underline()).toEqual({color:rule,height:'1px',left:'0px',right:'0px'});
 await expect(row(page,child!).locator('.basic-level-guide')).toHaveCSS('border-left-color',rule);
 await expect(view(page,parent!)).toHaveCSS('border-bottom-color','rgba(0, 0, 0, 0)');
 await edge(page,parent!).hover();await page.waitForTimeout(250);expect((await underline()).color).toBe(rule);
 await page.mouse.move(10,10);await page.waitForTimeout(500);expect((await underline()).color).toBe(rule);
 for(const editing of [false,true]){
  if(editing)await surface(page,parent!).click({position:{x:40,y:15}});
  await edge(page,parent!).hover();await expect.poll(underline).toEqual({color:'rgb(89, 122, 97)',height:'3px',left:'0px',right:'0px'});
  await dragEdge(page,parent!,100);
  const panel=(await row(page,parent!).locator('.basic-block-controls').boundingBox())!,marker=(await row(page,parent!).locator('.basic-descendants > summary').boundingBox())!;
  expect(panel.height).toBe(20);expect(marker.y).toBeCloseTo(panel.y,0);expect(marker.y+marker.height).toBeCloseTo(panel.y+panel.height,0);
  if(editing)await surface(page,parent!).press('Control+Enter');
 }
 await row(page,parent!).locator('.basic-descendants > summary').click();await expect(row(page,child!)).toHaveCount(0);
 await row(page,parent!).locator('.basic-descendants > summary').press('Enter');await expect(row(page,child!)).toBeVisible();
 expect(await snapshot(page)).toEqual(before);
});

test('wrapped text midpoint uses painted line bounds after width and font changes',async({page})=>{
 const [id]=await seed(page,[doc(p('Один два три четыре пять шесть семь восемь девять десять. '.repeat(25)))]);const before=await snapshot(page);
 for(const width of [1040,880]){
  await page.setViewportSize({width,height:850});
  await page.addStyleTag({content:'.basic-block-view .rich-block{font-size:20px}'});
  await edge(page,id!).scrollIntoViewIfNeeded();const origin=(await surface(page,id!).boundingBox())!;
  const lines=await surface(page,id!).locator('p').evaluate((el,origin)=>{
   const text=el.firstChild!;const lines:{top:number;bottom:number;right:number}[]=[];const range=document.createRange();
   for(let i=0;i<(text.textContent?.length??0);i++){range.setStart(text,i);range.setEnd(text,i+1);const b=range.getBoundingClientRect();const line=lines.find(line=>Math.abs(line.top-b.top)<1);if(line)line.right=b.right;else lines.push({top:b.top,bottom:b.bottom,right:b.right});}return lines.map(line=>({top:line.top-origin.y,bottom:line.bottom-origin.y,right:line.right-origin.x}));
  },origin);
  expect(lines.length).toBeGreaterThan(4);const target=lines[2]!;
  for(const offset of [4,-4]){
   const bottom=(target.top+target.bottom)/2+offset,current=(await surface(page,id!).boundingBox())!;
   await dragEdge(page,id!,bottom-current.height);
   const expected=offset>0?target:lines[1]!;
   await expect.poll(async()=>{const marker=(await toggle(page,id!).boundingBox())!;return marker.y+marker.height/2-(await surface(page,id!).boundingBox())!.y;}).toBeGreaterThan(expected.top-1);
   const marker=(await toggle(page,id!).boundingBox())!;expect(marker.y+marker.height/2-(await surface(page,id!).boundingBox())!.y).toBeLessThan(expected.bottom+1);
   if(offset<0)expect(await surface(page,id!).evaluate((el,point)=>!el.contains(document.elementFromPoint(point.x,point.y)),{x:(await surface(page,id!).boundingBox())!.x+30,y:(await surface(page,id!).boundingBox())!.y+target.top+1})).toBe(true);
  }
 }
 expect(await snapshot(page)).toEqual(before);
});
