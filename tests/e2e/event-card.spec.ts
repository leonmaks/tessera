import { test, expect } from '@playwright/test';
import { ProjectJournalDriver, holdRequest } from '../support/project-journal-ui.js';

for (const kind of ['note', 'task'] as const) test(`${kind} offers no forbidden participant edit and leaves through clean acknowledged navigation`, async ({ page }) => {
  const d = new ProjectJournalDriver(page); const e = await d.capture(kind); const before = await d.snapshot(); await d.go(`/events/${e.uuid}`);
  await expect(d.card(e.uuid)).toBeVisible(); await expect(page.getByRole('combobox', { name: 'Добавить участника', exact: true })).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === '/projects'); await expect(page.getByRole('alert')).toHaveCount(0); expect(await d.snapshot()).toEqual(before);
});

test('meeting retains valid participant UUID editing after kind-specific controls', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const person = (await d.legacy({ kind: 'page.create', title: `Meeting person ${Date.now()}` })).focus!; const e = await d.capture('meeting');
  await d.go(`/events/${e.uuid}`); await page.getByRole('combobox', { name: 'Добавить участника', exact: true }).selectOption(person);
  await expect.poll(async () => (await d.event(e.uuid))?.participants).toEqual([person]); await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click(); await expect(page).toHaveURL(url => url.pathname === '/projects');
});

test('raw layout fallback exposes every canonical block without opening protected headers for editing',async({page})=>{
  const d=new ProjectJournalDriver(page);const e=await d.capture('meeting');const extra=(await d.legacy({kind:'block.insert',parent:e.uuid,content:'Дополнительный материал'})).focus!;
  expect((await d.event(e.uuid)).fieldStatus).toBe('raw-fallback');const before=await d.snapshot();await d.go(`/events/${e.uuid}`);
  await expect(d.body(e.body)).toContainText('Общие заметки');await expect(d.body(extra)).toHaveText('Дополнительный материал');await expect(d.body(e.notesRoot)).toHaveText('Заметки');
  await d.body(e.notesRoot).click();await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);expect(await d.snapshot()).toEqual(before);
});

test('inline topic creation follows a held notes save and keeps the same body and card',async({page})=>{
  const d=new ProjectJournalDriver(page);const e=await d.capture();await d.go(`/events/${e.uuid}`);
  const gate=await holdRequest(page,payload=>(payload.command as {kind?:string})?.kind==='block.content.set',true);
  try{await d.edit(e.body,'Заметки до новой темы');await page.getByRole('textbox',{name:'Название новой темы',exact:true}).fill(`Тема после save ${Date.now()}`);await expect.poll(gate.entered).toBe(true);
    await page.getByRole('button',{name:'Создать и связать',exact:true}).click();gate.release();await expect.poll(async()=>(await d.event(e.uuid)).projects.length).toBe(1);
    expect((await d.snapshot()).blocks.find(block=>block.uuid===e.body)?.content).toBe('Заметки до новой темы');await expect(d.card(e.uuid)).toBeVisible();await expect(page).toHaveURL(new RegExp(`/events/${e.uuid}$`));
  }finally{await gate.dispose();}
});

test('note promotion drains pending notes before adding meeting semantics without a false stale conflict',async({page})=>{
  const d=new ProjectJournalDriver(page);const e=await d.capture();await d.go(`/events/${e.uuid}`);await d.edit(e.body,'Последняя мысль до преобразования');
  await page.getByRole('button',{name:'Преобразовать во встречу',exact:true}).click();await expect.poll(async()=>(await d.event(e.uuid)).eventKind).toBe('meeting');
  expect((await d.snapshot()).blocks.find(block=>block.uuid===e.body)?.content).toBe('Последняя мысль до преобразования');
  await expect(page.getByRole('button',{name:'Развернуть поле Протокол',exact:true})).toBeVisible();
});

