import { expect, test, type Page } from '@playwright/test';
import { documentToPlainText, parseRichDocument } from '@tessera-ts/domain';
import type { EditorCommand, EditorReply } from '@tessera-ts/domain';
import { awaitSaved } from '../support/save-state.js';

const p = (text: string) => ({ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] });
const doc = (...content: unknown[]) => ({ type: 'doc', schema: 1, content });
async function snapshot(page: Page): Promise<EditorReply> {
  const response = await page.request.post('/local/editor', { data: null });
  expect(response.ok()).toBe(true); return await response.json() as EditorReply;
}
async function command(page: Page, command: EditorCommand): Promise<EditorReply> {
  const { snapshot: state } = await snapshot(page);
  const response = await page.request.post('/local/editor', { data: { operationId: crypto.randomUUID(), revision: state.revision, command } });
  expect(response.ok()).toBe(true); return await response.json() as EditorReply;
}
async function seed(page: Page, documents: unknown[]) {
  await page.goto('/');
  const title = `Folding ${crypto.randomUUID()}`;
  const created = await command(page, { kind: 'page.create', title });
  const parent = created.snapshot.pages.find(value => value.content === title)!.uuid;
  const ids: string[] = [];
  for (const document of documents) {
    const inserted = await command(page, { kind: 'block.insert', parent, content: documentToPlainText(parseRichDocument(document)), document });
    ids.push(inserted.focus!);
  }
  await page.goto(`/pages/${parent}`);
  await expect(page.locator('[data-block]')).toHaveCount(ids.length);
  return ids;
}
const row = (page: Page, uuid: string) => page.locator(`[data-testid="block-row"][data-uuid="${uuid}"]`);
const surface = (page: Page, uuid: string) => page.locator(`[data-block="${uuid}"]`);
const toggle = (page: Page, uuid: string) => row(page, uuid).getByTestId('content-fold-toggle');

test('short, long and multiline own content use distinct indicators without graph writes', async ({ page }) => {
  const [short, long, multi] = await seed(page, [doc(p('Короткая строка')), doc(p('Длинная строка '.repeat(60))), doc(p('Первая строка '.repeat(60)), p('Вторая строка'))]);
  const before = await snapshot(page);
  const emitted: unknown[] = [];
  page.on('request', request => { if (request.url().endsWith('/local/editor') && request.method() === 'POST') { const body: unknown = request.postDataJSON(); if (body && typeof body === 'object' && 'command' in body) emitted.push(body); } });
  await expect(toggle(page, short!)).toHaveCount(0);
  await expect(toggle(page, long!)).toHaveAttribute('data-indicator', 'chevron-up');
  await toggle(page, long!).click();
  await expect(toggle(page, long!)).toHaveAttribute('data-indicator', 'arrow-right');
  await expect(surface(page, long!)).toHaveAttribute('data-content-folded', 'true');
  await toggle(page, multi!).click();
  await expect(toggle(page, multi!)).toHaveAttribute('data-indicator', 'chevron-down');
  await expect(surface(page, multi!)).not.toContainText('Вторая строка');
  await page.screenshot({ path: test.info().outputPath('implemented-three-cases.png'), fullPage: true });
  await toggle(page, multi!).focus(); await page.keyboard.press('Space');
  await expect(surface(page, multi!)).toContainText('Вторая строка');
  await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  expect(await snapshot(page)).toEqual(before);
  expect(emitted).toEqual([]);
});

test('parent own folding retains visible children and their state; existing tree control stays independent', async ({ page }) => {
  const [parent, child, short] = await seed(page, [doc(p('Parent'), p('Parent tail')), doc(p('Child'), p('Child tail')), doc(p('Short parent'))]);
  await command(page, { kind: 'block.move', uuids: [child!], target: parent!, placement: 'inside' });
  await page.reload();
  await toggle(page, child!).click(); await toggle(page, parent!).click();
  await expect(surface(page, child!)).toBeVisible();
  await expect(surface(page, child!)).toHaveAttribute('data-content-folded', 'true');
  const childTop = (await surface(page, child!).boundingBox())!.y;
  const parentBox = (await surface(page, parent!).boundingBox())!;
  expect(childTop).toBeGreaterThanOrEqual(parentBox.y + parentBox.height);
  await row(page, parent!).getByRole('button', { name: 'Свернуть блок', exact: true }).click();
  await expect(surface(page, child!)).toHaveCount(0);
  await row(page, parent!).getByRole('button', { name: 'Развернуть блок', exact: true }).click();
  await expect(surface(page, child!)).toHaveAttribute('data-content-folded', 'true');
  await command(page, { kind: 'block.move', uuids: [child!], target: short!, placement: 'inside' });
  await page.reload(); await expect(toggle(page, short!)).toHaveCount(0);
  await expect(surface(page, child!)).toBeVisible();
});

