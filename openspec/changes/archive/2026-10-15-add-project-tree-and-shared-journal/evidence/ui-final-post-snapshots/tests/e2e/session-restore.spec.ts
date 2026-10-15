import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { editorReplySchema } from '@tessera-ts/domain';
import { awaitSaved } from '../support/save-state.js';

// Red baseline for add-autosave-session-restore-zoom, design D3 (tasks 1.4).
//
// Pinned contract: the renderer persists
//   localStorage['tessera.session.v1'] =
//     {version:1, pageId, collapsed:[], selected:[], maxBlock, scrollY, focus:{uuid,offset}|null,
//      drafts:[{uuid,document}]}
// debounced (~300 ms) and synchronously on pagehide, and restores it against the live graph on
// load — drafts re-entering the editing pipeline and committing themselves.
//
// Today nothing writes that key at all: apps/web/src/main.tsx persists only the collapsed set
// under the legacy 'tessera.collapsed' key, and page/selection/focus/maxBlock/scroll are plain
// React state. Every red below therefore fails on "the session payload never appears", never on
// a control that does not exist — each test first produces the state through the shipped surface
// and asserts it is visibly there before reloading. Production arrives in tasks 2.3.

const SESSION_KEY = 'tessera.session.v1';
const PENDING = 'Сохранение…';

type SessionV1 = {
  readonly version: unknown;
  readonly pageId: unknown;
  readonly collapsed: unknown;
  readonly selected: unknown;
  readonly maxBlock: unknown;
  readonly scrollY: unknown;
  readonly focus: unknown;
  readonly drafts: unknown;
};

const readSessionRaw = async (page: Page) => page.evaluate((key: string) => localStorage.getItem(key), SESSION_KEY);

async function readSession(page: Page): Promise<SessionV1 | undefined> {
  const raw = await readSessionRaw(page);
  // A corrupt payload is itself a contract violation, so letting JSON.parse throw is the honest
  // failure mode here rather than swallowing it.
  return raw === null ? undefined : (JSON.parse(raw) as SessionV1);
}

function idList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
}
function focusUuid(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const uuid = (value as { uuid?: unknown }).uuid;
  return typeof uuid === 'string' ? uuid : undefined;
}
function scrollValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}
function draftCount(value: unknown): number {
  return Array.isArray(value) ? value.length : 0;
}

const snapshot = async (page: Page) =>
  editorReplySchema.parse(
    await page.evaluate(async () =>
      (await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'null' })).json()),
  ).snapshot;

const blockSurface = (page: Page, index = 0) => page.getByRole('textbox', { name: 'Текст блока' }).nth(index);
const blockRowByText = (page: Page, text: string) =>
  page.getByRole('textbox', { name: 'Текст блока' }).filter({ hasText: text });
const activeEditor = (page: Page) => page.getByRole('textbox', { name: 'Rich текст блока' });
const saveStatus = (page: Page) => page.getByRole('status');
const pageTitle = (page: Page) => page.getByRole('textbox', { name: 'Название страницы', exact: true });
const dayHeading = (page: Page) => page.locator('[data-journal-date]');

async function openPage(page: Page, title: string) {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
}

async function activate(page: Page, index = 0) {
  await blockSurface(page, index).click();
  const editor = activeEditor(page);
  await expect(editor).toHaveCount(1);
  await expect(editor).toBeFocused();
  return editor;
}

async function commit(page: Page, editor: ReturnType<typeof activeEditor>) {
  await editor.press('Control+Enter');
  await expect(activeEditor(page)).toHaveCount(0);
  await awaitSaved(page);
}

/** uuid of the block with the given committed content on page `title`. */
async function blockUuid(page: Page, title: string, content: string) {
  const snap = await snapshot(page);
  const pageUuid = snap.pages.find((entry) => entry.content === title)?.uuid ?? '';
  const found = snap.blocks.find((block) => block.page === pageUuid && block.content === content);
  if (!found) throw new Error(`block "${content}" not found in snapshot`);
  return { pageUuid, blockUuid: found.uuid };
}