test('scoped unlink waits for a rejected body save and explicit retry completes the original intent',async({page})=>{
  const d=new ProjectJournalDriver(page);const aName=`Reject unlink A ${Date.now()}`;const a=await d.project(aName);const b=await d.project(`Reject unlink B ${Date.now()}`);const e=await d.capture('meeting',[a,b]);const source=`/projects/${a}/journal/${e.uuid}`;await d.go(source);let reject=true;
  await page.route('**/local/editor',async route=>{const text=route.request().postData()??'';if(reject&&text.includes('block.content.set'))await route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:'Rejected body before unlink'})});else await route.fallback();});
  await d.edit(e.body,'Последнее слово нельзя потерять!');await page.getByRole('button',{name:`Убрать из проекта ${aName}`,exact:true}).click();await expect(page.getByRole('alert')).toContainText('Rejected body before unlink');
  expect((await d.event(e.uuid)).projects).toEqual([a,b].sort());await expect(page).toHaveURL(new RegExp(`${source}$`));await expect(d.body(e.body)).toContainText('Последнее слово нельзя потерять!');
  reject=false;await page.getByRole('button',{name:'Повторить сохранение',exact:true}).click();await expect(page).toHaveURL(new RegExp(`/projects/${a}/journal$`));
  expect((await d.event(e.uuid)).projects).toEqual([b]);expect((await d.snapshot()).blocks.find(block=>block.uuid===e.body)?.content).toBe('Последнее слово нельзя потерять!');
});

test('universal card keeps tree controls and fullscreen accessible across viewport widths',async({page},info)=>{
  const d=new ProjectJournalDriver(page);const e=await d.capture('meeting',[],'Длинный материал '+ 'W'.repeat(900)+'\nПоследняя строка');
  await d.legacy({kind:'block.insert',parent:e.body,content:'Дочерний блок'});const before=await d.snapshot();await d.go(`/events/${e.uuid}`);
  for(const width of [1280,700,420]){
    await page.setViewportSize({width,height:820});const row=page.locator(`[data-uuid="${e.body}"]`);const fold=row.locator(':scope > .fold');await expect(fold).toBeEnabled();
    await fold.scrollIntoViewIfNeeded();const main=await page.locator('main').boundingBox();const box=await fold.boundingBox();expect(box!.x).toBeGreaterThanOrEqual(main!.x);
    expect(await page.locator('main').evaluate(node=>node.scrollWidth<=node.clientWidth+2)).toBe(true);
    await page.screenshot({path:info.outputPath(`universal-card-${width}.png`)});
    await row.getByRole('button',{name:'Развернуть блок на весь экран',exact:true}).click();await expect(row).toHaveClass(/\bmax\b/);
    await row.getByRole('button',{name:'Выйти из полноэкранного блока',exact:true}).click();await expect(row).not.toHaveClass(/\bmax\b/);
  }
  expect(await d.snapshot()).toEqual(before);
});

test('canonical field selection exposes existing semantic indent controls', async({page})=>{
  const d=new ProjectJournalDriver(page);const e=await d.capture();const second=(await d.legacy({kind:'block.insert',parent:e.notesRoot,content:'Второй'})).focus!;
  await d.go(`/events/${e.uuid}`);await page.locator(`[data-uuid="${second}"]`).getByRole('button',{name:'Выбрать блок',exact:true}).click();
  await page.getByRole('button',{name:'Вложить',exact:true}).click();
  await expect.poll(async()=>(await d.snapshot()).blocks.find(b=>b.uuid===second)?.parent).toBe(e.body);
});

test('canonical field structural keys insert a sibling after the body subtree within its owned field', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const e = await d.capture();
  const child = (await d.legacy({kind:'block.insert',parent:e.body,content:'Потомок'})).focus!;
  await d.go(`/events/${e.uuid}`); const editor = await d.edit(e.body,'Родитель'); await editor.press('Alt+Shift+ArrowDown');
  await expect.poll(async () => (await d.snapshot()).blocks.filter(b => b.parent === e.notesRoot).length).toBe(2);
  expect((await d.snapshot()).blocks.filter(b => b.parent === e.body)).toHaveLength(1);
  expect((await d.snapshot()).blocks.find(b => b.uuid === child)?.parent).toBe(e.body);
});

