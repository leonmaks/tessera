import {expect,_electron as electron} from '@playwright/test';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {ProjectJournalDriver} from '../../../../tests/support/project-journal-ui.js';

const evidence='openspec/changes/add-block-reorder-actions/evidence';
const profile=mkdtempSync(join(tmpdir(),'tessera-block-reorder-'));
const app=await electron.launch({args:[resolve('dist/desktop/main.mjs')],env:{...process.env,TESSERA_USER_DATA:profile}});
try{
 const page=await app.firstWindow(),requests:string[]=[],errors:string[]=[];
 page.on('request',r=>requests.push(r.url()));page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:\/\//,r=>r.abort());
 await expect(page.locator('.topbar')).toBeVisible();await page.setViewportSize({width:1200,height:900});
 const d=new ProjectJournalDriver(page);
 const root=(await d.legacy({kind:'journal.open',date:'2026-10-14'})).focus!;
 const a=(await d.legacy({kind:'block.insert',parent:root,content:'Обсуждение запуска Tessera'})).focus!;
 const ac=(await d.legacy({kind:'block.insert',parent:a,content:'Подготовить протокол встречи'})).focus!;
 const b=(await d.legacy({kind:'block.insert',parent:root,content:'Заметка: не потерять материалы'})).focus!;
 const bc=(await d.legacy({kind:'block.insert',parent:b,content:'Ссылка на материалы'})).focus!;
 const c=(await d.legacy({kind:'block.insert',parent:root,content:'Проверить новые команды меню'})).focus!;
 await d.legacy({kind:'block.metadata.set',uuid:a,patch:{kind:'meeting',meetingStart:'09:00',meetingEnd:'10:00'}});
 await d.legacy({kind:'block.metadata.set',uuid:c,patch:{kind:'task',taskFrom:'2026-10-14',taskTo:'2026-10-16'}});
 await d.go('tessera://app/journal/2026-10-14');
 const row=(id:string)=>page.locator(`[data-testid=block-row][data-uuid="${id}"]`);
 const menu=page.getByRole('menu',{name:'Действия блока',exact:true});
 const trigger=(id:string)=>row(id).getByRole('button',{name:'Действия блока',exact:true});
 const before=await d.snapshot();
 const order=async()=>(await d.snapshot()).blocks.filter(x=>x.parent===root).sort((x,y)=>x.order<y.order?-1:x.order>y.order?1:0).map(x=>x.uuid);
 await trigger(b).click();await expect(menu.getByRole('menuitem')).toHaveCount(10);
 await expect(menu.getByRole('menuitem',{name:'Переместить вниз',exact:true})).toHaveAttribute('title','Переместить вниз · Alt+↓');
 await expect(menu.getByRole('menuitem',{name:'Переместить вверх',exact:true})).toHaveAttribute('title','Переместить вверх · Alt+↑');
 expect(await d.snapshot()).toEqual(before);
 await page.screenshot({path:evidence+'/desktop-block-reorder.png',animations:'disabled'});
 await page.keyboard.press('Escape');
 await row(b).locator('[data-block]').first().click();await expect(row(b).locator('[contenteditable=true]')).toBeFocused();
 await page.keyboard.press('Alt+ArrowUp');await expect.poll(order).toEqual([b,a,c]);
 await expect(row(b).locator('[contenteditable=true]')).toBeFocused();await expect(page.locator('.save')).toHaveText('');
 expect((await d.snapshot()).revision).toBe(before.revision+1);
 await page.keyboard.press('Alt+ArrowDown');await expect.poll(order).toEqual([a,b,c]);
 await expect(row(b).locator('[contenteditable=true]')).toBeFocused();await expect(page.locator('.save')).toHaveText('');
 expect((await d.snapshot()).revision).toBe(before.revision+2);
 await page.keyboard.press('Control+z');await expect.poll(order).toEqual([b,a,c]);await expect(page.locator('.save')).toHaveText('');
 const after=await d.snapshot();expect(after.revision).toBe(before.revision+3);
 expect(after.blocks).toHaveLength(before.blocks.length);
 for(const original of before.blocks){const current=after.blocks.find(x=>x.uuid===original.uuid)!;for(const field of ['uuid','parent','page','content','document','metadata']as const)expect(current[field]).toEqual(original[field]);}
 expect(after.blocks.find(x=>x.uuid===ac)?.parent).toBe(a);expect(after.blocks.find(x=>x.uuid===bc)?.parent).toBe(b);
 await page.setViewportSize({width:320,height:800});await page.evaluate(()=>{document.documentElement.style.zoom='1.4';});
 await trigger(b).click();await expect(menu.getByRole('menuitem')).toHaveCount(10);
 const box=(await menu.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(321);expect(box.y+box.height).toBeLessThanOrEqual(801);
 await page.screenshot({path:evidence+'/desktop-block-reorder-narrow.png',animations:'disabled'});
 await page.keyboard.press('End');await expect(menu.getByRole('menuitem',{name:'Отменить действие',exact:true})).toBeFocused();
 await expect(menu.getByRole('menuitem',{name:'Отменить действие',exact:true})).toBeInViewport();
 await page.keyboard.press('Home');await expect(menu.getByRole('menuitem').first()).toBeFocused();
 await expect(menu.getByRole('menuitem').first()).toBeInViewport();
 expect(errors).toEqual([]);expect(requests.filter(s=>/^https?:/.test(s))).toHaveLength(0);
 writeFileSync(evidence+'/desktop-smoke.json',JSON.stringify({status:'PASS',profile,checks:[
  'Actual built offline tessera://app, isolated profile; normal user profile untouched',
  'Ten menu commands with exact Alt-only hints; opening commits nothing',
  'Actual keyboard AltUp/AltDown reorder complete subtrees, focus retained, one revision each',
  'One shared CtrlZ reverses preceding move; UUID/content/document/metadata/ownership preserved',
  '320px at 1.4zoom clamped scrollable menu; Home and End reach first and last commands',
  'No renderer error or external HTTP request'
 ],errors},null,2)+'\n');
 console.log('DESKTOP_BLOCK_REORDER: PASS');
}finally{await app.evaluate(({app})=>app.exit());}
