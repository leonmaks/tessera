import {test, expect, _electron, type Locator} from '@playwright/test';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {createRichTable} from '@tessera-ts/domain';
import {ProjectJournalDriver} from '../support/project-journal-ui.js';

for (const compact of [true, false]) {
 test(compact ? 'TVW01 wheel reaches the table and returns at a fixed pointer, then Escape restores layout'
  : 'TVW02 ordinary settings keep wheel scrolling in the form', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-compact-wheel-'));
  const app = await _electron.launch({
   args: [resolve('dist/desktop/main.mjs')],
   env: {...process.env, TESSERA_USER_DATA: profile, TESSERA_GRAPH_PATH: join(profile, 'graph.sqlite')},
  });
  try {
   const page = await app.firstWindow();
   const height = compact ? 190 : 435;
   await app.evaluate(({BrowserWindow}, height) => {
    const window = BrowserWindow.getAllWindows()[0]!;
    if (height === 190) window.setMinimumSize(700,190);
    window.setContentSize(760,height);
   }, height);
   await expect(page.locator('.topbar')).toBeVisible();
   const driver = new ProjectJournalDriver(page);
   const root = (await driver.legacy({kind:'page.create',title:'Короткая таблица'})).focus!;
   const id = (await driver.legacy({kind:'block.insert',parent:root,content:'Черновик'})).focus!;
   const paragraph = (text:string) => ({type:'paragraph',content:[{type:'text',text}]});
   const labels = [['Задача','Ответственный','Статус'],['Собрать отзывы','Анна','Готово'],['Обновить макет','Илья','В работе']];
   const base = createRichTable({rows:3,columns:3,headers:'top'});
   const table = {...base,content:base.content.map((row,i)=>({
    ...row,content:row.content.map((cell,j)=>({...cell,content:[paragraph(labels[i]![j]!)]})),
   }))};
   await driver.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[
    paragraph('План на сегодня'), table, paragraph('Сверить сроки с командой.'),
    ...Array.from({length:24},(_,i)=>paragraph(`Заметка к плану № ${i+1}`)),
   ]}});
   await driver.go('tessera://app/pages/'+root);
   const sidebar = page.getByRole('button',{name:'Показать/скрыть левый сайдбар',exact:true});
   if (await sidebar.getAttribute('aria-expanded')==='true') await sidebar.click();
   const host = page.locator(`[data-testid="block-row"][data-uuid="${id}"]`);
   const grid = host.locator('table');
   await grid.locator('tbody tr').nth(1).locator('td p').first().click();
   await expect(host.locator('[contenteditable="true"]')).toBeVisible();
   await grid.scrollIntoViewIfNeeded();
   await grid.hover({position:{x:12,y:12}});
   const owner = page.locator(`[data-table-owner-block="${id}"]`);
   const panel = owner.getByRole('dialog');
   const body = panel.locator('.rich-table-view-dialog-body');
   const close = panel.getByRole('button',{name:'Закрыть вид таблицы',exact:true});
   const scroll = () => grid.evaluate(el=>el.closest('main')!.scrollTop);
   const box = async (target:Locator) => {const result=await target.boundingBox();expect(result).not.toBeNull();return result!;};
   const space = () => host.locator('.tableWrapper').evaluate(el=>parseFloat(getComputedStyle(el).getPropertyValue('--rich-table-space'))||0);
   const settle = () => page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
   const screenshot = async (name:string) => {await page.screenshot({path:test.info().outputPath(name+'.png')});};
   const snapshot = await driver.snapshot();
   const initial = await box(grid);
   const openingScroll = await scroll();
   if (compact) await screenshot('1-before');
   await owner.locator('[data-table-view-trigger]').click();
   await expect(close).toBeFocused();
   await settle();
   if (compact) await expect(owner).toHaveAttribute('tabindex','-1');
   else await expect(owner).not.toHaveAttribute('tabindex','-1');
   const bodyRect=await box(body);
   const point={x:Math.round(bodyRect.x+bodyRect.width/2),y:Math.round(bodyRect.y+bodyRect.height/2)};
   await page.mouse.move(point.x,point.y);
   expect(await body.evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),point)).toBe(true);
   const scrollBody = () => body.evaluate(el=>el.scrollTop);
   const maxBody=await body.evaluate(el=>el.scrollHeight-el.clientHeight);
   expect(maxBody).toBeGreaterThan(0);
   const toBottom = async () => {
    await page.mouse.wheel(0,maxBody+20);
    await expect.poll(scrollBody).toBe(maxBody);
   };
   await toBottom();
   expect(await scroll()).toBe(openingScroll);
   if (compact) await screenshot('2-panel-at-end');
   const paneTop=await grid.evaluate(el=>el.closest('main')!.getBoundingClientRect().top);
   const delta=Math.round((await box(grid)).y-paneTop-8);
   expect(delta).toBeGreaterThan(0);
   await page.mouse.wheel(0,delta);
   if (compact) {
    await expect.poll(scroll,{message:'Wheel at the end of settings must move the document pane'}).toBe(openingScroll+delta);
    await expect(grid).toBeInViewport({ratio:.7});
    expect(await scrollBody()).toBe(maxBody);
    await screenshot('3-table-at-same-pointer');
    // The form is now above the stationary pointer. Scroll the pane in two
    // steps so the second wheel reaches the form after it moves under the pointer.
    const firstUp=delta-38;
    expect(firstUp).toBeGreaterThan(0);
    await page.mouse.wheel(0,-firstUp);
    await expect.poll(scroll).toBe(openingScroll+delta-firstUp);
    await settle();
    expect(await owner.evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),point)).toBe(true);
    await page.mouse.wheel(0,-delta);
    await expect.poll(scroll).toBe(openingScroll);
    expect(await scrollBody()).toBe(maxBody);
    await screenshot('4-returned-to-panel');
    await page.mouse.wheel(0,-maxBody-20);
    await expect.poll(scrollBody).toBe(0);
    expect(await scroll()).toBe(openingScroll);
    await screenshot('5-panel-scrolls-up');
   } else {
    await page.waitForTimeout(150);
    expect(await scroll()).toBe(openingScroll);
    expect(await scrollBody()).toBe(maxBody);
   }
   await page.keyboard.press('Escape');
   await expect(panel).toHaveCount(0);
   await settle();
   expect(await space()).toBe(0);
   expect(await scroll()).toBe(openingScroll);
   expect(Math.abs((await box(grid)).y-initial.y)).toBeLessThanOrEqual(1);
   if (compact) {
    await screenshot('6-after-escape');
    await grid.hover({position:{x:12,y:12}});
    await owner.locator('[data-table-view-trigger]').click();
    await expect(close).toBeFocused();
    await page.mouse.move(point.x,point.y);
    await toBottom();
    await page.mouse.wheel(0,delta);
    await expect(grid).toBeInViewport({ratio:.7});
    await expect.poll(()=>owner.evaluate(el=>el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    expect(await space()).toBe(0);
    await expect(grid).toBeInViewport({ratio:.5});
    await screenshot('7-escape-from-table');
   }
   expect(await driver.snapshot()).toEqual(snapshot);
  } finally {
   try {await app.evaluate(({app})=>app.exit());} catch { /* The isolated app may already be closed. */ }
  }
 });
}
