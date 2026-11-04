import {expect,test,type Page} from '@playwright/test';
import {ProjectJournalDriver} from '../support/project-journal-ui.js';
test.use({locale:'en-US'});
async function seed(page:Page){
 const d=new ProjectJournalDriver(page);await d.go('/');const day=(await d.legacy({kind:'journal.open',date:'2026-10-14'})).focus!;
 const id=(await d.legacy({kind:'block.insert',parent:day,content:'Встреча без потери текста'})).focus!;
 await d.legacy({kind:'block.insert',parent:id,content:'Потомок'});
 await d.legacy({kind:'block.metadata.set',uuid:id,patch:{kind:'meeting',taskFrom:'2026-10-14',taskTo:'2026-10-16'}});
 return {d,id,block:page.locator(`[data-testid=block-row][data-uuid="${id}"]`)};
}
const moduleUrl='**/src/meeting-time-picker.tsx*';
test('first opening alone loads native; delayed module preserves typed input and cannot reopen a closed dialog',async({page})=>{
 const {d,id,block}=await seed(page);let requests=0,release!:()=>void;const held=new Promise<void>(resolve=>{release=resolve;});
 await page.route(moduleUrl,async route=>{requests++;await held;await route.continue();});
 try{
  await d.go('/journal/2026-10-14');const type=block.getByLabel('Тип блока',{exact:true});expect(requests).toBe(0);
  await type.selectOption('task');await block.getByRole('button',{name:'Даты задачи',exact:true}).click();await expect(block.getByRole('dialog').getByLabel('С даты',{exact:true})).toBeVisible();expect(requests).toBe(0);
  await block.getByRole('dialog').getByRole('button',{name:'Готово'}).click();await type.selectOption('meeting');
  const before=await d.snapshot();await block.getByRole('button',{name:'Время встречи',exact:true}).click();await expect.poll(()=>requests).toBe(1);
  const dialog=block.getByRole('dialog');await expect(dialog.getByRole('status')).toContainText('Загрузка');await dialog.getByLabel('Время начала').fill('13:05');expect(await d.snapshot()).toEqual(before);
  await dialog.getByLabel('Время начала').press('Escape');await expect(dialog).not.toBeVisible();release();await page.waitForLoadState('networkidle');await expect(dialog).not.toBeVisible();await block.getByRole('button',{name:'Время встречи',exact:true}).click();await expect(dialog.locator('.tessera-time-fields')).toBeVisible();await expect(dialog.getByLabel('Время начала')).toHaveValue('13:05');expect(requests).toBe(1);
  await dialog.getByRole('button',{name:'Готово'}).click();await expect(dialog).not.toBeVisible();expect((await d.snapshot()).blocks.find(b=>b.uuid===id)?.metadata?.taskTo).toBe('2026-10-16');
 }finally{release();}
});
test('real native columns and keyboard preserve independently optional HH24 bounds without reordering',async({page})=>{
 const {d,id,block}=await seed(page);await d.go('/journal/2026-10-14');const summary=block.getByRole('button',{name:'Время встречи',exact:true});await summary.click();const dialog=block.getByRole('dialog');await expect(dialog.locator('.tessera-time-fields')).toBeVisible();
 const start=dialog.getByLabel('Время начала'),end=dialog.getByLabel('Время завершения');await start.fill('13:05');await end.fill('14:10');await end.click();
 const popup=dialog.locator('.tessera-time-popup:visible');await expect(popup).toBeVisible();await expect(popup.locator('[data-type=hour] [role=option]')).toHaveCount(24);await expect(popup.locator('[data-type=minute] [role=option]')).toHaveCount(60);await expect(popup.locator('[data-type=second]')).toHaveCount(0);
 await popup.locator('[data-type=hour] [data-value="23"]').click();await popup.locator('[data-type=minute] [data-value="59"]').click();await expect(end).toHaveValue('23:59');
 const before=await d.snapshot();await start.fill('24:00');await end.click();await expect(start).toHaveValue('24:00');await dialog.getByRole('button',{name:'Готово'}).click();await expect(dialog.getByRole('alert')).toBeVisible();expect(await d.snapshot()).toEqual(before);
 await start.fill('23:59');await end.fill('13:05');await dialog.getByRole('button',{name:'Готово'}).click();await expect(dialog.getByRole('alert')).toContainText('раньше');await expect(start).toHaveValue('23:59');await expect(end).toHaveValue('13:05');expect(await d.snapshot()).toEqual(before);
 for(const [a,b,label] of [['','23:59','… — 23:59'],['00:00','','00:00 — …'],['','','Указать время']]){
  await start.fill(a!);await end.fill(b!);await dialog.getByRole('button',{name:'Готово'}).click();await expect(summary).toHaveText(label!);await summary.click();await expect(start).toHaveValue(a!);await expect(end).toHaveValue(b!);
 }
 await start.fill('13:05');await end.fill('23:59');await dialog.getByRole('button',{name:'Готово'}).click();await block.getByLabel('Тип блока',{exact:true}).selectOption('note');await block.getByLabel('Тип блока',{exact:true}).selectOption('task');await block.getByLabel('Тип блока',{exact:true}).selectOption('meeting');await expect(summary).toHaveText('13:05 — 23:59');await page.reload();await expect(summary).toHaveText('13:05 — 23:59');
 const after=await d.snapshot(),old=before.blocks.find(b=>b.uuid===id)!,saved=after.blocks.find(b=>b.uuid===id)!;for(const key of ['uuid','document','content','parent','page','order']as const)expect(saved[key]).toEqual(old[key]);expect(after.blocks.filter(b=>b.uuid!==id)).toEqual(before.blocks.filter(b=>b.uuid!==id));expect(saved.metadata?.taskTo).toBe('2026-10-16');
});
test('failed module load keeps draft and explicit retry recovers native picker',async({page})=>{
 const {d,block}=await seed(page);let fail=true;await page.route(moduleUrl,async route=>{if(fail){fail=false;await route.fulfill({status:503,contentType:'text/javascript',body:'unavailable'});}else await route.continue();});
 await d.go('/journal/2026-10-14');const before=await d.snapshot();await block.getByRole('button',{name:'Время встречи',exact:true}).click();const dialog=block.getByRole('dialog');await expect(dialog.getByRole('button',{name:'Повторить загрузку'})).toBeVisible();await dialog.getByLabel('Время начала').fill('13:05');expect(await d.snapshot()).toEqual(before);
 await dialog.getByRole('button',{name:'Повторить загрузку'}).click();await expect(dialog.locator('.tessera-time-fields')).toBeVisible();await expect(dialog.getByLabel('Время начала')).toHaveValue('13:05');expect(await d.snapshot()).toEqual(before);
});
test('single event time loads on focus and quick selection uses existing optional semantic save',async({page})=>{
 const d=new ProjectJournalDriver(page),event=await d.capture('meeting');let requests=0;page.on('request',request=>{if(request.url().includes('/src/meeting-time-picker.tsx'))requests++;});await d.go(`/events/${event.uuid}`);const input=d.card(event.uuid).getByLabel('Время встречи',{exact:true}),beforeHeight=(await d.card(event.uuid).locator('.event-metadata').boundingBox())!.height;expect(requests).toBe(0);await input.focus();await expect(d.card(event.uuid).locator('.tessera-time-picker')).toBeVisible();expect(requests).toBe(1);await input.fill('13:05');await expect.poll(async()=>(await d.event(event.uuid)).localTime).toBe('13:05');await input.click();expect((await d.card(event.uuid).locator('.event-metadata').boundingBox())!.height).toBeCloseTo(beforeHeight,0);
 const popup=d.card(event.uuid).locator('.tessera-time-popup:visible');await popup.locator('[data-type=hour] [data-value="23"]').click();await popup.locator('[data-type=minute] [data-value="59"]').click();await expect.poll(async()=>(await d.event(event.uuid)).localTime).toBe('23:59');await input.fill('');await expect.poll(async()=>(await d.event(event.uuid)).localTime).toBeUndefined();await expect(d.card(event.uuid).getByLabel('Время завершения')).toHaveCount(0);
 await d.card(event.uuid).getByRole('link',{name:'Журнал',exact:true}).click();await d.row(event.uuid).getByRole('link').click();await input.focus();await expect(popup).toBeVisible();await expect(input).toBeFocused();expect(requests).toBe(1);
});
test('sage Inter popup stays within top layer at narrow zoom and column clicks do not dismiss it',async({page})=>{
 const {d,block}=await seed(page);await d.go('/journal/2026-10-14');await page.setViewportSize({width:320,height:800});await page.evaluate(()=>{document.documentElement.style.zoom='1.1';});await block.getByRole('button',{name:'Время встречи',exact:true}).click();const dialog=block.getByRole('dialog');await expect(dialog.locator('.tessera-time-fields')).toBeVisible();await dialog.getByLabel('Время начала').click();const popup=dialog.locator('.tessera-time-popup:visible');await expect(popup).toBeVisible();
 for(const item of [dialog,popup]){const box=(await item.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(321);expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThanOrEqual(801);}
 const hours=popup.getByRole('listbox',{name:'Часы начала',exact:true}),minutes=popup.getByRole('listbox',{name:'Минуты начала',exact:true});const a=(await hours.boundingBox())!,b=(await minutes.boundingBox())!,panel=(await popup.locator('.tessera-time-columns').boundingBox())!;expect(a.width).toBeCloseTo(b.width,0);expect(a.x-panel.x).toBeCloseTo(0,0);expect(b.x+b.width-(panel.x+panel.width)).toBeCloseTo(0,0);expect(a.height).toBeLessThanOrEqual(186);await expect(hours.getByRole('option')).toHaveCount(24);await expect(minutes.getByRole('option')).toHaveCount(60);
 expect(await popup.evaluate(el=>!!el.closest(':popover-open'))).toBe(true);expect(await dialog.locator('.tessera-time-picker').evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Inter');const before=await d.snapshot();await popup.locator('[data-type=minute] [data-value="15"]').click();await expect(dialog).toBeVisible();expect(await d.snapshot()).toEqual(before);await page.screenshot({path:'openspec/changes/replace-antd-meeting-time-picker/evidence/native-narrow.png'});
 await page.setViewportSize({width:520,height:420});await page.evaluate(()=>{document.documentElement.style.zoom='1.4';});await expect.poll(async()=>{const box=(await dialog.boundingBox())!;return box.y+box.height;}).toBeLessThanOrEqual(421);await dialog.getByRole('button',{name:'Готово'}).scrollIntoViewIfNeeded();await expect(dialog.getByRole('button',{name:'Готово'})).toBeVisible();
});

test('native listbox keyboard navigates without editing until activation and clear preserves other endpoint',async({page})=>{
 const {d,block}=await seed(page);await d.go('/journal/2026-10-14');await block.getByRole('button',{name:'Время встречи',exact:true}).click();const dialog=block.getByRole('dialog');await expect(dialog.locator('.tessera-time-fields')).toBeVisible();const start=dialog.getByLabel('Время начала',{exact:true}),end=dialog.getByLabel('Время завершения',{exact:true});await start.fill('13:05');await end.fill('23:59');await start.click();const before=await d.snapshot();
 const hours=dialog.getByRole('listbox',{name:'Часы начала',exact:true});await hours.getByRole('option',{name:'13',exact:true}).focus();await page.keyboard.press('End');await expect(hours.getByRole('option',{name:'23',exact:true})).toBeFocused();await expect(start).toHaveValue('13:05');expect(await d.snapshot()).toEqual(before);await page.keyboard.press('Enter');await expect(start).toHaveValue('23:05');await expect(end).toHaveValue('23:59');
 await page.keyboard.press('Home');await expect(start).toHaveValue('23:05');await page.keyboard.press('Space');await expect(start).toHaveValue('00:05');const minutes=dialog.getByRole('listbox',{name:'Минуты начала',exact:true});await minutes.getByRole('option',{name:'05',exact:true}).focus();await page.keyboard.press('ArrowDown');await expect(minutes.getByRole('option',{name:'06',exact:true})).toBeFocused();await expect(start).toHaveValue('00:05');await page.keyboard.press('Enter');await expect(start).toHaveValue('00:06');
 await dialog.getByRole('button',{name:'Очистить начало',exact:true}).click();await expect(start).toHaveValue('');await expect(end).toHaveValue('23:59');expect(await d.snapshot()).toEqual(before);
});