test('edit override and editor menu preserve full text, caret and DOM identity', async ({ page }) => {
  const [id] = await seed(page, [doc(p('First'), p('Second'))]);
  await toggle(page, id!).click(); await surface(page, id!).click();
  const edit = page.locator('[contenteditable="true"]');
  await expect(edit).toContainText('Second'); await expect(toggle(page, id!)).toHaveCount(0);
  await edit.press('End');
  await edit.evaluate(element => Reflect.set(window, '__foldSurface', element));
  const selection = await edit.evaluate(() => window.getSelection()?.anchorOffset);
  await edit.press('Control+Shift+P');
  const menu = row(page, id!).getByRole('toolbar');
  await expect(menu).toBeVisible();
  const mb = (await menu.boundingBox())!, eb = (await edit.boundingBox())!;
  expect(mb.y + mb.height).toBeLessThanOrEqual(eb.y + 1);
  expect(mb.width).toBeGreaterThan(eb.width - 10);
  await page.screenshot({ path: test.info().outputPath('implemented-editor-menu.png'), fullPage: true });
  await edit.press('Control+Shift+P'); await expect(menu).toHaveCount(0);
  expect(await edit.evaluate(element => Reflect.get(window, '__foldSurface') === element)).toBe(true);
  expect(await edit.evaluate(() => window.getSelection()?.anchorOffset)).toBe(selection);
  await edit.press('Control+Shift+P');
  await page.getByRole('textbox', { name: 'Название страницы', exact: true }).click(); await awaitSaved(page);
  await expect(page.getByRole('toolbar')).toHaveCount(0);
  await expect(surface(page, id!)).toHaveAttribute('data-content-folded', 'true');
});

test('autosave and a rejected save retain the full recoverable editing draft', async ({ page }) => {
  const [id] = await seed(page, [doc(p('First'), p('Second'))]);
  await toggle(page, id!).click(); await surface(page, id!).click();
  const edit = page.locator('[contenteditable="true"]');
  await edit.press('End'); await page.keyboard.type(' saved'); await awaitSaved(page);
  await expect(edit).toContainText('Second'); await expect(toggle(page, id!)).toHaveCount(0);
  await page.route('**/local/editor', async route => {
    const body = route.request().postDataJSON() as { command?: { kind: string } } | null;
    if (body?.command?.kind.startsWith('block.content.')) await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Test save unavailable' }) });
    else await route.continue();
  });
  await page.keyboard.type(' recoverable'); await edit.press('Control+Enter');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(edit).toContainText('recoverable'); await expect(toggle(page, id!)).toHaveCount(0);
  await page.unroute('**/local/editor'); await edit.press('Control+Enter'); await awaitSaved(page);
});

test('session restores own preferences and fullscreen override; old and invalid sessions degrade safely', async ({ page }) => {
  const [id] = await seed(page, [doc(p('First'), p('Second'))]);
  await toggle(page, id!).click(); await page.reload();
  await expect(surface(page, id!)).toHaveAttribute('data-content-folded', 'true');
  await row(page, id!).getByRole('button', { name: 'Развернуть блок на весь экран', exact: true }).click();
  await expect(surface(page, id!)).toContainText('Second'); await expect(toggle(page, id!)).toHaveCount(0);
  await row(page, id!).getByRole('button', { name: 'Выйти из полноэкранного блока', exact: true }).click();
  await expect(surface(page, id!)).toHaveAttribute('data-content-folded', 'true');
  await page.addInitScript(() => { const value = JSON.parse(localStorage.getItem('tessera.session.v1')!); delete value.foldedBlocks; localStorage.setItem('tessera.session.v1', JSON.stringify(value)); });
  await page.reload(); await expect(surface(page, id!)).toContainText('Second');
  await page.addInitScript(() => { const value = JSON.parse(localStorage.getItem('tessera.session.v1')!); value.foldedBlocks = [123]; localStorage.setItem('tessera.session.v1', JSON.stringify(value)); });
  await page.reload(); await expect(surface(page, id!)).toContainText('Second');
});