test('session: selection and expanded block survive reload', async ({ page }) => {
  test.setTimeout(180_000);
  const title = `SessionView ${Date.now()}`;
  await openPage(page, title);

  const first = await activate(page);
  await first.pressSequentially('First alpha');
  await commit(page, first);

  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const secondEditor = activeEditor(page);
  await expect(secondEditor).toBeFocused();
  await secondEditor.pressSequentially('Second beta');
  await commit(page, secondEditor);

  const { pageUuid, blockUuid: second } = await blockUuid(page, title, 'Second beta');

  // Produce the view state through the real controls first: bullet click selects, clicking the
  // read-only surface activates/focuses, ⛶ sets maxBlock ("expanded").
  await page.getByRole('button', { name: 'Выбрать блок' }).nth(1).click();
  await expect(page.getByText('Выбрано: 1')).toBeVisible();
  await blockSurface(page, 1).click();
  await expect(activeEditor(page)).toHaveCount(1);
  // Scoped to the mounted editor's own toolbar: every *other* read-only row carries an equally
  // named ⛶ control, so a role query here would be a strict-mode violation, not a product defect.
  // add-editor-menu: панель форматирования теперь скрыта по умолчанию — раскрываем её шорткатом.
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-block-wrap .rich-toolbar')).toHaveCount(1);
  await page.locator('.rich-block-wrap .rich-toolbar button[aria-label="Развернуть блок на весь экран"]').click();
  await expect(page.locator('.block-row.max')).toBeAttached();

  // The write must have happened without any navigation (debounced persistence). The store is
  // rewritten by the pinned ~300 ms debounce, so "the key exists" can still observe an older
  // snapshot — measured at the routing integration: pageId+selection landed together ~500 ms after
  // the control. The wait is therefore expressed as the very values asserted below; the expectations
  // themselves are unchanged.
  await expect
    .poll(
      async () => {
        const value = await readSession(page);
        return value?.version === 1 && value.pageId === pageUuid
          && idList(value.selected).includes(second) && value.maxBlock === second;
      },
      { timeout: 5_000, message: `${SESSION_KEY} must hold the debounced view state without navigation` },
    )
    .toBe(true);
  const stored = await readSession(page);
  expect(stored?.version, 'session payload is versioned').toBe(1);
  expect(stored?.pageId, 'the open page is remembered').toBe(pageUuid);
  expect(idList(stored?.selected), 'the selected block is remembered').toContain(second);
  expect(stored?.maxBlock, 'the expanded block is remembered').toBe(second);

  await page.reload();

  // Still the same page, both rows rendered, and the persisted selection still names the very
  // same block uuid (restored against the live graph, not replayed as a write).
  await expect(pageTitle(page)).toHaveValue(title);
  await expect(blockSurface(page, 0)).toContainText('First alpha');
  await expect(blockSurface(page, 1)).toContainText('Second beta');
  const restored = await readSession(page);
  expect(idList(restored?.selected), 'selection survives the reload').toContain(second);
  expect(restored?.maxBlock, 'the expanded block survives the reload').toBe(second);
});

test('session: uncommitted draft returns after reload and commits itself', async ({ page }) => {
  test.setTimeout(180_000);
  const marker = `Draft ${Date.now()}`;
  const title = `SessionDraft ${Date.now()}`;
  await openPage(page, title);
  const editor = await activate(page);
  await editor.pressSequentially(marker);
  // No Ctrl+Enter anywhere below. The draft exists only in the renderer's `pending` map today.
  await expect(activeEditor(page)).toContainText(marker);
  await expect(saveStatus(page)).toHaveText(PENDING);

  await expect.poll(() => readSessionRaw(page), { timeout: 8_000, message: 'the draft must reach the session store' })
    .toContain(marker);
  const stored = await readSession(page);
  expect(draftCount(stored?.drafts), 'the pending document is stored as a draft').toBeGreaterThanOrEqual(1);

  await page.reload();

  // Restore puts the draft back into the editing pipeline and D1 commits it without any click.
  await expect(blockSurface(page)).toContainText(marker, { timeout: 15_000 });
  await awaitSaved(page, { timeout: 15_000 });
  const { pageUuid } = await blockUuid(page, title, marker);
  expect(pageUuid).not.toBe('');
});

test('session: long list restores scroll position', async ({ page }) => {
  test.setTimeout(180_000);
  const rows = 30;
  await openPage(page, `SessionScroll ${Date.now()}`);
  for (let row = 1; row <= rows; row++) {
    await page.getByRole('button', { name: 'Добавить блок' }).click();
    const editor = activeEditor(page);
    await expect(editor).toBeFocused();
    await editor.pressSequentially(`Row ${row}`);
    await editor.press('Control+Enter');
    await expect(activeEditor(page)).toHaveCount(0);
  }
  await awaitSaved(page);

  const lastRow = blockRowByText(page, `Row ${rows}`);
  await expect(lastRow).toHaveCount(1);
  await lastRow.click(); // activation scrolls the tail of the list into view
  await expect(activeEditor(page)).toHaveCount(1);
  await awaitSaved(page);
  // add-app-shell-nav-bar D1: the shell locks itself to the viewport and the MAIN pane owns scrolling,
  // so the offset this scenario measures and the session stores is the pane's, not the window's.
  const scrolled = await page.evaluate(() => document.querySelector('main')?.scrollTop ?? -1);
  expect(scrolled, 'precondition: the list really overflows the viewport and is scrolled down').toBeGreaterThan(0);

  // The session key already exists from page creation. Await this debounced scroll value,
  // as the selection scenario above does, rather than accepting an earlier stored snapshot.
  await expect.poll(async () => scrollValue((await readSession(page))?.scrollY),
    { timeout: 5_000, message: `${SESSION_KEY} must hold the debounced scroll position` }).toBeGreaterThan(0);
  const stored = await readSession(page);
  expect(scrollValue(stored?.scrollY), 'the scroll offset is part of the session payload').toBeGreaterThan(0);

  await page.reload();

  // After restore the tail row must be visible again without the user scrolling anywhere.
  const restored = blockRowByText(page, `Row ${rows}`);
  await expect(restored).toBeVisible();
  const height = page.viewportSize()?.height ?? 720;
  const box = await restored.boundingBox();
  expect(box, 'the restored row is laid out').not.toBeNull();
  expect(box !== null && box.y >= -4 && box.y <= height - 8, 'the stored scroll offset is re-applied').toBe(true);
});

