import { expect, test, type Page } from '@playwright/test';

async function openDraft(page: Page) {
  await page.goto('/pages');
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Workspace draft ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await expect(page).toHaveURL(/\/pages\/[0-9a-f-]+$/);
  const source = page.url();
  await page.getByRole('button', { name: '+ Добавить блок', exact: true }).click();
  const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  await expect(editor).toBeVisible();
  return { source, editor };
}

test('pending acknowledgement keeps the full draft in the durable session carrier', async ({ page }) => {
  const { source, editor } = await openDraft(page);
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
  let saving = false;
  await page.route('**/local/editor', async route => {
    if ((route.request().postData() ?? '').includes('block.content.set')) { saving = true; await gate; }
    await route.continue();
  });
  try {
    await editor.fill('Must survive an interrupted acknowledgement');
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
    await expect.poll(() => saving).toBe(true);
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('tessera.session.v1')!).drafts as unknown[]);
    expect(JSON.stringify(stored)).toContain('Must survive an interrupted acknowledgement');
    expect(page.url()).toBe(source);
  } finally { release(); }
});

test('manual commit acknowledgement retains newer input before a section exit', async ({ page }) => {
  const { source, editor } = await openDraft(page);
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
  let saving = false;
  await page.route('**/local/editor', async route => {
    if ((route.request().postData() ?? '').includes('block.content.set') && !saving) { saving = true; await gate; }
    await route.continue();
  });
  try {
    await editor.fill('Explicit commit'); await editor.press('Control+Enter');
    await expect.poll(() => saving).toBe(true);
    await editor.fill('Newer input must survive');
    release(); await expect(editor).toHaveCount(0);
    await expect(page.locator('main')).toContainText('Newer input must survive');
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await page.goto(source); await expect(page.locator('main')).toContainText('Newer input must survive');
  } finally { release(); }
});

test('unchanged activated canonical content exits without another graph write', async ({ page }) => {
  const { source, editor } = await openDraft(page);
  await editor.fill('Canonical unchanged'); await editor.press('Control+Enter');
  await expect(editor).toHaveCount(0); await page.goto(source);
  let writes = 0; page.on('request', request => { if ((request.postData() ?? '').includes('block.content.set')) writes++; });
  await page.getByRole('textbox', { name: 'Текст блока', exact: true }).click();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/); expect(writes).toBe(0);
});

test('Back followed by the source section keeps committed URL and UI coherent', async ({ page }) => {
  const { source, editor } = await openDraft(page);
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
  let saving = false;
  await page.route('**/local/editor', async route => {
    if ((route.request().postData() ?? '').includes('block.content.set')) { saving = true; await gate; }
    await route.continue();
  });
  try {
    await editor.fill('Back then stay'); await page.getByRole('button', { name: 'Назад', exact: true }).click();
    await expect.poll(() => saving).toBe(true);
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
    release(); await expect(page.getByRole('status')).toHaveText('');
    await expect(page).toHaveURL(source); await expect(page.locator('main')).toContainText('Back then stay');
  } finally { release(); }
});

test('history rejection compensates the address without adding entries or losing the draft', async ({ page }) => {
  const { source, editor } = await openDraft(page);
  const length = await page.evaluate(() => history.length);
  let reject = true;
  await page.route('**/local/editor', async route => {
    if (reject && (route.request().postData() ?? '').includes('block.content.set')) await route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'History save refused' }) });
    else await route.continue();
  });
  await editor.fill('History draft!');
  await page.getByRole('button', { name: 'Назад', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('History save refused');
  await expect(page).toHaveURL(source);
  expect(await page.evaluate(() => history.length)).toBe(length);
  await expect(editor).toContainText('History draft!');
  reject = false; await page.getByRole('button', { name: 'Повторить сохранение' }).click();
  await expect(page).toHaveURL(/\/pages$/);
  await page.goto(source); await expect(page.locator('main')).toContainText('History draft!');
});