test('width, font, zoom and indentation remeasure own overflow and wrap unbroken text', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 900 });
  const [id, parent] = await seed(page, [doc(p('https://example.test/' + 'a'.repeat(55))), doc(p('Parent'))]);
  await expect(toggle(page, id!)).toHaveCount(0);
  await page.getByRole('button', { name: 'Показать/скрыть левый сайдбар', exact: true }).click();
  await page.setViewportSize({ width: 400, height: 900 });
  await expect(toggle(page, id!)).toHaveCount(1); await toggle(page, id!).click();
  await expect(toggle(page, id!)).toHaveAttribute('data-indicator', 'arrow-right');
  await page.keyboard.press('Control+=');
  await command(page, { kind: 'block.move', uuids: [id!], target: parent!, placement: 'inside' });
  await page.reload(); await expect(row(page, id!)).toHaveAttribute('data-depth', '1');
  await toggle(page, id!).click();
  expect(await surface(page, id!).evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await row(page, id!).getByRole('button', { name: 'Развернуть блок на весь экран', exact: true }).click();
  const exit = row(page, id!).getByRole('button', { name: 'Выйти из полноэкранного блока', exact: true });
  const exitBox = (await exit.boundingBox())!, fullBox = (await surface(page, id!).boundingBox())!;
  expect(exitBox.x + exitBox.width).toBeLessThanOrEqual(fullBox.x + fullBox.width);
  await exit.click();
  await page.setViewportSize({ width: 1500, height: 900 });
  await expect(toggle(page, id!)).toHaveCount(0);
});

test('marked first row, empty first row, literal markup and internal containers use safe previews', async ({ page }) => {
  const marked = doc({ type: 'paragraph', content: [{ type: 'text', text: '<script>literal</script>', marks: [{ type: 'bold' }, { type: 'italic' }, { type: 'highlight' }, { type: 'foreground', attrs: { color: '#334455' } }, { type: 'fontSize', attrs: { value: 18 } }] }] }, p('Second'));
  const ids = await seed(page, [marked, doc(p(''), p('Later')),
    doc({ type: 'bulletList', content: [{ type: 'listItem', content: [p('Item')] }] }),
    doc({ type: 'image', attrs: { asset: 'asset-uuid' } }),
    doc({ type: 'attachment', attrs: { asset: 'file-uuid', label: 'Документ' } }),
    doc({ type: 'blockquote', content: [p('Quote')] }),
    doc({ type: 'codeBlock', content: [{ type: 'text', text: 'Code' }] }),
    doc({ type: 'table', content: [{ type: 'tableRow', content: [{ type: 'tableCell', content: [p('Cell')] }] }] }),
    doc({ type: 'columns', content: [{ type: 'column', content: [p('Column')] }] }),
    doc({ type: 'details', content: [{ type: 'detailsSummary', content: [{ type: 'text', text: 'Summary' }] }, { type: 'detailsContent', content: [p('Details tail')] }] }),
  ]);
  const [id, empty, list, image] = ids;
  const before = await snapshot(page);
  for (const value of ids) await toggle(page, value!).click();
  await expect(surface(page, id!).locator('strong')).toHaveText('<script>literal</script>');
  await expect(surface(page, id!).locator('em')).toHaveText('<script>literal</script>');
  await expect(surface(page, id!).locator('mark')).toHaveText('<script>literal</script>');
  await expect(surface(page, id!).locator('script')).toHaveCount(0);
  await expect(surface(page, empty!)).not.toContainText('Later');
  await expect(surface(page, list!)).toContainText('Item');
  await expect(surface(page, image!)).not.toBeEmpty();
  for (const [index, label] of [[4, 'Документ'], [5, 'Quote'], [6, 'Code'], [7, 'Cell'], [8, 'Column'], [9, 'Summary']] as const) {
    await expect(surface(page, ids[index]!)).toContainText(label);
    await expect(toggle(page, ids[index]!)).toHaveAttribute('data-indicator', 'chevron-down');
  }
  await expect(surface(page, id!).locator('[style*="font-size"]').first()).toHaveCSS('font-size', '18px');
  await expect(surface(page, id!).locator('[style*="color"]').first()).toHaveCSS('color', 'rgb(51, 68, 85)');
  expect(await snapshot(page)).toEqual(before);
});

test('view shortcut targets one selected block and ignores ambiguous selection and editing', async ({ page }) => {
  const [first, second] = await seed(page, [doc(p('First'), p('Tail')), doc(p('Second'), p('Tail'))]);
  await command(page, { kind: 'block.move', uuids: [second!], target: first!, placement: 'inside' });
  await page.reload();
  await row(page, first!).getByRole('button', { name: 'Выбрать блок', exact: true }).click();
  await page.keyboard.press('Control+Shift+Space');
  await expect(surface(page, first!)).toHaveAttribute('data-content-folded', 'true');
  await row(page, second!).getByRole('button', { name: 'Выбрать блок', exact: true }).click({ modifiers: ['Control'] });
  await page.keyboard.press('Control+Shift+Space');
  await expect(surface(page, second!)).toHaveAttribute('data-content-folded', 'false');
  await surface(page, first!).click(); await page.keyboard.press('Control+Shift+Space');
  await expect(page.locator('[contenteditable="true"]')).toContainText('Tail');
});

