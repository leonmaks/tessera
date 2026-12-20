import {openJournalMenu} from '../support/journal-bullet.js';
import {expect,test,type Locator} from '@playwright/test';
import {ProjectJournalDriver,D} from '../support/project-journal-ui.js';
test.use({locale:'en-US'});
async function explicitTime(input:Locator){
 await expect(input).toHaveAttribute('type','text');await expect(input).toHaveAttribute('inputmode','numeric');await expect(input).toHaveAttribute('placeholder','ЧЧ:ММ');
}
test('en-US journal meeting bounds stay24-hour and preserve invalid drafts optional clear and hidden dates',async({page})=>{
 const d=new ProjectJournalDriver(page);await d.go('/');const day=(await d.legacy({kind:'journal.open',date:'2026-10-14'})).focus!;
 const parent=(await d.legacy({kind:'block.insert',parent:day,content:'Сохранить текст'})).focus!,child=(await d.legacy({kind:'block.insert',parent,content:'Потомок'})).focus!;
 await d.legacy({kind:'block.metadata.set',uuid:parent,patch:{kind:'meeting',meetingStart:'13:05',meetingEnd:'23:59',taskFrom:'2026-10-14',taskTo:'2026-10-16'}});
 await d.go('/journal/2026-10-14');expect(await page.evaluate(()=>navigator.language)).toBe('en-US');
 const block=page.locator(`[data-testid=block-row][data-uuid="${parent}"]`),type=block.getByLabel('Тип блока',{exact:true}),summary=block.getByRole('button',{name:'Время встречи',exact:true}),dialog=block.getByRole('dialog');
 await openJournalMenu(block);await summary.click();const start=dialog.getByLabel('Начало',{exact:true}),end=dialog.getByLabel('Завершение',{exact:true});await explicitTime(start);await explicitTime(end);
 const before=await d.snapshot();
 for(const invalid of ['1','13:','24:00','12:60']){
  await start.fill(invalid);await expect(start).toHaveValue(invalid);await expect(start).toHaveAttribute('aria-invalid','true');await dialog.getByRole('button',{name:'Готово'}).click();await expect(dialog.getByRole('alert')).toBeVisible();expect(await d.snapshot()).toEqual(before);
 }
 await start.fill('00:00');await dialog.getByRole('button',{name:'Готово'}).click();await expect(summary).toHaveText('00:00 — 10:54');
 await page.reload();await openJournalMenu(block);await expect(summary).toHaveText('00:00 — 10:54');await summary.click();await expect(start).toHaveValue('00:00');await expect(end).toHaveValue('10:54');
 await start.fill('13:05');await dialog.getByRole('button',{name:'Готово'}).click();await expect(summary).toHaveText('13:05 — 23:59');
 await type.selectOption('task');await block.getByRole('button',{name:'Даты задачи',exact:true}).click();await expect(dialog.getByLabel('С даты',{exact:true})).toHaveAttribute('type','date');await expect(dialog.getByLabel('С даты',{exact:true})).toHaveValue('2026-10-14');await expect(dialog.getByLabel('По дату',{exact:true})).toHaveValue('2026-10-16');await dialog.getByRole('button',{name:'Готово'}).click();
 await type.selectOption('meeting');await expect(summary).toHaveText('13:05 — 23:59');await summary.click();await start.fill('');await end.fill('');await dialog.getByRole('button',{name:'Готово'}).click();await expect(summary).toHaveText('Указать время');
 const after=await d.snapshot(),saved=after.blocks.find(b=>b.uuid===parent)!,original=before.blocks.find(b=>b.uuid===parent)!;
 expect(saved.metadata).toEqual({kind:'meeting',taskFrom:'2026-10-14',taskTo:'2026-10-16'});for(const key of ['uuid','content','document','parent','page','order']as const)expect(saved[key]).toEqual(original[key]);expect(after.blocks.find(b=>b.uuid===child)).toEqual(before.blocks.find(b=>b.uuid===child));
 await summary.click();await start.fill('13:05');await end.fill('23:59');await dialog.getByRole('button',{name:'Готово'}).click();await summary.click();await page.screenshot({path:test.info().outputPath('journal-time-24.png')});
});
test('en-US event time rejects partial drafts and renders canonical time in shared journal rows after reload',async({page})=>{
 const d=new ProjectJournalDriver(page);const project=await d.project(`24-hour ${Date.now()}`),event=await d.capture('meeting',[project]);await d.go(`/events/${event.uuid}`);
 const input=d.card(event.uuid).getByLabel('Время встречи',{exact:true});await explicitTime(input);await expect(input).toHaveValue('');
 for(const time of ['00:00','13:05','23:59']){await input.fill(time);await expect.poll(async()=>(await d.event(event.uuid)).localTime).toBe(time);await expect(input).toHaveValue(time);}
 await input.fill('13:05');await expect.poll(async()=>(await d.event(event.uuid)).localTime).toBe('13:05');const before=await d.snapshot();
 for(const invalid of ['1','13:','24:00','12:60']){
  await input.fill(invalid);await input.press('Tab');await expect(input).toHaveValue(invalid);await expect(input).toHaveAttribute('aria-invalid','true');await expect(d.card(event.uuid).getByRole('alert')).toContainText('ЧЧ:ММ');expect(await d.snapshot()).toEqual(before);
 }
 await input.fill('');await expect.poll(async()=>(await d.event(event.uuid)).localTime).toBeUndefined();await input.fill('23:59');await expect.poll(async()=>(await d.event(event.uuid)).localTime).toBe('23:59');
 await page.reload();await expect(input).toHaveValue('23:59');await explicitTime(input);await expect(d.card(event.uuid).getByRole('alert')).toHaveCount(0);await expect(d.card(event.uuid).getByLabel('Дата записи',{exact:true})).toHaveAttribute('type','date');
 for(const path of ['/journal',`/projects/${project}/journal`]){await d.go(path);if(path.includes('/projects/')){await page.getByLabel('С даты',{exact:true}).fill(D);await page.getByLabel('По дату',{exact:true}).fill(D);}await expect(d.row(event.uuid)).toContainText('23:59');await expect(d.row(event.uuid)).not.toContainText(/AM|PM/);}
 const after=await d.snapshot();expect(after.pages).toEqual(before.pages);expect(after.blocks).toEqual(before.blocks);
 await d.go(`/events/${event.uuid}`);await page.screenshot({path:test.info().outputPath('event-time-24.png')});
});