test('unknown history entry recovers the source without overwriting foreign state', async ({ page }) => {
  const { source, editor } = await openDraft(page);
  await page.evaluate(source => { history.pushState({ foreign: 'keep' }, '', '/projects'); history.pushState({ foreign: 'source' }, '', source); }, source);
  const length = await page.evaluate(() => history.length);
  let reject = true;
  await page.route('**/local/editor', async route => {
    if (reject && (route.request().postData() ?? '').includes('block.content.set')) await route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'Unknown history refused' }) });
    else await route.continue();
  });
  await editor.fill('Unknown entry draft'); await page.getByRole('button', { name: 'Назад', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Unknown history refused');
  await expect(page).toHaveURL(source);
  expect(await page.evaluate(() => history.state.foreign as unknown)).toBe('keep');
  expect(await page.evaluate(() => history.length)).toBe(length);
  reject = false; await page.getByRole('button', { name: 'Повторить сохранение' }).click();
  await expect(page).toHaveURL(/\/projects$/);
  expect(await page.evaluate(() => history.length)).toBe(length);
});

test('empty leaf settles on section exit while an empty parent keeps its child', async ({ page, request }) => {
  const { source, editor } = await openDraft(page);
  const uuid = await editor.locator('xpath=ancestor::*[@data-uuid]').getAttribute('data-uuid');
  expect(uuid).toMatch(/^[0-9a-f-]{36}$/);
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  const snapshot = (await (await request.post('/local/editor', { data: 'null', headers: { 'Content-Type': 'application/json' } })).json()).snapshot as { blocks: { uuid: string }[] };
  expect(snapshot.blocks.some(block => block.uuid === uuid)).toBe(false);
  await page.goto(source); await expect(page.locator('[data-testid="block-row"]')).toHaveCount(0);
  await page.getByRole('button', { name: '+ Добавить блок', exact: true }).click();
  await editor.fill('Parent'); await editor.press('Control+Enter'); await expect(editor).toHaveCount(0);
  const parent = await page.locator('[data-testid="block-row"]').getAttribute('data-uuid');
  const current = (await (await request.post('/local/editor', { data: 'null', headers: { 'Content-Type': 'application/json' } })).json()).snapshot as { revision: number };
  const response = await request.post('/local/editor', { data: { operationId: crypto.randomUUID(), revision: current.revision, command: { kind: 'block.insert', parent, content: 'Child survives' } } });
  expect(response.ok()).toBe(true); await page.reload();
  await page.locator(`[data-uuid="${parent}"]`).getByRole('textbox', { name: 'Текст блока', exact: true }).click();
  await editor.fill('');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/); await page.goto(source);
  await expect(page.locator(`[data-uuid="${parent}"]`)).toHaveCount(1);
  await expect(page.locator('main')).toContainText('Child survives');
});

test('already acknowledged content and open editor menu do not create another write on exit', async ({ page }) => {
  const { editor } = await openDraft(page);
  let writes = 0;
  page.on('request', request => { if ((request.postData() ?? '').includes('block.content.set')) writes++; });
  await editor.fill('Acknowledged content');
  await expect.poll(() => writes).toBe(1);
  await expect(page.getByRole('status')).toHaveText('');
  await editor.press('Control+Shift+KeyP');
  await expect(page.getByRole('toolbar')).toBeVisible();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/); expect(writes).toBe(1);
});

test('WS12 refused save retains the source draft until explicit retry', async ({ page }) => {
  const { source, editor } = await openDraft(page);
  let reject = true;
  await page.route('**/local/editor', async route => {
    if ((route.request().postData() ?? '').includes('block.content.set') && reject) {
      await route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'Stale revision; draft rejected' }) });
    } else await route.continue();
  });
  await editor.fill('Recoverable draft!');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Stale revision');
  expect(page.url()).toBe(source);
  await expect(page.locator('main')).toContainText('Recoverable draft!');
  reject = false;
  await page.getByRole('button', { name: 'Повторить сохранение' }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await page.goto(source);
  await expect(page.getByRole('textbox', { name: 'Текст блока', exact: true })).toContainText('Recoverable draft!');
});