test('remote content refreshes preview and unavailable local storage does not block toggling', async ({ page }) => {
  const [id] = await seed(page, [doc(p('Before'), p('Tail'))]);
  await toggle(page, id!).click();
  await command(page, { kind: 'block.content.set', uuid: id!, document: doc(p('Remote first'), p('Remote tail')) });
  await expect(surface(page, id!)).toContainText('Remote first');
  await expect(surface(page, id!)).not.toContainText('Remote tail');
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('quota'); }; });
  await toggle(page, id!).click(); await expect(surface(page, id!)).toContainText('Remote tail');
});

test('folded parent pass ends into a child without hiding descendants or overlapping their rows', async ({ page }) => {
  const [parent, child, grand, other] = await seed(page, [doc(p('Parent first'), p('Parent tail')), doc(p('Child first'), p('Child tail')), doc(p('Grandchild')), doc(p('Other first'), p('Other tail'))]);
  await command(page, { kind: 'block.move', uuids: [child!], target: parent!, placement: 'inside' });
  await command(page, { kind: 'block.move', uuids: [grand!], target: child!, placement: 'inside' });
  await command(page, { kind: 'block.move', uuids: [other!], target: parent!, placement: 'inside' });
  await page.reload(); await toggle(page, child!).click(); await toggle(page, parent!).click();
  await expect(surface(page, other!)).toContainText('Other tail');
  await expect(surface(page, grand!)).toBeVisible();
  const before = await snapshot(page);
  await surface(page, parent!).click(); await page.locator('[contenteditable="true"]').press('Control+Shift+P');
  await surface(page, other!).click();
  await expect(surface(page, parent!)).toHaveAttribute('data-content-folded', 'true');
  await expect(row(page, parent!).getByRole('toolbar')).toHaveCount(0);
  await expect(surface(page, child!)).toHaveAttribute('data-content-folded', 'true');
  await expect(surface(page, grand!)).toBeVisible();
  const boxes = await page.locator('[data-block]').evaluateAll(elements => elements.map(element => { const box = element.getBoundingClientRect(); return { top: box.top, bottom: box.bottom }; }));
  for (let index = 1; index < boxes.length; index++) expect(boxes[index]!.top).toBeGreaterThanOrEqual(boxes[index - 1]!.bottom);
  expect((await snapshot(page)).snapshot.blocks).toEqual(before.snapshot.blocks);
});

test('a rejected pass-end save previews the retained draft and recovery persists it', async ({ page }) => {
  const [id] = await seed(page, [doc(p('First'), p('Second'))]);
  await toggle(page, id!).click(); await surface(page, id!).click();
  await page.locator('[contenteditable="true"]').press('Control+Home'); await page.keyboard.type('Retained ');
  await page.route('**/local/editor', async route => {
    const body = route.request().postDataJSON() as { command?: { kind: string } } | null;
    if (body?.command?.kind.startsWith('block.content.')) await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Rejected pass end' }) });
    else await route.continue();
  });
  await page.getByRole('textbox', { name: 'Название страницы', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(surface(page, id!)).toHaveAttribute('data-content-folded', 'true');
  await expect(surface(page, id!)).toContainText('Retained First');
  expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).not.toContain('Retained');
  await page.unroute('**/local/editor'); await page.getByRole('button', { name: 'Повторить сохранение', exact: true }).click();
  await awaitSaved(page); await expect(page.getByRole('alert')).toHaveCount(0);
  expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('Retained First');
});

test('restored draft opens fully and filters deleted own preferences independently of tree state', async ({ page }) => {
  const [id, parent, child] = await seed(page, [doc(p('First'), p('Second')), doc(p('Tree parent')), doc(p('Tree child'))]);
  await command(page, { kind: 'block.move', uuids: [child!], target: parent!, placement: 'inside' });
  await page.reload(); await row(page, parent!).getByRole('button', { name: 'Свернуть блок', exact: true }).click();
  const document = doc(p('Restored draft'), p('Draft tail'));
  await page.addInitScript(({ uuid, document }) => {
    const value = JSON.parse(localStorage.getItem('tessera.session.v1')!);
    value.foldedBlocks = [uuid, 'deleted-uuid']; value.focus = { uuid, offset: 3 }; value.drafts = [{ uuid, document }];
    localStorage.setItem('tessera.session.v1', JSON.stringify(value));
  }, { uuid: id!, document });
  await page.reload();
  const edit = page.locator('[contenteditable="true"]');
  await expect(edit).toContainText('Draft tail'); await expect(toggle(page, id!)).toHaveCount(0);
  await expect(surface(page, child!)).toHaveCount(0);
  await edit.press('Control+Enter'); await awaitSaved(page);
  await expect(surface(page, id!)).toHaveAttribute('data-content-folded', 'true');
  await expect(surface(page, id!)).toContainText('Restored draft');
  await row(page, parent!).getByRole('button', { name: 'Развернуть блок', exact: true }).click();
  await expect(surface(page, child!)).toBeVisible();
});

test('focused own button takes shortcut priority and retains focus through Enter and Space', async ({ page }) => {
  const [selected, focused] = await seed(page, [doc(p('Selected'), p('Tail')), doc(p('Focused'), p('Tail'))]);
  await row(page, selected!).getByRole('button', { name: 'Выбрать блок', exact: true }).click();
  await toggle(page, focused!).focus(); await page.keyboard.press('Control+Shift+Space');
  await expect(surface(page, focused!)).toHaveAttribute('data-content-folded', 'true');
  await expect(surface(page, selected!)).toHaveAttribute('data-content-folded', 'false');
  await expect(toggle(page, focused!)).toBeFocused();
  await page.keyboard.press('Enter'); await expect(toggle(page, focused!)).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle(page, focused!)).toBeFocused();
  await page.keyboard.press('Space'); await expect(toggle(page, focused!)).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle(page, focused!)).toBeFocused(); await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
});