// add-active-day-marking-and-empty-cleanup (tasks 1.6): filterSession must degrade a stored session
// against the live graph after an empty journal day has been removed on leave. Red today for the same
// reason as every other removal pin in this change — `page.delete` does not exist yet, so the day (and
// its draft) stays alive and nothing has to be filtered; the reload leg is a guard for D3.

const graphSnapshot = async (request: APIRequestContext) =>
  editorReplySchema.parse(
    await (await request.post('/local/editor', { headers: { 'Content-Type': 'application/json' }, data: 'null' })).json(),
  ).snapshot;

async function graphCommand(request: APIRequestContext, command: Record<string, unknown>): Promise<void> {
  const current = await graphSnapshot(request);
  const reply = await request.post('/local/editor', {
    headers: { 'Content-Type': 'application/json' },
    data: JSON.stringify({ operationId: randomUUID(), revision: current.revision, command }),
  });
  if (!reply.ok()) throw new Error(`${String(command.kind)} отклонена: ${await reply.text()}`);
  editorReplySchema.parse(await reply.json());
}

test('session: a removed empty journal day is not restored on reload', async ({ page, request }) => {
  test.setTimeout(180_000);
  const iso = '2032-05-08';
  await graphCommand(request, { kind: 'journal.open', date: iso });
  let snap = await graphSnapshot(request);
  const day = snap.pages.find((entry) => entry.journalDate === iso);
  expect(day, 'journal.open создал день').toBeTruthy();
  const leftovers = snap.blocks.filter((block) => block.page === day!.uuid).map((block) => block.uuid);
  if (leftovers.length > 0) await graphCommand(request, { kind: 'block.delete', uuids: leftovers });

  await page.goto(`/journal/${iso}`);
  await expect(dayHeading(page)).toHaveAttribute('data-journal-date', iso);
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const editor = activeEditor(page);
  await expect(editor).toBeFocused();
  await editor.pressSequentially('Временная строка дня');
  await editor.press('Control+A');
  await editor.press('Backspace');
  await expect(editor).toHaveText('');

  await expect.poll(() => readSessionRaw(page), { timeout: 8_000, message: 'черновик и страница должны попасть в сессию' })
    .toContain(day!.uuid);
  const stored = await readSession(page);
  expect(stored?.pageId, 'уход ещё не выполнен — открыт именно день').toBe(day!.uuid);
  const leaf = (await graphSnapshot(request)).blocks.find((block) => block.page === day!.uuid)!.uuid;

  // Уход со страницы: любая другая живая страница по ссылке навигатора — то есть тем же маршрутным
  // переходом внутри приложения (add-journal-and-pages-navigation), которым пользуется сам рендерер,
  // а не перезагрузкой документа: очистка пустого дня привязана к уходу, а не к загрузке.
  const other = (await graphSnapshot(request)).pages.find((entry) => entry.journalDate === undefined);
  expect(other, 'в графе есть обычная страница').toBeTruthy();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.locator(`nav[aria-label="Страницы"] a[href="/pages/${other!.uuid}"]`).click();
  await expect(page).toHaveURL(new RegExp(`/pages/${other!.uuid}$`));
  await expect(dayHeading(page)).toHaveCount(0);
  await expect.poll(async () => (await graphSnapshot(request)).pages.find((entry) => entry.journalDate === iso), {
    message: 'пустой день удаляется при уходе, иначе filterSession нечего отфильтровать',
  }).toBeUndefined();

  await page.reload();
  // D3 writes the degraded payload only after the store has been compared with the live graph, and
  // localStorage still carries the pre-reload snapshot until then — so the pin waits for the rewrite
  // instead of reading whatever happens to be stored at mount time.
  await expect.poll(async () => (await readSession(page))?.pageId, { timeout: 8_000, message: 'несуществующая страница не восстанавливается' })
    .not.toBe(day!.uuid);
  await expect.poll(() => readSessionRaw(page) ?? '', { timeout: 8_000, message: 'удалённый блок не остаётся в сессии' })
    .not.toContain(leaf);
  await expect(page.getByRole('alert')).toHaveCount(0);
});
