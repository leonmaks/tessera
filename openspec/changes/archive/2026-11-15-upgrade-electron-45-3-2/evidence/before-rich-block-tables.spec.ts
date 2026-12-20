import {test,expect,_electron as electron} from '@playwright/test';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {ProjectJournalDriver} from '../support/project-journal-ui.js';
import {awaitSaved} from '../support/save-state.js';
import {createRichTable,parseRichDocument} from '../../packages/domain/src/index.js';

for(const surface of ['page','journal','event'])test(`RBT18 RBT19 RBT20 RBT23 desktop ${surface} pending close restart empty table and stale recovery`,async()=>{
 const profile=mkdtempSync(join(tmpdir(),'tessera-table-desktop-'));
 const launch=()=>electron.launch({args:[resolve('dist/desktop/main.mjs')],env:{...process.env,TESSERA_USER_DATA:profile}});let app=await launch();
 try{
  let page=await app.firstWindow();await expect(page.locator('.topbar')).toBeVisible();let d=new ProjectJournalDriver(page);await d.go('tessera://app/journal');
  let id:string,path:string;
  if(surface==='event'){const event=await d.capture('note');id=event.body;path=`/events/${event.uuid}`;}
  else{const root=(await d.legacy(surface==='journal'?{kind:'journal.open',date:'2042-06-08'}:{kind:'page.create',title:'Desktop table'})).focus!;id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;path=surface==='journal'?'/journal/2042-06-08':`/pages/${root}`;}
  const original={type:'doc',schema:1,content:[createRichTable({rows:1,columns:1,headers:'both'})]};await d.legacy({kind:'block.content.set',uuid:id,document:original});await d.go(`tessera://app${path}`);await page.locator(`[data-block="${id}"] th p`).click();let editor=page.locator(`[data-block="${id}"][contenteditable=true]`);
  await page.keyboard.insertText('Pending table');await app.close();
  app=await launch();page=await app.firstWindow();await expect(page.locator('.topbar')).toBeVisible();d=new ProjectJournalDriver(page);await d.go(`tessera://app${path}`);await expect(page.locator(`[data-block="${id}"] th`)).toHaveText('Pending table');
  await page.locator(`[data-block="${id}"] th p`).click();editor=page.locator(`[data-block="${id}"][contenteditable=true]`);await editor.locator('th p').evaluate(el=>{const selection=getSelection()!,range=document.createRange();range.selectNodeContents(el);selection.removeAllRanges();selection.addRange(range);});await page.keyboard.press('Backspace');await editor.press('Control+Enter');await awaitSaved(page);
  const saved=(await d.snapshot()).blocks.find(b=>b.uuid===id)!;expect(parseRichDocument(saved.document).content[0]).toMatchObject({type:'table',attrs:{tesseraHeaderRows:true,tesseraHeaderColumns:true}});await app.close();
  app=await launch();page=await app.firstWindow();await expect(page.locator('.topbar')).toBeVisible();d=new ProjectJournalDriver(page);await d.go(`tessera://app${path}`);expect((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document).toEqual(saved.document);await page.locator(`[data-block="${id}"] th p`).click();editor=page.locator(`[data-block="${id}"][contenteditable=true]`);
  await page.evaluate(uuid=>{const original=window.fetch.bind(window);let release!:()=>void;const gate=new Promise<void>(done=>{release=done;});const state={entered:false,release,restore:()=>{window.fetch=original;}};(window as unknown as {rbtGate:typeof state}).rbtGate=state;window.fetch=async(input,init)=>{let payload:unknown;try{payload=typeof init?.body==='string'?JSON.parse(init.body):undefined;}catch{/* Not a JSON command. */}if(!state.entered&&payload&&typeof payload==='object'&&'command'in payload&&payload.command&&typeof payload.command==='object'&&'kind'in payload.command&&payload.command.kind==='block.content.set'&&'uuid'in payload.command&&payload.command.uuid===uuid){state.entered=true;await gate;}return original(input,init);};},id);
  try{await page.keyboard.insertText('Recoverable desktop draft');await expect.poll(()=>page.evaluate(()=>(window as unknown as {rbtGate:{entered:boolean}}).rbtGate.entered)).toBe(true);await d.legacy({kind:'block.update',uuid:id,content:'Foreign desktop writer'});const foreign=await d.snapshot();await page.evaluate(()=>(window as unknown as {rbtGate:{release:()=>void}}).rbtGate.release());await expect(page.getByRole('alert').filter({hasText:/STALE/})).toBeVisible();expect(await d.snapshot()).toEqual(foreign);await expect(editor).toContainText('Recoverable desktop draft');}finally{await page.evaluate(()=>{const gate=(window as unknown as {rbtGate:{release:()=>void;restore:()=>void}}).rbtGate;gate.release();gate.restore();});}
 }finally{try{await app.evaluate(({app})=>app.exit());}catch{/* Isolated application already closed. */}}
});