test('invalid view shortcut targets leave the keyboard event uncancelled and all preferences unchanged', async ({ page }) => {
  const [short, first, second] = await seed(page, [doc(p('Short')), doc(p('First'), p('Tail')), doc(p('Second'), p('Tail'))]);
  const key = () => page.evaluate(() => {
    const event = new KeyboardEvent('keydown', { code: 'Space', key: ' ', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(event); return event.defaultPrevented;
  });
  await row(page, short!).getByRole('button', { name: 'Выбрать блок', exact: true }).click(); expect(await key()).toBe(false);
  await row(page, first!).getByRole('button', { name: 'Выбрать блок', exact: true }).click();
  await row(page, second!).getByRole('button', { name: 'Выбрать блок', exact: true }).click({ modifiers: ['Control'] }); expect(await key()).toBe(false);
  await surface(page, first!).click(); expect(await key()).toBe(false);
  await expect(toggle(page, second!)).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('textbox', { name: 'Название страницы', exact: true }).click();
  await expect(surface(page, first!)).toHaveAttribute('data-content-folded', 'false');
});

test('font width changes remeasure the same row and preserve preference without a button feedback loop', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 900 });
  const [id] = await seed(page, [doc(p('m'.repeat(24)))]);
  const before = await snapshot(page); await expect(toggle(page, id!)).toHaveCount(0);
  const font = await page.addStyleTag({ content: '.rich-block{font-size:100px!important;font-family:monospace!important}' });
  await expect(toggle(page, id!)).toHaveCount(1); await toggle(page, id!).click();
  await expect(toggle(page, id!)).toHaveAttribute('data-indicator', 'arrow-right');
  await font.evaluate(element => element.parentNode?.removeChild(element)); await expect(toggle(page, id!)).toHaveCount(0);
  await page.getByRole('button', { name: 'Показать/скрыть левый сайдбар', exact: true }).click();
  await expect(toggle(page, id!)).toHaveCount(0);
  await page.addStyleTag({ content: '.rich-block{font-size:100px!important;font-family:monospace!important}' });
  await expect(toggle(page, id!)).toHaveAttribute('data-indicator', 'arrow-right');
  expect(await snapshot(page)).toEqual(before);
});

test('empty opaque content stays identifiable and folding preserves opaque payloads byte for byte', async ({ page }) => {
  const [empty, list] = await seed(page, [doc({ type: 'futureContainer', content: [], attrs: { sentinel: 'preserved' } }), doc({ type: 'bulletList', content: [{ type: 'listItem', content: [p('Item')] }] })]);
  const before = await snapshot(page);
  await toggle(page, empty!).click(); await expect(surface(page, empty!)).toContainText('Содержимое');
  await toggle(page, list!).click(); await toggle(page, list!).click();
  await surface(page, list!).click(); await page.getByRole('textbox', { name: 'Название страницы', exact: true }).click(); await awaitSaved(page);
  expect(await snapshot(page)).toEqual(before);
  await surface(page, list!).click(); await page.locator('[contenteditable="true"]').press('Control+Enter'); await awaitSaved(page);
  expect(await snapshot(page)).toEqual(before);
  await surface(page, list!).click(); const editor = page.locator('[contenteditable="true"]');
  await editor.press('Control+Home'); await editor.pressSequentially('Edited '); await editor.press('Control+Enter'); await awaitSaved(page);
  expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === list)!.content).toContain('Edited Item');
  expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === empty)!.document).toEqual(before.snapshot.blocks.find(block => block.uuid === empty)!.document);
  await page.reload(); await expect(surface(page, empty!)).toContainText('Содержимое');
});