test('WS16 current section pointer activation retains editor DOM and caret', async ({ page }) => {
  const { source, editor } = await openDraft(page);
  await editor.fill('Caret stays');
  await editor.evaluate(element => { element.setAttribute('data-workspace-same-editor', 'yes'); });
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  expect(page.url()).toBe(source);
  await expect(editor).toHaveAttribute('data-workspace-same-editor', 'yes');
  await expect(editor).toBeFocused();
});

test('WS14 rapid section requests share one content operation and show the latest target', async ({ page }) => {
  const { editor } = await openDraft(page);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let writes = 0;
  await page.route('**/local/editor', async route => {
    if ((route.request().postData() ?? '').includes('block.content.set')) { writes++; await gate; }
    await route.continue();
  });
  try {
    await editor.fill('Single source draft');
    const rail = page.getByRole('navigation', { name: 'Разделы' });
    await rail.getByRole('link', { name: 'Проекты', exact: true }).click();
    await rail.getByRole('link', { name: 'Журнал', exact: true }).click();
    await expect.poll(() => writes).toBe(1);
    release();
    await expect(page).toHaveURL(/\/journal$/);
    expect(writes).toBe(1);
  } finally { release(); }
});

test('composition completes before navigation commits the final input', async ({ page }) => {
  const { source, editor } = await openDraft(page);
  await editor.dispatchEvent('compositionstart');
  await editor.fill('IME draft');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
  expect(page.url()).toBe(source);
  await expect(editor).toBeVisible();
  await editor.fill('IME final');
  await editor.dispatchEvent('compositionend', { data: 'final' });
  await expect(page).toHaveURL(/\/projects$/);
  await page.goto(source);
  await expect(page.getByRole('textbox', { name: 'Текст блока', exact: true })).toContainText('IME final');
});

test('composition beginning during a held save also delays publication', async ({ page }) => {
  const { source, editor } = await openDraft(page);
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
  let saving = false;
  await page.route('**/local/editor', async route => {
    if ((route.request().postData() ?? '').includes('block.content.set') && !saving) { saving = true; await gate; }
    await route.continue();
  });
  try {
    await editor.fill('Before composition');
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
    await expect.poll(() => saving).toBe(true);
    await editor.dispatchEvent('compositionstart'); await editor.fill('Interim composition'); release();
    await page.waitForTimeout(100);
    expect(page.url()).toBe(source); await expect(editor).toBeVisible();
    await editor.fill('Final composed text'); await editor.dispatchEvent('compositionend');
    await expect(page).toHaveURL(/\/projects$/); await page.goto(source);
    await expect(page.locator('main')).toContainText('Final composed text');
  } finally { release(); }
});

test('WS11 existing page links wait for the last draft acknowledgement', async ({ page }) => {
  await page.goto('/pages');
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Workspace RED ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await expect(page).toHaveURL(/\/pages\/[0-9a-f-]+$/);
  const source = page.url();
  await page.getByRole('button', { name: '+ Добавить блок', exact: true }).click();
  const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  await expect(editor).toBeVisible();
  let release!: () => void;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  let saving = false;
  await page.route('**/local/editor', async route => {
    const payload = route.request().postData() ?? '';
    if (payload.includes('block.content.set')) { saving = true; await blocked; }
    await route.continue();
  });
  try {
    await editor.fill('Последний символ!');
    await page.locator('main .breadcrumb').getByRole('link', { name: 'Страницы', exact: true }).click();
    await expect.poll(() => saving).toBe(true);
    expect(page.url(), 'unacknowledged draft must keep source URL and editor view').toBe(source);
    await expect(page.locator('main')).toContainText('Последний символ!');
    release();
    await expect(page).toHaveURL(/\/pages$/);
    await page.goto(source);
    await expect(page.getByRole('textbox', { name: 'Текст блока', exact: true })).toContainText('Последний символ!');
  } finally { release(); }
});
