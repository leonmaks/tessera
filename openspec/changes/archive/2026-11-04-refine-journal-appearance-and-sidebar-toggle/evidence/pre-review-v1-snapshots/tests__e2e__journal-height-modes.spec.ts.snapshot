import {expect,test,type Page} from '@playwright/test';
import {documentToPlainText,parseRichDocument,type EditorCommand,type EditorReply} from '@tessera-ts/domain';
import {awaitSaved} from '../support/save-state.js';
const p=(text:string)=>({type:'paragraph',content:text?[{type:'text',text}]:[]});
const doc=(...content:unknown[])=>({type:'doc',schema:1,content});
const row=(page:Page,id:string)=>page.locator(`[data-testid="block-row"][data-uuid="${id}"]`);
const surface=(page:Page,id:string)=>row(page,id).locator(`[data-block="${id}"]`);
const view=(page:Page,id:string)=>row(page,id).locator('.basic-block-view');
const edge=(page:Page,id:string)=>row(page,id).getByRole('button',{name:'Изменить высоту блока',exact:true});
const triangle=(page:Page,id:string)=>row(page,id).locator('.basic-text-disclosure > summary');
async function snapshot(page:Page):Promise<EditorReply>{const r=await page.request.post('/local/editor',{data:null});expect(r.ok()).toBe(true);return await r.json() as EditorReply;}
async function command(page:Page,command:EditorCommand){const before=await snapshot(page);const r=await page.request.post('/local/editor',{data:{operationId:crypto.randomUUID(),revision:before.snapshot.revision,command}});expect(r.ok()).toBe(true);return await r.json() as EditorReply;}
async function seed(page:Page,documents:unknown[]){await page.goto('/');const day=(await command(page,{kind:'journal.open',date:'2026-10-14'})).focus!;const ids:string[]=[];for(const document of documents)ids.push((await command(page,{kind:'block.insert',parent:day,content:documentToPlainText(parseRichDocument(document)),document})).focus!);await page.goto('/journal/2026-10-14');for(const id of ids)await expect(surface(page,id)).toBeVisible();return ids;}
async function drag(page:Page,id:string,distance:number){await edge(page,id).scrollIntoViewIfNeeded();const b=(await edge(page,id).boundingBox())!;await page.mouse.move(b.x+b.width/2,b.y+4);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+4+distance,{steps:5});await page.mouse.up();}
const height=(page:Page,id:string)=>surface(page,id).evaluate(el=>(el as HTMLElement).offsetHeight);
async function fits(page:Page,id:string){await expect.poll(()=>surface(page,id).evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThanOrEqual(1);}

test('automatic input grows on Enter wrapping rich paste and composition, shrinks and reopens full',async({page})=>{
 const [id]=await seed(page,[doc(p(''))]);const before=await snapshot(page);const one=await height(page,id!);
 await surface(page,id!).click();const editor=row(page,id!).locator('[contenteditable=true]');await editor.evaluate(el=>Reflect.set(window,'__modeEditor',el));
 await page.keyboard.type('Первая');await editor.press('Enter');await expect.poll(()=>height(page,id!)).toBeGreaterThan(one+20);
 await page.keyboard.type('Вторая');await editor.press('Shift+Enter');await page.keyboard.type('Третья');await fits(page,id!);
 await page.keyboard.insertText(' Автоматический перенос текста.'.repeat(30));await fits(page,id!);expect(await height(page,id!)).toBeGreaterThan(one*4);
 await editor.evaluate(el=>{const clipboard=new DataTransfer();clipboard.setData('text/html','<p><strong>Вставленный жирный текст</strong></p><p>Следующий абзац</p>');el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clipboard,bubbles:true,cancelable:true}));});
 await expect(editor.locator('strong')).toContainText('Вставленный жирный текст');await fits(page,id!);
 await editor.dispatchEvent('compositionstart');await page.keyboard.insertText(' IME ввод');await editor.dispatchEvent('compositionend');await fits(page,id!);
 expect(await editor.evaluate(el=>Reflect.get(window,'__modeEditor')===el)).toBe(true);await expect(editor).toBeFocused();await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','auto');await expect(triangle(page,id!)).toHaveCount(0);
 await page.screenshot({path:test.info().outputPath('automatic-edit.png')});
 await editor.press('Control+Enter');await awaitSaved(page);await expect(view(page,id!)).toHaveAttribute('data-basic-mode','line');expect(await height(page,id!)).toBe(one);
 const saved=await snapshot(page);expect(saved.snapshot.blocks.length).toBe(before.snapshot.blocks.length);expect(saved.snapshot.blocks.find(b=>b.uuid===id)?.content).toContain('IME ввод');
 await surface(page,id!).click();await fits(page,id!);expect(await height(page,id!)).toBeGreaterThan(one*4);await editor.press('Control+Enter');await awaitSaved(page);expect(await snapshot(page)).toEqual(saved);
 await surface(page,id!).click();await editor.press('Control+A');await page.keyboard.insertText('Коротко');await fits(page,id!);expect(await height(page,id!)).toBeLessThanOrEqual(one+1);await editor.press('Control+Enter');await awaitSaved(page);
 await page.reload();await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','auto');expect(await height(page,id!)).toBe(one);
});