test('supported marked text and hard breaks survive edit exit, compact viewing and full recovery', async ({ page }) => {
  const [id] = await seed(page, [doc({ type: 'paragraph', content: [
    { type: 'text', text: '<script>literal</script>', },
    { type: 'hardBreak' }, { type: 'text', text: 'Second' }, { type: 'hardBreak' }, { type: 'text', text: 'Third' },
  ] })]);
  await surface(page, id!).click();
  const editor = page.locator('[contenteditable="true"]');
  await editor.press('Control+Home');
  // Apply supported text marks to text only; hardBreak nodes have no marks in the canonical schema.
  for (let index = 0; index < '<script>literal</script>'.length; index++) await editor.press('Shift+ArrowRight');
  await editor.press('Control+b'); await editor.press('Control+i');
  await editor.press('Control+Enter'); await awaitSaved(page);
  const before = await snapshot(page);
  await expect(surface(page, id!).locator('em strong').first()).toHaveText('<script>literal</script>');
  expect(await surface(page, id!).locator('strong').first().evaluate(element => Number(getComputedStyle(element).fontWeight))).toBeGreaterThanOrEqual(600);
  await expect(surface(page, id!).locator('br')).toHaveCount(2);
  await toggle(page, id!).click(); await expect(surface(page, id!).locator('em strong').first()).toHaveText('<script>literal</script>');
  await expect(surface(page, id!)).not.toContainText('Second'); await expect(surface(page, id!).locator('script')).toHaveCount(0);
  await toggle(page, id!).click(); await expect(surface(page, id!)).toContainText('Third');
  expect((await snapshot(page)).snapshot.blocks).toEqual(before.snapshot.blocks);
});

test('a delayed rejected ending cannot overwrite a newer draft in the same block', async ({ page }) => {
  const [id] = await seed(page, [doc(p('First'), p('Second'))]);
  let release = () => {};
  const delayed = new Promise<void>(resolve => { release = resolve; });
  let calls = 0;
  await page.route('**/local/editor', async route => {
    const body = route.request().postDataJSON() as { command?: { kind: string } } | null;
    if (body?.command?.kind.startsWith('block.content.')) {
      calls += 1; if (calls === 1) await delayed;
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Delayed rejection' }) });
    } else await route.continue();
  });
  try {
    await toggle(page, id!).click(); await surface(page, id!).click();
    await page.locator('[contenteditable="true"]').press('Control+Home'); await page.keyboard.type('Older ');
    await page.getByRole('textbox', { name: 'Название страницы', exact: true }).click();
    await expect.poll(() => calls).toBe(1);
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => localStorage.getItem('tessera.session.v1'))).toContain('Older First');
    await surface(page, id!).click(); const edit = page.locator('[contenteditable="true"]');
    await edit.press('Control+Home'); await page.keyboard.type('Newer ');
    release(); await expect(page.getByRole('alert')).toBeVisible();
    await expect(edit).toContainText('Newer First');
    await page.getByRole('textbox', { name: 'Название страницы', exact: true }).click();
    await expect(surface(page, id!)).toContainText('Newer First');
    await expect(surface(page, id!)).not.toContainText('Older First');
    await page.unroute('**/local/editor'); await page.getByRole('button', { name: 'Повторить сохранение', exact: true }).click();
    await awaitSaved(page); await expect(page.getByRole('alert')).toHaveCount(0);
    expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('Newer First');
  } finally { release(); }
});

