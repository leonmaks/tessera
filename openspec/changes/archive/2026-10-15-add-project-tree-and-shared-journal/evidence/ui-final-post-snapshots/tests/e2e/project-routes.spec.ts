import { test, expect } from '@playwright/test';
import { ProjectJournalDriver, recoveryReload } from '../support/project-journal-ui.js';
test('project move drains its pending canonical description before changing the hierarchy',async({page})=>{
  const d=new ProjectJournalDriver(page);const p=await d.project(`Move draft ${Date.now()}`);const g=await d.project(`Move group ${Date.now()}`,'group');const body=(await d.legacy({kind:'block.insert',parent:p,content:'Описание'})).focus!;await d.go(`/projects/${p}`);
  await d.edit(body,'Последнее описание');await page.getByRole('combobox',{name:'Родитель проекта',exact:true}).selectOption(g);
  await expect.poll(async()=>{const frame=await d.query('workspace.projects.tree');return 'nodes'in frame?frame.nodes.find(node=>node.uuid===p)?.parent:undefined;}).toBe(g);
  expect((await d.snapshot()).blocks.find(block=>block.uuid===body)?.content).toBe('Последнее описание');
});
test('a rejected project move can be left for deliberate recovery without blocking navigation',async({page})=>{
  const d=new ProjectJournalDriver(page);const p=await d.project(`Cycle parent ${Date.now()}`);const q=await d.project(`Cycle child ${Date.now()}`,'project',p);await d.go(`/projects/${p}`);const before=await d.snapshot();
  await page.getByRole('combobox',{name:'Родитель проекта',exact:true}).selectOption(q);await expect(page.getByRole('alert')).toContainText(/CYCLE/);
  await page.getByRole('button',{name:'Оставить для восстановления',exact:true}).click();
  await page.getByRole('navigation',{name:'Разделы'}).getByRole('link',{name:'Журнал',exact:true}).click();await expect(page).toHaveURL(url=>url.pathname==='/journal');
  await expect(page.getByRole('textbox',{name:'Сохранённое изменение'})).toHaveValue(/project.move/);expect(await d.snapshot()).toEqual(before);
});
test('project name input persists before blur and recovers through its semantic operation',async({page})=>{
  const d=new ProjectJournalDriver(page);const p=await d.project(`Rename draft ${Date.now()}`);await d.go(`/projects/${p}`);
  await page.getByRole('textbox',{name:'Название проекта',exact:true}).fill('Название проекта до blur');
  expect(await page.evaluate(()=>localStorage.getItem('tessera.session.v1'))).toContain('Название проекта до blur');
  await recoveryReload(page);await expect(page.getByRole('textbox',{name:'Название проекта',exact:true})).toHaveValue('Название проекта до blur');
  expect((await d.snapshot()).pages.find(page=>page.uuid===p)?.content).toBe('Название проекта до blur');
});
test('PJ37/38/39 direct project/event routes survive reload and scope mismatch cannot link', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const p = await d.project(`Routes ${Date.now()}`); const e = await d.capture('note', [p]); const foreign = await d.capture(); const before = await d.snapshot();
  for (const path of [`/projects/${p}`, `/projects/${p}/journal`, `/projects/${p}/journal/${e.uuid}`, `/events/${e.uuid}`]) {
    await d.go(path); await page.reload(); await expect(page.locator('main')).not.toContainText('Адрес не найден');
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    if (path === `/projects/${p}`) await expect(page.locator(`main [data-project-overview="${p}"]`)).toBeVisible();
    else if (path === `/projects/${p}/journal`) { await expect(page.locator(`main [data-project-journal="${p}"]`)).toBeVisible(); await expect(d.row(e.uuid)).toBeVisible(); }
    else { await expect(d.card(e.uuid)).toBeVisible(); await expect(d.body(e.body)).toHaveText('Общие заметки'); }
  }
  await d.go(`/projects/${p}/journal/${foreign.uuid}`); await expect(page.locator('.not-found')).toContainText('не связано');
  await expect(page.getByRole('link', { name: 'Открыть событие', exact: true })).toHaveAttribute('href', `/events/${foreign.uuid}`);
  expect(await d.snapshot()).toEqual(before);
});
test('PJ40 project search and preferences restore without activating editors', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const p = await d.project(`Preference ${Date.now()}`); await d.go(`/projects/${p}/journal`);
  await page.getByRole('combobox', { name: 'Виды событий', exact: true }).selectOption('meeting'); await page.getByLabel('С даты', { exact: true }).fill('2031-03-19');
  await page.getByRole('button', { name: 'Поиск на панели' }).click(); await expect(page.getByRole('textbox', { name: 'Поиск', exact: true })).toBeFocused();
  await page.reload(); await expect(page.getByRole('combobox', { name: 'Виды событий', exact: true })).toHaveValue('meeting');
  await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
});
