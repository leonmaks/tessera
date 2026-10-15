import { test, expect } from '@playwright/test';
import { ProjectJournalDriver, recoveryReload, id, holdRequest } from '../support/project-journal-ui.js';

test('removed project preserves held capture text and its intent as read-only recovery input', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const p = await d.project(`Held removed scope ${Date.now()}`); await d.go(`/projects/${p}/journal`);
  const gate = await holdRequest(page, raw => raw.kind === 'workspace.command' && typeof raw.command === 'object' && raw.command !== null && 'kind' in raw.command && raw.command.kind === 'event.create');
  try {
    const text = 'Сохранить при исчезновении проекта'; await d.quick('note', text); await expect.poll(gate.entered).toBe(true);
    await d.legacy({ kind: 'history.undo' }); const after = await d.snapshot(); gate.release();
    await expect(page.locator('main .not-found')).toContainText('Проект');
    await expect(page.getByRole('textbox', { name: 'Текст черновика недоступного журнала', exact: true })).toHaveValue(text);
    await expect(page.getByRole('textbox', { name: 'Создание недоступного журнала', exact: true })).toHaveValue(/event.create/);
    await expect(page.locator('[contenteditable="true"]')).toHaveCount(0); await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('tessera.session.v1'))).toContain(text); expect(await d.snapshot()).toEqual(after);
    await expect(page.getByRole('button', { name: 'Оставить для восстановления', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Оставить для восстановления', exact: true }).click();
    await page.getByRole('link', { name: 'Открыть проекты', exact: true }).click(); await expect(page).toHaveURL(url => url.pathname === '/projects');
    await expect(page.getByRole('textbox', { name: 'Текст восстановленного черновика', exact: true })).toHaveValue(text);
    expect(await page.evaluate(() => localStorage.getItem('tessera.session.v1'))).toContain(text);
    expect(await page.evaluate(() => localStorage.getItem('tessera.session.v1'))).toContain('event.create'); expect(await d.snapshot()).toEqual(after);
    await recoveryReload(page); await expect(page.getByRole('textbox', { name: 'Текст восстановленного черновика', exact: true })).toHaveValue(text);
    await expect(page.getByRole('textbox', { name: 'Сохранённое изменение', exact: true })).toHaveValue(/event.create/);
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click(); await expect(page).toHaveURL(url => url.pathname === '/journal');
    expect(await d.snapshot()).toEqual(after);
  } finally { await gate.dispose(); }
});

for (const detail of [false, true]) test(`cold missing project ${detail ? 'event' : 'journal'} offers explicit recovery without mutation`, async ({ page }) => {
  const d = new ProjectJournalDriver(page); const e = await d.capture(); const missing = id(); const before = await d.snapshot();
  await d.go(`/projects/${missing}/journal${detail ? `/${e.uuid}` : ''}`);
  await expect(page.locator('main .not-found')).toContainText('Проект');
  await expect(page.getByRole('link', { name: 'Открыть проекты', exact: true })).toHaveAttribute('href', '/projects');
  await expect(page.locator('main [data-event], main [data-project-journal]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toHaveCount(0);
  expect(await d.snapshot()).toEqual(before);
});

test('same-path project undo replaces the old journal with not-found and no capture controls', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const p = await d.project(`Removed scope ${Date.now()}`); await d.go(`/projects/${p}/journal`);
  await expect(page.locator(`main [data-project-journal="${p}"]`)).toBeVisible(); await d.legacy({ kind: 'history.undo' }); const after = await d.snapshot();
  await expect(page.locator('main .not-found')).toContainText('Проект'); await expect(page.locator('main [data-project-journal]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toHaveCount(0); expect(await d.snapshot()).toEqual(after);
});

for (const detail of [false, true]) test(`group ${detail ? 'event' : 'journal'} address cannot use descendant preferences as a project owner`, async ({ page }) => {
  const d = new ProjectJournalDriver(page); const g = await d.project(`Group scope ${Date.now()}`, 'group'); const p = await d.project(`Child scope ${Date.now()}`, 'project', g); const e = await d.capture('note', [p]);
  const graphId = (await d.identity()).graphId; const before = await d.snapshot();
  await page.addInitScript(({ graphId, g }) => localStorage.setItem('tessera.project-journal-view.v1', JSON.stringify({ version: 1, graphId, expanded: [g], fields: {}, scopes: {
    [g]: { kind: 'all', from: '2031-01-01', to: '2031-12-31', selectedDate: '2031-03-19', includeDescendants: true, withoutProject: false },
  } })), { graphId, g });
  await d.go(`/projects/${g}/journal${detail ? `/${e.uuid}` : ''}`); await expect(page.locator('main .not-found')).toContainText('Проект');
  await expect(d.card(e.uuid)).toHaveCount(0); await expect(page.locator('main [data-project-journal]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toHaveCount(0); expect(await d.snapshot()).toEqual(before);
});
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
