import { test, expect } from '@playwright/test';
import { ProjectJournalDriver, holdRequest, recoveryReload } from '../support/project-journal-ui.js';

test('metadata whose owner disappeared stays copyable and stops automatic replay after reload',async({page})=>{
  const d=new ProjectJournalDriver(page);const e=await d.capture();await d.go(`/events/${e.uuid}`);let attempts=0;
  await page.route('**/local/editor',async route=>{const raw:unknown=route.request().postDataJSON();if(raw&&typeof raw==='object'&&'kind'in raw&&raw.kind==='workspace.command'&&'command'in raw&&raw.command&&typeof raw.command==='object'&&'kind'in raw.command&&raw.command.kind==='event.rename'){attempts++;await route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:'Held metadata rejection'})});}else await route.fallback();});
  await page.getByRole('textbox',{name:'Название события',exact:true}).fill('Сохранить название исчезнувшего события');
  expect(await page.evaluate(()=>localStorage.getItem('tessera.session.v1'))).toContain('Сохранить название исчезнувшего события');
  await expect(page.getByRole('alert')).toContainText('Held metadata rejection');
  await d.legacy({kind:'history.undo'});await d.legacy({kind:'history.undo'});const before=await d.snapshot();const oldAttempts=attempts;
  await recoveryReload(page);await expect(page.getByRole('region',{name:'Восстановление метаданных'})).toBeVisible();
  await expect(page.getByRole('textbox',{name:'Сохранённое изменение'})).toHaveValue(/Сохранить название исчезнувшего события/);
  await expect(page.getByRole('status')).toHaveText('');expect(attempts).toBe(oldAttempts);expect(await d.snapshot()).toEqual(before);
});

test('metadata input without blur is recoverable in the same carrier after deliberate reload', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const e = await d.capture('note', [], 'Тело остаётся тем же'); await d.go(`/events/${e.uuid}`);
  await page.getByRole('textbox', { name: 'Название события', exact: true }).fill('Название до потери фокуса');
  expect(await page.getByRole('status').textContent()).toBe('Сохранение…');
  const stored = await page.evaluate(() => localStorage.getItem('tessera.session.v1'));
  expect(stored).toContain('Название до потери фокуса'); expect(stored).toContain('event.rename');
  await recoveryReload(page);
  await expect.poll(async () => (await d.event(e.uuid)).displayTitle).toBe('Название до потери фокуса');
  expect((await d.snapshot()).blocks.find(b => b.uuid === e.body)?.content).toBe('Тело остаётся тем же');
  expect((await d.snapshot()).pages.filter(p => p.uuid === e.uuid)).toHaveLength(1);
});

test('newer metadata input survives an older held acknowledgement without a self-conflict', async ({ page }) => {
  const d=new ProjectJournalDriver(page);const e=await d.capture();await d.go(`/events/${e.uuid}`);
  const gate=await holdRequest(page,payload=>payload.kind==='workspace.command'&&(payload.command as {kind?:string})?.kind==='event.rename',true);
  try {
    const title=page.getByRole('textbox',{name:'Название события',exact:true});await title.fill('Первое');await expect.poll(gate.entered).toBe(true);
    await title.fill('Первое и последнее');gate.release();
    await expect.poll(async()=>(await d.event(e.uuid)).displayTitle).toBe('Первое и последнее');await expect(title).toHaveValue('Первое и последнее');
    expect((await d.snapshot()).blocks.find(b=>b.uuid===e.body)?.content).toBe('Общие заметки');
  }finally{await gate.dispose();}
});

test('foreign metadata stays copyable in the same carrier across repeated reloads without replay', async ({page})=>{
  const d=new ProjectJournalDriver(page);const e=await d.capture();await d.go(`/events/${e.uuid}`);const before=await d.snapshot();
  const request={...await d.request({kind:'event.rename',uuid:e.uuid,displayTitle:'Из другого графа'}),graphId:crypto.randomUUID()};
  await page.addInitScript(request=>{if(localStorage.getItem('test.foreign-fixture-installed'))return;localStorage.setItem('test.foreign-fixture-installed','1');localStorage.setItem('tessera.session.v1',JSON.stringify({version:1,pageId:null,collapsed:[],selected:[],maxBlock:null,scrollY:0,focus:null,drafts:[],pendingWorkspaceOperations:[request]}));},request);
  for(let attempt=0;attempt<2;attempt++){
    await recoveryReload(page);await expect(page.getByRole('region',{name:'Восстановление метаданных'})).toBeVisible();
    await expect(page.getByRole('textbox',{name:'Сохранённое изменение'})).toHaveValue(/Из другого графа/);
    expect(await d.snapshot()).toEqual(before);
    expect(await page.evaluate(()=>localStorage.getItem('tessera.session.v1'))).toContain('Из другого графа');
  }
});

test('PJ14/15 untouched capture is local; immediate text saves without classification', async ({ page }) => {
  const d = new ProjectJournalDriver(page); await d.go('/journal'); const before = await d.snapshot();
  await d.quick(); await page.getByRole('button', { name: 'Закрыть запись', exact: true }).click(); expect(await d.snapshot()).toEqual(before);
  const capture = await d.quick('note', 'Последняя мысль'); const saved = await d.readyEvent(capture.body, 'Последняя мысль');
  const event = await d.event(saved.uuid); expect(event.projects).toEqual([]); expect(event.displayTitle).toBe('Заметка');
  expect(await page.getByRole('textbox', { name: 'Название события', exact: true }).inputValue()).toBe('Заметка');
});

