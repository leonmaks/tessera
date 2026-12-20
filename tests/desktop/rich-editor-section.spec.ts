import {groupedControl} from '../support/editor-menu.js';
import {test,expect,_electron as electron} from '@playwright/test';
import {mkdtempSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {ProjectJournalDriver} from '../support/project-journal-ui.js';
import {awaitSaved} from '../support/save-state.js';
test('RES01-09 RES04-04 RES04-05 RES04-08 RES04-11 desktop native menu caret autosave and restart retain independent styles',async()=>{
 const profile=mkdtempSync(join(tmpdir(),'tessera-section-desktop-'));
 const launch=()=>electron.launch({args:[resolve('dist/desktop/main.mjs')],env:{...process.env,TESSERA_USER_DATA:profile}});console.info('section desktop: launching');let app=await launch();console.info('section desktop: launched');
 try{let page=await app.firstWindow();await expect(page.locator('.topbar')).toBeVisible();let d=new ProjectJournalDriver(page);await d.go('tessera://app/journal');const root=(await d.legacy({kind:'journal.open',date:'2041-05-08'})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;await d.legacy({kind:'block.content.set',uuid:id,document:JSON.parse(readFileSync('tests/fixtures/editor/rich-editor-section-caret-ack.json','utf8'))});await d.go('tessera://app/journal/2041-05-08');
  await page.locator(`[data-block="${id}"] p`).first().click();let editor=page.locator(`[data-block="${id}"][contenteditable=true]`);await editor.press('Control+Shift+P');let title=editor.locator('[data-type=detailsSummary]').first();await title.evaluate(el=>{const text=document.createTreeWalker(el,NodeFilter.SHOW_TEXT).nextNode()!;getSelection()!.setBaseAndExtent(text,6,text,6);(el.closest('[contenteditable=true]')as HTMLElement).focus();});
  const selector=groupedControl(page,'combobox',{name:'Стиль строки',exact:true});await selector.focus();await selector.press('ArrowDown');await expect(title.locator('h1')).toHaveText('Alpha Beta Gamma');await page.keyboard.type('X');await expect(title).toHaveText('Alpha XBeta Gamma');await awaitSaved(page);await selector.selectOption('2');await awaitSaved(page);await page.keyboard.type('Y');await expect(title).toHaveText('Alpha XYBeta Gamma');await editor.press('Control+Enter');await awaitSaved(page);const before=await d.snapshot();await app.close();
  app=await launch();page=await app.firstWindow();await expect(page.locator('.topbar')).toBeVisible();d=new ProjectJournalDriver(page);await d.go('tessera://app/journal/2041-05-08');const row=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);await row.getByRole('button',{name:'Изменить высоту блока',exact:true}).press('End');await expect(page.locator(`[data-block="${id}"] summary h2`)).toHaveText('Alpha XYBeta Gamma');expect((await d.snapshot()).blocks).toEqual(before.blocks);
  await page.locator(`[data-block="${id}"] p`).first().click();editor=page.locator(`[data-block="${id}"][contenteditable=true]`);title=editor.locator('[data-type=detailsSummary]').first();await expect(title.locator('h2')).toHaveText('Alpha XYBeta Gamma');await expect(editor.locator('[data-type=detailsSummary]').nth(1).locator('h3')).toHaveText('Other title');await expect(editor.locator('[data-type=detailsContent]').nth(1).locator('h4')).toHaveText('Other body');
  await title.evaluate(el=>{const text=document.createTreeWalker(el,NodeFilter.SHOW_TEXT).nextNode()!;getSelection()!.setBaseAndExtent(text,6,text,6);(el.closest('[contenteditable=true]')as HTMLElement).focus();});await editor.press('Control+Alt+3');await expect(title.locator('h3')).toHaveText('Alpha XYBeta Gamma');await editor.press('Control+Alt+2');await expect(title.locator('h2')).toHaveText('Alpha XYBeta Gamma');
 }finally{try{await app.evaluate(({app})=>app.exit());}catch{/* closed */}}
});