test('pass mutation capture preserves native input, clipboard, history, list keymaps and toolbar changes', async ({ page }) => {
  const [id, list] = await seed(page, [doc(p('Original')), doc({ type: 'bulletList', content: [{ type: 'listItem', content: [p('One')] }, { type: 'listItem', content: [p('Two')] }] })]);
  await surface(page, id!).click(); let editor = page.locator('[contenteditable="true"]');
  await editor.press('Control+Home'); await page.keyboard.insertText('Native ');
  await editor.press('Control+Enter'); await awaitSaved(page);
  expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('Native Original');
  await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  await editor.press('Control+Home');
  await editor.evaluate(element => {
    const clipboard = new DataTransfer(); clipboard.setData('text/plain', 'Pasted ');
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: clipboard, bubbles: true, cancelable: true }));
  });
  await editor.press('Control+Enter'); await awaitSaved(page);
  expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('Pasted Native Original');
  await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  await editor.press('Control+Home'); await editor.pressSequentially('Undo ');
  await editor.press('Control+z'); await expect(editor).not.toContainText('Undo');
  await editor.press('Control+y'); await expect(editor).toContainText('Undo');
  await editor.press('Control+Enter'); await awaitSaved(page);
  await surface(page, list!).click(); editor = page.locator('[contenteditable="true"]');
  await editor.locator('li').nth(1).click(); await editor.press('Tab');
  await expect(editor.locator('li li')).toHaveCount(1);
  await editor.press('Control+Enter'); await awaitSaved(page);
  const stored = (await snapshot(page)).snapshot.blocks.find(block => block.uuid === list)!.document;
  expect(JSON.stringify(stored)).toContain('Two');
  await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  await editor.press('Control+Home'); for (let index = 0; index < 4; index++) await editor.press('Shift+ArrowRight');
  await editor.press('Control+Shift+P'); await row(page, id!).getByRole('button', { name: 'Жирный', exact: true }).click();
  await editor.press('Control+Enter'); await awaitSaved(page);
  await expect(surface(page, id!).locator('strong')).toHaveText('Undo');
  await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  await editor.press('Control+Home'); for (let index = 0; index < 4; index++) await editor.press('Shift+ArrowRight');
  await editor.evaluate(element => element.dispatchEvent(new ClipboardEvent('cut', { clipboardData: new DataTransfer(), bubbles: true, cancelable: true })));
  await expect(editor).not.toContainText('Undo'); await editor.press('Control+Enter'); await awaitSaved(page);
  expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).not.toContain('Undo');
  await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  await editor.evaluate(element => {
    const box = element.getBoundingClientRect(); const transfer = new DataTransfer(); transfer.setData('text/plain', 'Dropped ');
    element.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, clientX: box.left + 8, clientY: box.top + 8, bubbles: true, cancelable: true }));
  });
  await expect(editor).toContainText('Dropped'); await editor.press('Control+Enter'); await awaitSaved(page);
  expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('Dropped');
  await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  await editor.press('Control+Home'); await editor.evaluate(element => element.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })));
  await page.keyboard.insertText('漢字');
  await editor.evaluate(element => element.dispatchEvent(new CompositionEvent('compositionend', { data: '漢字', bubbles: true })));
  await editor.press('Control+Enter'); await awaitSaved(page);
  expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('漢字');
  const [untouched] = await seed(page, [doc({ type: 'bulletList', content: [{ type: 'listItem', content: [p('Untouched')] }] })]);
  const before = await snapshot(page); await surface(page, untouched!).click(); editor = page.locator('[contenteditable="true"]');
  await editor.press('Control+Home'); await editor.press('ArrowRight'); await editor.press('Control+Shift+P');
  await row(page, untouched!).getByRole('button', { name: 'Развернуть блок на весь экран', exact: true }).click();
  await row(page, untouched!).getByRole('toolbar').getByRole('button', { name: 'Свернуть блок', exact: true }).click();
  await editor.press('Control+Shift+P'); await editor.press('Control+Enter'); await awaitSaved(page);
  expect(await snapshot(page)).toEqual(before);
});

test('untouched empty confirmation removes a leaf and retains a parent with children', async ({ page }) => {
  const [leaf, parent, child] = await seed(page, [doc(p('')), doc(p('')), doc(p('Child'), p('Child tail'))]);
  await command(page, { kind: 'block.move', uuids: [child!], target: parent!, placement: 'inside' });
  await page.reload();
  await toggle(page, child!).click();
  const before = await snapshot(page);
  await surface(page, leaf!).click();
  await page.locator('[contenteditable="true"]').press('Control+Enter');
  await expect(surface(page, leaf!)).toHaveCount(0);
  await awaitSaved(page);
  const afterLeaf = await snapshot(page);
  expect(afterLeaf.snapshot.blocks.some(block => block.uuid === leaf)).toBe(false);
  expect(afterLeaf.snapshot.blocks.find(block => block.uuid === child)).toEqual(before.snapshot.blocks.find(block => block.uuid === child));
  await surface(page, parent!).click();
  await page.locator('[contenteditable="true"]').press('Control+Enter');
  await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  await awaitSaved(page);
  const afterParent = await snapshot(page);
  expect(afterParent.snapshot.blocks.find(block => block.uuid === parent)).toEqual(afterLeaf.snapshot.blocks.find(block => block.uuid === parent));
  expect(afterParent.snapshot.blocks.find(block => block.uuid === child)).toEqual(afterLeaf.snapshot.blocks.find(block => block.uuid === child));
  await expect(surface(page, child!)).toBeVisible();
  await expect(surface(page, child!)).toHaveAttribute('data-content-folded', 'true');
});