test('Knowledge shows the stored ordinary title verbatim while the card retains display title', async ({ page }) => {
  const d = new ProjectJournalDriver(page); await d.capture(); const e = await d.capture(); const stored=(await d.snapshot()).pages.find(p=>p.uuid===e.uuid)!.content;
  expect(stored).not.toBe((await d.event(e.uuid)).displayTitle);
  await d.go(`/pages/${e.uuid}`); await expect(page.locator('main [data-canonical-title]')).toHaveText(stored);
  await expect(page.getByRole('textbox',{name:'Название события',exact:true})).toHaveValue('Заметка');
  const gate=await holdRequest(page,payload=>payload.kind==='query'&&payload.name==='workspace.event');
  try{
    const displayTitle=`Внешнее название ${Date.now()}`;await d.semantic({kind:'event.rename',uuid:e.uuid,displayTitle});await expect.poll(gate.entered).toBe(true);
    await expect(page.locator('main [data-canonical-title]')).toHaveText(stored);await expect(page.getByRole('textbox',{name:'Название события',exact:true})).toHaveValue('Заметка');
    gate.release();await expect(page.locator('main [data-canonical-title]')).toHaveText(displayTitle);await expect(page.getByRole('textbox',{name:'Название события',exact:true})).toHaveValue(displayTitle);
  }finally{await gate.dispose();}
});
test('PJ29/30/31 universal fields share canonical Minutes and use reference labels', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const a = await d.project(`Card A ${Date.now()}`); const b = await d.project(`Card B ${Date.now()}`);
  const e = await d.capture('meeting', [a, b]); const u = (await d.legacy({ kind: 'page.create', title: `Участник ${Date.now()}` })).focus!;
  await d.go(`/projects/${b}/journal/${e.uuid}`); const before = await d.snapshot();
  const minutes = page.getByRole('button', { name: 'Развернуть поле Протокол', exact: true }); await minutes.focus(); await minutes.press('Space');
  await d.save(e.minutesBody!, 'Решили начать');
  await page.getByRole('combobox', { name: 'Добавить участника', exact: true }).selectOption(u);
  await expect.poll(async () => (await d.event(e.uuid)).participants).toEqual([u]);
  await d.legacy({ kind: 'page.rename', uuid: u, title: 'Новый участник' }); await page.reload(); await expect(page.locator('main')).toContainText('Новый участник');
  await d.go(`/projects/${a}/journal/${e.uuid}`); await page.getByRole('button', { name: 'Развернуть поле Протокол', exact: true }).click(); await expect(d.body(e.minutesBody!)).toHaveText('Решили начать');
  expect((await d.snapshot()).blocks.map(b => b.uuid)).toEqual(before.blocks.map(b => b.uuid));
});

test('PJ55 inline initiative creation/link commits once and retains card context', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const e = await d.capture(); await d.go(`/events/${e.uuid}`); const before = await d.snapshot();
  await page.getByRole('textbox', { name: 'Название новой темы', exact: true }).fill(`New Topic ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать и связать', exact: true }).click();
  await expect.poll(async () => (await d.event(e.uuid)).projects.length).toBe(1);
  expect((await d.snapshot()).revision).toBe(before.revision + 1); await expect(page).toHaveURL(new RegExp(`/events/${e.uuid}$`)); await expect(d.body(e.body)).toHaveText('Общие заметки');
});

test('PJ09/10 scoped unlink saves latest body, returns to that journal and preserves other links', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const aName = `Unlink A ${Date.now()}`; const a = await d.project(aName); const b = await d.project(`Unlink B ${Date.now()}`);
  const e = await d.capture('meeting', [a,b]); await d.go(`/projects/${a}/journal/${e.uuid}`);
  await d.edit(e.body, 'Последнее слово перед отвязкой!');
  await page.getByRole('button', { name: `Убрать из проекта ${aName}`, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/projects/${a}/journal$`));
  expect((await d.event(e.uuid)).projects).toEqual([b]); expect((await d.snapshot()).blocks.find(block => block.uuid === e.body)?.content).toBe('Последнее слово перед отвязкой!');
  expect((await d.journal({kind:'project',uuid:a})).rows).toEqual([]);
  expect((await d.journal({kind:'project',uuid:b})).rows.filter(row => row.eventUuid === e.uuid)).toHaveLength(1);
});