test('fixed drag height and neutral stroke persist through input double-click focus and reload',async({page})=>{
 const [id,other]=await seed(page,[doc(...Array.from({length:12},(_,i)=>p(`Строка ${i}`))),doc(p('Другой блок'))]);
 await drag(page,id!,100);const chosen=await height(page,id!);await page.mouse.move(10,10);await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','fixed');
 const stroke=()=>edge(page,id!).evaluate(el=>{const c=getComputedStyle(el,'::before');return {content:c.content,width:c.width,height:c.height,color:c.backgroundColor,left:c.left};});
 await expect.poll(stroke).toMatchObject({content:'""',width:'24px',height:'3px',color:'rgb(148, 158, 142)'});
 await edge(page,id!).hover();await expect.poll(stroke).toMatchObject({color:'rgb(40, 90, 176)'});await page.mouse.move(10,10);await expect.poll(stroke).toMatchObject({color:'rgb(148, 158, 142)'});
 const center=await edge(page,id!).evaluate(el=>Math.abs(parseFloat(getComputedStyle(el,'::before').left)+12-el.clientWidth/2));expect(center).toBeLessThan(1);
 await surface(page,id!).click({position:{x:20,y:12}});const editor=row(page,id!).locator('[contenteditable=true]');await editor.evaluate(el=>Reflect.set(window,'__fixedEditor',el));await editor.press('Control+End');await page.keyboard.insertText(' Добавлено '.repeat(40));await awaitSaved(page);expect(await height(page,id!)).toBe(chosen);
 const caret=await editor.evaluate(()=>window.getSelection()?.anchorOffset);
 await edge(page,id!).dblclick();await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','auto');await fits(page,id!);expect(await height(page,id!)).toBeGreaterThan(chosen);expect((await stroke()).content).toBe('none');
 await edge(page,id!).dblclick();await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','fixed');expect(await height(page,id!)).toBe(chosen);expect(await editor.evaluate(el=>Reflect.get(window,'__fixedEditor')===el)).toBe(true);expect(await editor.evaluate(()=>window.getSelection()?.anchorOffset)).toBe(caret);
 await surface(page,other!).click();expect(await height(page,id!)).toBe(chosen);await edge(page,id!).dblclick();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','line');await edge(page,id!).dblclick();expect(await height(page,id!)).toBe(chosen);
 await page.getByRole('link',{name:'Проекты',exact:true}).click();await page.getByRole('link',{name:'Журнал',exact:true}).first().click();await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','fixed');expect(await height(page,id!)).toBe(chosen);
 await page.reload();await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','fixed');expect(await height(page,id!)).toBe(chosen);await page.mouse.move(10,10);await expect.poll(stroke).toMatchObject({width:'24px',height:'3px',color:'rgb(148, 158, 142)'});
 await page.screenshot({path:test.info().outputPath('fixed-read.png')});
});

test('disclosure and keyboard sizing preserve graph and preferred fixed height after editing exit',async({page})=>{
 const [id]=await seed(page,[doc(...Array.from({length:18},(_,i)=>p(`Строка ${i}`)))]);await drag(page,id!,90);const chosen=await height(page,id!),before=await snapshot(page);
 await triangle(page,id!).click();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','full');await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','fixed');
 await surface(page,id!).locator('p').first().click();const editor=row(page,id!).locator('[contenteditable=true]');await editor.evaluate(el=>Reflect.set(window,'__revealEditor',el));await expect(triangle(page,id!)).toHaveAttribute('data-direction','left');
 await triangle(page,id!).click();expect(await height(page,id!)).toBe(chosen);expect(await editor.evaluate(el=>Reflect.get(window,'__revealEditor')===el)).toBe(true);
 await triangle(page,id!).click();await editor.press('Control+Enter');await awaitSaved(page);await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');expect(await height(page,id!)).toBe(chosen);
 await edge(page,id!).focus();await page.keyboard.press('Home');await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','auto');await page.keyboard.press('End');await expect(view(page,id!)).toHaveAttribute('data-basic-mode','full');await page.keyboard.press('Enter');await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','fixed');expect(await height(page,id!)).toBe(chosen);
 await page.keyboard.press('Space');await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','auto');await page.keyboard.press('ArrowDown');await expect(view(page,id!)).toHaveAttribute('data-basic-height-mode','fixed');expect(await snapshot(page)).toEqual(before);
});

test('automatic tall editing exceeds saved height cap and scrolls only the main pane',async({page})=>{
 const [id]=await seed(page,[doc(...Array.from({length:250},(_,i)=>p(`Абзац ${i}`)))]);const before=await snapshot(page);await surface(page,id!).click({position:{x:20,y:12}});await fits(page,id!);expect(await height(page,id!)).toBeGreaterThan(6000);
 const last=surface(page,id!).locator('p').last();await last.scrollIntoViewIfNeeded();await expect(last).toBeInViewport();await expect(surface(page,id!)).toHaveCSS('overflow-y','visible');expect(await page.locator('main').evaluate(el=>el.scrollHeight>el.clientHeight&&el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await surface(page,id!).press('Control+Enter');await awaitSaved(page);await expect(view(page,id!)).toHaveAttribute('data-basic-mode','line');expect(await snapshot(page)).toEqual(before);
 await page.setViewportSize({width:400,height:850});const sidebar=page.getByRole('button',{name:'Показать/скрыть левый сайдбар',exact:true});if(await sidebar.getAttribute('aria-expanded')==='true')await sidebar.click();await surface(page,id!).click();await fits(page,id!);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
 await page.screenshot({path:test.info().outputPath('automatic-tall-narrow.png')});
});