test('spaces and tabs retain actual first-row width and compact whitespace', async ({ page }) => {
  const texts = ['A' + ' '.repeat(300) + 'B', 'A' + '\t'.repeat(80) + 'B'];
  const ids = await seed(page, texts.map(text => doc(p(text))));
  const before = await snapshot(page);
  for (const [index, id] of ids.entries()) {
    await expect(toggle(page, id)).toHaveAttribute('data-indicator', 'chevron-up');
    await toggle(page, id).click();
    await expect(toggle(page, id)).toHaveAttribute('data-indicator', 'arrow-right');
    expect(await surface(page, id).textContent()).toBe(texts[index]);
    const positions = await surface(page, id).evaluate(element => {
      const paragraph = element.querySelector('p')!;
      const node = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT).nextNode()!;
      const first = document.createRange(); first.setStart(node, 0); first.setEnd(node, 1);
      const last = document.createRange(); last.setStart(node, node.textContent!.length - 1); last.setEnd(node, node.textContent!.length);
      return { first: first.getBoundingClientRect().y, last: last.getBoundingClientRect().y,
        lastX: last.getBoundingClientRect().x, right: element.getBoundingClientRect().right };
    });
    expect(Math.abs(positions.first - positions.last)).toBeLessThan(1);
    expect(positions.lastX).toBeGreaterThan(positions.right);
    await toggle(page, id).click();
    await expect(surface(page, id)).toHaveAttribute('data-content-folded', 'false');
  }
  expect(await snapshot(page)).toEqual(before);
});


test('multiline inline attachment and opaque labels fold to one logical row without changing payloads', async ({ page }) => {
  const ids = await seed(page, [doc({ type: 'paragraph', content: [
    { type: 'text', text: 'Before ' }, { type: 'attachment', attrs: { asset: 'asset', label: 'First\nSecond' } }, { type: 'text', text: 'After' },
  ] }), doc({ type: 'paragraph', content: [
    { type: 'text', text: 'Before ' }, { type: 'futureInline', content: [{ type: 'text', text: 'First\nSecond' }] }, { type: 'text', text: 'After' },
  ] })]);
  const before = await snapshot(page);
  for (const id of ids) {
    await toggle(page, id).click();
    await expect(toggle(page, id)).toHaveAttribute('data-indicator', 'chevron-down');
    expect(await surface(page, id).textContent()).toBe('Before First');
    const heights = await surface(page, id).evaluate(element => ({
      height: element.getBoundingClientRect().height, line: parseFloat(getComputedStyle(element).lineHeight),
    }));
    expect(heights.height).toBeLessThan(heights.line * 2);
    await toggle(page, id).click(); await expect(surface(page, id)).toContainText('Second');
  }
  expect(await snapshot(page)).toEqual(before);
});

test('untouched folded confirmation reveals the delivered foreign document without replacing the open editor', async ({ page }) => {
  const [id, signal] = await seed(page, [doc(p('Before'), p('Second')), doc(p('signal'))]);
  await toggle(page, id!).click();
  await surface(page, id!).click();
  const editor = page.locator(`[data-block="${id}"][aria-label="Rich текст блока"]`);
  await expect(editor).toBeVisible();
  await editor.press('End');
  const caret = await editor.evaluate(element => {
    element.setAttribute('data-foreign-folded-probe', '1');
    const selection = document.getSelection();
    return { text: selection?.anchorNode?.textContent, offset: selection?.anchorOffset };
  });
  const latest = doc(p('Foreign first'), p('Foreign second'));
  await command(page, { kind: 'block.content.set', uuid: id!, document: latest });
  await command(page, { kind: 'block.content.set', uuid: signal!, document: doc(p('DELIVERED')) });
  await expect(surface(page, signal!)).toContainText('DELIVERED', { timeout: 15000 });
  await expect(editor).toHaveAttribute('data-foreign-folded-probe', '1');
  await expect(editor).toContainText('Before');
  expect(await editor.evaluate(() => {
    const selection = document.getSelection();
    return { text: selection?.anchorNode?.textContent, offset: selection?.anchorOffset };
  })).toEqual(caret);
  await editor.press('Control+Enter');
  await expect(surface(page, id!)).toHaveAttribute('aria-label', 'Текст блока');
  await expect(surface(page, id!)).toHaveAttribute('data-content-folded', 'true');
  await expect(surface(page, id!)).toContainText('Foreign first');
  expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)?.document).toEqual(latest);
});
