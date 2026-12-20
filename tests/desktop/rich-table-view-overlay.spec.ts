import {test,expect,_electron as electron} from '@playwright/test';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {ProjectJournalDriver} from '../support/project-journal-ui.js';
import {createRichTable,type EditorSnapshot} from '@tessera-ts/domain';
const durable=({canUndo:_canUndo,canRedo:_canRedo,...graph}:EditorSnapshot)=>graph;
const paragraph=(text:string)=>({type:'paragraph',content:[{type:'text',text}]});
for(const surface of ['page','journal','event'])test(`TVP15 isolated desktop ${surface} retains personal view and empty table but discards the open overlay and draft`,async()=>{
 const profile=mkdtempSync(join(tmpdir(),'tessera-table-overlay-'));
 const launch=()=>electron.launch({args:[resolve('dist/desktop/main.mjs')],env:{...process.env,TESSERA_USER_DATA:profile}});let app=await launch();
 try{
  let page=await app.firstWindow();await expect(page.locator('.topbar')).toBeVisible();let d=new ProjectJournalDriver(page);await d.go('tessera://app/journal');let id:string,path:string;
  if(surface==='event'){const e=await d.capture('note');id=e.body;path=`/events/${e.uuid}`;}
  else{const root=(await d.legacy(surface==='journal'?{kind:'journal.open',date:'2042-06-11'}:{kind:'page.create',title:'Overlay desktop'})).focus!;id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;path=surface==='journal'?'/journal/2042-06-11':`/pages/${root}`;}
  await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[paragraph('Intro'),createRichTable({rows:3,columns:3,headers:'both'}),paragraph('Tail')]}});await d.go(`tessera://app${path}`);
  const host=()=>page.locator(`[data-testid=block-row][data-uuid="${id}"]`),owned=()=>page.locator(`[data-table-owner-block="${id}"]`);
  await host().locator('.rich-readonly > p').first().click();await expect(host().locator('.rich-block[contenteditable=true]')).toBeVisible();await host().locator('.rich-block[contenteditable=true] td p').first().click();await expect(owned().locator('[data-table-view-trigger]')).toBeVisible();await owned().locator('[data-table-view-trigger]').focus();await owned().locator('[data-table-view-trigger]').press('Enter');
  await owned().getByRole('button',{name:'\u0412\u0438\u0434\u0438\u043c\u043e\u0441\u0442\u044c',exact:true}).click();await owned().getByLabel('\u0421\u043a\u0440\u044b\u0442\u044c \u0441\u0442\u043e\u043b\u0431\u0435\u0446',{exact:true}).selectOption({value:'2'});await owned().getByRole('button',{name:'\u0421\u043a\u0440\u044b\u0442\u044c \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u044b\u0439 \u0441\u0442\u043e\u043b\u0431\u0435\u0446',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>Object.entries(localStorage).some(([key,value])=>key.startsWith('tessera.rich-table-view.v1:')&&value.includes('"hiddenColumns":[2]')))).toBe(true);
  await owned().getByRole('button',{name:'\u0424\u0438\u043b\u044c\u0442\u0440\u044b',exact:true}).click();await owned().getByLabel('\u0417\u043d\u0430\u0447\u0435\u043d\u0438\u0435 \u0444\u0438\u043b\u044c\u0442\u0440\u0430 1',{exact:true}).fill('UNAPPLIED-DESKTOP-DRAFT');const before=await d.snapshot();await app.close();
  app=await launch();page=await app.firstWindow();await expect(page.locator('.topbar')).toBeVisible();d=new ProjectJournalDriver(page);await d.go(`tessera://app${path}`);await expect(page.getByRole('dialog')).toHaveCount(0);if(surface==='journal')await host().locator('.basic-text-disclosure > summary').click();await expect(host().locator('tr').first().locator('th:visible')).toHaveCount(2);const restarted=await d.snapshot();expect(durable(restarted)).toEqual(durable(before));expect(restarted.canUndo).toBe(before.canUndo);expect(restarted.canRedo).toBe(before.canRedo);
  await host().locator('table').hover();await owned().locator('[data-table-view-trigger]').click();await owned().getByRole('button',{name:'\u0424\u0438\u043b\u044c\u0442\u0440\u044b',exact:true}).click();await expect(owned().getByLabel('\u0417\u043d\u0430\u0447\u0435\u043d\u0438\u0435 \u0444\u0438\u043b\u044c\u0442\u0440\u0430 1',{exact:true})).toHaveValue('');await page.keyboard.press('Escape');expect(await d.snapshot()).toEqual(restarted);
  await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[createRichTable({rows:1,columns:1,headers:'both'})]}});await d.go(`tessera://app${path}`);const empty=await d.snapshot();await host().locator('table').hover();await owned().locator('[data-table-view-trigger]').click();await expect(owned().getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');expect(await d.snapshot()).toEqual(empty);await app.close();
  app=await launch();page=await app.firstWindow();await expect(page.locator('.topbar')).toBeVisible();d=new ProjectJournalDriver(page);await d.go(`tessera://app${path}`);await expect(host().locator('table')).toHaveCount(1);await expect(page.getByRole('dialog')).toHaveCount(0);const emptyRestarted=await d.snapshot();expect(durable(emptyRestarted)).toEqual(durable(empty));expect(emptyRestarted.canUndo).toBe(empty.canUndo);expect(emptyRestarted.canRedo).toBe(empty.canRedo);
 }finally{try{await app.evaluate(({app})=>app.exit());}catch{/* Isolated application already closed. */}}
});