test('PJ16/60 held creation preserves newest rich draft, exact editor DOM and interior caret', async ({ page }) => {
  const d = new ProjectJournalDriver(page); await d.go('/journal');
  const gate = await holdRequest(page, payload => payload.kind === 'workspace.command' && (payload.command as { kind?: string })?.kind === 'event.create');
  try {
    const capture = await d.quick('note', 'Alpha beta'); await expect.poll(gate.entered).toBe(true);
    await capture.editor.press('Home'); await capture.editor.press('ArrowRight'); await capture.editor.press('ArrowRight'); await capture.editor.pressSequentially('!');
    const handle = await capture.editor.elementHandle(); const before = await page.evaluate(() => ({ offset: getSelection()?.anchorOffset, text: document.querySelector('[contenteditable="true"]')?.textContent, url: location.href }));
    const stored = await page.evaluate(() => localStorage.getItem('tessera.session.v1')); expect(stored).toContain('Al!pha beta'); expect(stored).toContain('pendingWorkspaceOperations');
    gate.release(); await expect.poll(async () => (await d.snapshot()).blocks.some(b => b.uuid === capture.body)).toBe(true);
    expect(await capture.editor.evaluate((node, old) => node === old, handle)).toBe(true);
    expect(await page.evaluate(() => ({ offset: getSelection()?.anchorOffset, text: document.querySelector('[contenteditable="true"]')?.textContent, url: location.href }))).toEqual(before);
    await d.readyEvent(capture.body, 'Al!pha beta'); expect((await d.snapshot()).blocks.filter(b => b.uuid === capture.body)).toHaveLength(1);
  } finally { await gate.dispose(); }
});

test('PJ32 rejected capture retains copyable input and source until explicit retry', async ({ page }) => {
  const d = new ProjectJournalDriver(page); await d.go('/journal'); let reject = true;
  await page.route('**/local/editor', async route => {
    if (reject && (route.request().postData() ?? '').includes('event.create')) await route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'Capture save refused' }) });
    else await route.fallback();
  });
  const capture = await d.quick('note', 'Нельзя потерять!'); await expect(page.getByRole('alert')).toContainText('Capture save refused');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page).toHaveURL(/\/journal$/); await expect(capture.editor).toContainText('Нельзя потерять!');
  reject = false; await page.getByRole('button', { name: 'Повторить сохранение', exact: true }).click(); await expect(page).toHaveURL(/\/projects$/);
  expect((await d.snapshot()).blocks.find(b => b.uuid === capture.body)?.content).toBe('Нельзя потерять!');
});

test('PJ16/17 lost durable creation response and reload reuse the frozen UUID and latest draft', async ({ page }) => {
  const d = new ProjectJournalDriver(page); await d.go('/journal'); let committed = false; let operation: unknown;
  await page.route('**/local/editor', async route => {
    const raw: unknown = route.request().postDataJSON();
    if (!committed && raw && typeof raw === 'object' && 'command' in raw && (raw.command as {kind?:string}).kind === 'event.create') {
      operation = raw; const response = await route.fetch(); expect(response.ok()).toBe(true); committed = true; await route.abort('failed');
    } else await route.fallback();
  });
  const capture = await d.quick('note', 'Черновик после потерянного ACK!'); await expect.poll(() => committed).toBe(true);
  await expect(page.getByRole('alert')).toBeVisible();
  const expected = (operation as {command:{uuid:string;body:string}}).command;
  expect(expected.body).toBe(capture.body); await recoveryReload(page);
  const saved = await d.readyEvent(capture.body, 'Черновик после потерянного ACK!'); expect(saved.uuid).toBe(expected.uuid);
  expect((await d.snapshot()).pages.filter(p => p.uuid === expected.uuid)).toHaveLength(1);
});

test('PJ59 held capture plus quota failure visibly retains its latest copyable text', async ({ page }) => {
  const d = new ProjectJournalDriver(page); await d.go('/journal');
  await page.evaluate(() => { const original = Storage.prototype.setItem; Storage.prototype.setItem = function(k,v) {
    if (k === 'tessera.session.v1') throw new Error('quota'); original.call(this,k,v);
  }; });
  const gate = await holdRequest(page, payload => payload.kind === 'workspace.command' && (payload.command as { kind?: string })?.kind === 'event.create');
  try {
    const capture = await d.quick('note', 'Не потерять последнюю букву!'); await expect.poll(gate.entered).toBe(true);
    await expect(page.getByRole('alert')).toContainText(/черновик|quota|хранилищ/i);
    await expect(capture.editor).toContainText('Не потерять последнюю букву!'); await expect(page).toHaveURL(/\/journal$/);
    expect(await capture.editor.textContent()).toContain('!');
  } finally { await gate.dispose(); }
});

test('PJ13/33 held creation and application IME events drain final input before project exit', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const p = await d.project(`IME ${Date.now()}`); await d.go(`/projects/${p}/journal`);
  const gate = await holdRequest(page, payload => payload.kind === 'workspace.command' && (payload.command as { kind?: string })?.kind === 'event.create');
  try {
    const capture = await d.quick('meeting', 'Ранний текст'); await expect.poll(gate.entered).toBe(true);
    await capture.editor.dispatchEvent('compositionstart'); await capture.editor.fill('Последний ввод IME!');
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/projects/${p}/journal$`)); gate.release();
    await capture.editor.dispatchEvent('compositionend', { data: '!' }); await expect(page).toHaveURL(url=>url.pathname==='/journal');
    const state = await d.snapshot(); const b = state.blocks.find(b => b.uuid === capture.body)!; expect(b.content).toBe('Последний ввод IME!');
    expect((await d.event(b.page)).projects).toEqual([p]);
  } finally { await gate.dispose(); }
});
