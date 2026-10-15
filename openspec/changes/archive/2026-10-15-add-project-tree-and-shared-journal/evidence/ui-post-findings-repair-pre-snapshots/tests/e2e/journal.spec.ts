import { expect, test } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

// Red baseline for add-active-day-marking-and-empty-cleanup (tasks 1.6).
//
// Pinned contract: (a) the calendar cell of the OPEN journal day carries the active-day mark and
// an accessible current-date marker (`is-active` + `aria-current="date"`), the real calendar day
// keeps its own `is-today` sign, marking/month following issue no graph transaction; (b) ending an
// editing pass over a block that holds no characters removes that leaf block through one semantic
// command; (c) leaving a journal day whose last block was just removed deletes the empty day, and
// reopening that date yields a fresh live canonical page. Before production the commands do not
// exist, the renderer never sends them and the empty day survives, so every red below fails on the
// product behaviour, never on a missing control.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const errors: string[] = [];
    Object.defineProperty(window, '__tesseraTestErrors', { value: errors });
    window.addEventListener('error', event => errors.push(event.message));
  });
});
test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => Reflect.get(window, '__tesseraTestErrors'))).toEqual([]);
});

const readSnapshot = async (request: APIRequestContext) => (await request.post('/local/editor', { data: 'null', headers: { 'Content-Type': 'application/json' } })).json();
const sendCommand = async (request: APIRequestContext, revision: number, command: unknown) =>
  request.post('/local/editor', { data: JSON.stringify({ operationId: crypto.randomUUID(), revision, command }), headers: { 'Content-Type': 'application/json' } });

// Red baseline for add-journal-date-display-format (tasks 1.4). Pinned contract: a journal day page
// renders a READ-ONLY title element carrying `data-journal-date` whose visible text is the stored
// canonical ISO date re-styled by the display setting (default ISO); the editable page-title textbox
// never appears for day pages. The journal panel exposes a `Формат дат журнала` select whose options
// are exactly the closed preset registry, values equal the preset keys; changing it restyles instantly,
// persists across reload and MUST NOT create a graph transaction (snapshot revision unchanged).
// Rename of a day page over POST /local/editor answers 400 with an explanation and leaves the graph
// untouched. The editor E2E graph is shared by all tests in this file and journal days are canonical,
// so nothing here assumes an empty graph.

const dayTitle = (page: import('@playwright/test').Page) => page.locator('[data-journal-date]');
const titleBox = (page: import('@playwright/test').Page) => page.getByRole('textbox', { name: 'Название страницы', exact: true });

const todayIso = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
const openToday = async (page: import('@playwright/test').Page) => {
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
  await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
  // The shared E2E graph may restore an arbitrary day page first — wait for THIS day to land.
  await expect.poll(() => dayTitle(page).getAttribute('data-journal-date'), { timeout: 10_000 }).toBe(todayIso);
};

const isoToDayMonthYear = (iso: string): string => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

test('journal Today opens a read-only canonical day that stays editable below the title', async ({ page }) => {
  await page.goto('/');
  await openToday(page);
  await expect(dayTitle(page)).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
  await expect(titleBox(page)).toHaveCount(0);
  const iso = await dayTitle(page).getAttribute('data-journal-date');
  expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  const blocks = page.locator('[data-block]');
  const before = await blocks.count();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await expect(blocks).toHaveCount(before + 1);
  await blocks.last().click();
  await blocks.last().pressSequentially('Запись в дневнике');
  await blocks.last().press('Control+Enter');
  await awaitSaved(page);
  await page.reload();
  await expect(blocks.last()).toContainText('Запись в дневнике');
  await expect(dayTitle(page)).toHaveText(iso!);
  await expect(titleBox(page)).toHaveCount(0);
});

test('opening the calendar day twice is idempotent and does not duplicate the page', async ({ page }) => {
  await page.goto('/');
  await openToday(page);
  await expect(dayTitle(page)).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
  const iso = await dayTitle(page).getAttribute('data-journal-date');
  const blocks = page.locator('[data-block]');
  const before = await blocks.count();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await expect(blocks).toHaveCount(before + 1);
  await blocks.last().click();
  await blocks.last().pressSequentially('Одна запись');
  await blocks.last().press('Control+Enter');
  await awaitSaved(page);
  // Click the same journal day in the calendar again.
  await page.locator('.cal-day.is-today').first().click();
  await expect(dayTitle(page)).toHaveText(iso!);
  const snapshot = await readSnapshot(page.request);
  expect(snapshot.snapshot.pages.filter((p: { content: string }) => p.content === iso)).toHaveLength(1);
  await expect(blocks).toHaveCount(before + 1);
  await expect(blocks.last()).toContainText('Одна запись');
});

test('the display format is chosen in Settings, restyles the day, persists and never touches the graph', async ({ page }) => {
  await page.goto('/');
  await openToday(page);
  await expect(dayTitle(page)).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
  const iso = await dayTitle(page).getAttribute('data-journal-date');
  const revisionBefore = (await readSnapshot(page.request)).snapshot.revision as number;

  // add-sidebar-resize S14: the select left the sidebar — it lives on the settings screen now.
  await page.getByRole('button', { name: 'Ещё' }).click();
  await page.getByRole('menuitem', { name: 'Настройки' }).click();
  await expect(page).toHaveURL(/\/settings$/);

  const format = page.getByLabel('Формат дат журнала');
  await expect(format).toBeVisible();
  await format.selectOption('DD.MM.YYYY');

  await page.goBack();
  await expect(dayTitle(page)).toHaveText(isoToDayMonthYear(iso!));
  const after = await readSnapshot(page.request);
  expect(after.snapshot.revision).toBe(revisionBefore);
  // The stored page title stays canonical ISO while presentation changed.
  expect(after.snapshot.pages.filter((p: { content: string }) => p.content === iso)).toHaveLength(1);

  await page.reload();
  await expect(dayTitle(page)).toHaveText(isoToDayMonthYear(iso!));

  await page.getByRole('button', { name: 'Ещё' }).click();
  await page.getByRole('menuitem', { name: 'Настройки' }).click();
  await expect(format).toHaveValue('DD.MM.YYYY');
  const reloaded = await readSnapshot(page.request);
  expect(reloaded.snapshot.revision).toBe(revisionBefore);
});

test('renaming a journal day over the editor endpoint is rejected and the canonical title survives', async ({ page }) => {
  await page.goto('/');
  await openToday(page);
  await expect(dayTitle(page)).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
  const iso = await dayTitle(page).getAttribute('data-journal-date');

  const before = await readSnapshot(page.request);
  const dayPage = before.snapshot.pages.find((p: { content: string }) => p.content === iso);
  expect(dayPage?.uuid).toBeTruthy();
  expect(dayPage?.journalDate).toBe(iso);

  const rejected = await sendCommand(page.request, before.snapshot.revision, { kind: 'page.rename', uuid: dayPage.uuid, title: 'Renamed journal day' });
  expect(rejected.status()).toBe(400);
  expect((await rejected.json()).error).toMatch(/журнал/i);

  const after = await readSnapshot(page.request);
  expect(after.snapshot.revision).toBe(before.snapshot.revision);
  const stillThere = after.snapshot.pages.find((p: { uuid: string }) => p.uuid === dayPage.uuid);
  expect(stillThere?.content).toBe(iso);
  await expect(dayTitle(page)).toHaveText(iso!);
});

test('calendar navigates between days creating distinct read-only canonical pages', async ({ page }) => {
  // Re-pointed for add-active-day-marking-and-empty-cleanup (tasks 1.6): under the new contract a
  // journal day that is left with zero blocks is removed, so this navigation pin has to give each
  // day a block with text before it steps away from it.
  await page.goto('/');
  await openDayWithText(page, page.locator('.cal-day').first(), 'Первый день');
  await expect(dayTitle(page)).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
  const first = await dayTitle(page).getAttribute('data-journal-date');
  // Step to the next calendar month so a different date is guaranteed.
  await page.getByRole('button', { name: 'Следующий месяц' }).click();
  const other = page.getByRole('button', { name: /Открыть журнал за \d+/ }).first();
  await other.click();
  // journal.open lands asynchronously — wait for the day element to switch pages before reading.
  await expect.poll(() => dayTitle(page).getAttribute('data-journal-date'), { timeout: 10_000 }).not.toBe(first);
  await expect(dayTitle(page)).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
  const second = await dayTitle(page).getAttribute('data-journal-date');
  expect(second).not.toBe(first);
  await expect(titleBox(page)).toHaveCount(0);
  const snapshot = await readSnapshot(page.request);
  const created = snapshot.snapshot.pages.filter((p: { journalDate?: string }) => p.journalDate === first || p.journalDate === second);
  expect(created).toHaveLength(2);
  expect(new Set(created.map((p: { uuid: string }) => p.uuid)).size).toBe(2);
  expect(created.find((p: { journalDate?: string }) => p.journalDate === first)?.content).toBe(first);
  expect(created.find((p: { journalDate?: string }) => p.journalDate === second)?.content).toBe(second);
});

// --- add-active-day-marking-and-empty-cleanup (tasks 1.6) -------------------------------------
// Calendar/cleanup fixtures travel through the same public editor surface the app uses, so a retry
// against a graph that already carries leftovers cannot turn a red pin green by accident.

const activeEditor = (page: import('@playwright/test').Page) => page.getByRole('textbox', { name: 'Rich текст блока' });
const blockSurface = (page: import('@playwright/test').Page, index = -1) =>
  index === -1 ? page.locator('[data-block]').last() : page.locator('[data-block]').nth(index);
const calendarHeader = (page: import('@playwright/test').Page) => page.locator('.cal-head span[aria-live="polite"]');

const isoOf = (date: Date): string => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const monthLabel = (date: Date): string => new Date(date.getFullYear(), date.getMonth(), 1).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
/** Signed month distance from the current month for a rendered calendar header (undefined if unknown). */
function monthOffsetOf(label: string): number | undefined {
  const base = new Date();
  for (let offset = -72; offset <= 72; offset++) {
    if (monthLabel(new Date(base.getFullYear(), base.getMonth() + offset, 1)) === label) return offset;
  }
  return undefined;
}

/** Graph state read straight from the public editor surface, typed for the assertions below. */
type GraphState = {
  revision: number;
  pages: { uuid: string; content: string; journalDate?: string }[];
  blocks: { uuid: string; page: string; content: string }[];
};
const stateOf = async (request: APIRequestContext): Promise<GraphState> =>
  (await readSnapshot(request)).snapshot as GraphState;

async function runCommand(request: APIRequestContext, command: unknown) {
  const before = await readSnapshot(request);
  const reply = await sendCommand(request, before.snapshot.revision, command);
  expect(reply.status()).toBe(200);
  return (await reply.json()).snapshot as GraphState;
}

/** Creates `iso` when missing and strips leftovers, so the day is guaranteed to hold zero blocks. */
async function prepareEmptyDay(request: APIRequestContext, iso: string): Promise<string> {
  const snap = await stateOf(request);
  const existing = snap.pages.find(page => page.journalDate === iso)?.uuid;
  const owned = snap.blocks.filter(block => block.page === existing).map(block => block.uuid);
  if (!existing) await runCommand(request, { kind: 'journal.open', date: iso });
  else if (owned.length > 0) await runCommand(request, { kind: 'block.delete', uuids: owned });
  const after = await stateOf(request);
  const uuid = after.pages.find(page => page.journalDate === iso)?.uuid;
  expect(uuid, 'день существует как живая страница').toBeTruthy();
  expect(after.blocks.filter(block => block.page === uuid), 'на дне не осталось живых блоков').toHaveLength(0);
  return uuid!;
}

async function showMonthOf(page: import('@playwright/test').Page, iso: string): Promise<void> {
  const wanted = monthOffsetOf(monthLabel(new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, 1)))!;
  for (let guard = 0; guard < 80; guard++) {
    const shown = monthOffsetOf((await calendarHeader(page).innerText().then(text => text.trim())))!;
    expect(shown, 'календарь показывает ожидаемый месяц').toBeDefined();
    if (shown === wanted) return;
    await page.getByRole('button', { name: wanted > shown ? 'Следующий месяц' : 'Предыдущий месяц' }).click();
  }
  throw new Error(`календарь не дошёл до месяца ${iso}`);
}

async function openDay(page: import('@playwright/test').Page, iso: string): Promise<void> {
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
  await showMonthOf(page, iso);
  await page.getByRole('button', { name: `Открыть журнал за ${isoToDayMonthYear(iso)}` }).click();
  await expect.poll(() => dayTitle(page).getAttribute('data-journal-date'), { timeout: 10_000 }).toBe(iso);
}

async function addBlockWithText(page: import('@playwright/test').Page, text: string): Promise<void> {
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const block = blockSurface(page);
  await block.click();
  await block.pressSequentially(text);
}

/** Types text into the newest block and erases every character of it. */
async function typeAndEraseBlock(page: import('@playwright/test').Page): Promise<void> {
  await addBlockWithText(page, 'Временная запись');
  await expect(blockSurface(page)).toContainText('Временная запись');
  await blockSurface(page).press('Control+A');
  await blockSurface(page).press('Backspace');
  await expect(activeEditor(page)).toHaveText('');
}

const liveBlocksOfPage = async (request: APIRequestContext, pageUuid: string) =>
  (await stateOf(request)).blocks.filter(block => block.page === pageUuid);
const livePageForDate = async (request: APIRequestContext, iso: string) =>
  (await stateOf(request)).pages.find(page => page.journalDate === iso);
/** Two days of the CURRENT month that are not today, so a calendar month never needs stepping. */
function twoMonthDays(): [string, string] {
  const base = new Date();
  const days = [1, 2].includes(base.getDate()) ? [3, 4] : [1, 2];
  return [isoOf(new Date(base.getFullYear(), base.getMonth(), days[0]!)), isoOf(new Date(base.getFullYear(), base.getMonth(), days[1]!))];
}

/** Opens the day under `cell` and leaves it holding one committed text block. */
async function openDayWithText(page: import('@playwright/test').Page, cell: import('@playwright/test').Locator, text: string): Promise<void> {
  await cell.click();
  await expect.poll(() => dayTitle(page).getAttribute('data-journal-date'), { timeout: 10_000 }).toBeTruthy();
  await addBlockWithText(page, text);
  await blockSurface(page).press('Control+Enter');
  await awaitSaved(page);
}

test('open journal day carries the active mark while today keeps its own sign', async ({ page }) => {
  test.setTimeout(180_000);
  const [first, second] = twoMonthDays();
  await prepareEmptyDay(page.request, first);
  await prepareEmptyDay(page.request, second);
  await page.goto('/');
  await openDay(page, first);
  await addBlockWithText(page, 'Открытый день');
  await blockSurface(page).press('Control+Enter');
  await awaitSaved(page);

  const marked = page.locator('.cal-day.is-active');
  await expect(marked, 'у открытого дня есть признак активной даты').toHaveCount(1);
  await expect(marked).toHaveAttribute('aria-current', 'date');
  await expect(marked).toHaveText(String(Number(first.slice(8, 10))));
  await expect(page.locator('.cal-day[aria-current="date"]'), 'признак текущей даты только у открытого дня').toHaveCount(1);

  const today = page.locator('.cal-day.is-today');
  await expect(today, 'признак настоящего дня сохраняется').toHaveCount(1);
  await expect(today).not.toHaveAttribute('aria-current', 'date');
  await expect(today).not.toHaveClass(/is-active/);

  // A neighbour cell carries neither marker.
  await openDay(page, second);
  await expect(page.locator('.cal-day.is-active')).toHaveText(String(Number(second.slice(8, 10))));
  await expect(marked).not.toHaveClass(/is-today/);
});

test('calendar follows the month of the opened journal day', async ({ page }) => {
  test.setTimeout(180_000);
  const nextMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  const iso = isoOf(new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 1));
  await prepareEmptyDay(page.request, iso);
  await page.goto('/');
  // The user walks to another month without opening anything there yet.
  await page.getByRole('button', { name: 'Следующий месяц' }).click();
  await expect(calendarHeader(page)).toHaveText(monthLabel(nextMonth));
  await page.getByRole('button', { name: `Открыть журнал за ${isoToDayMonthYear(iso)}` }).click();
  await expect.poll(() => dayTitle(page).getAttribute('data-journal-date'), { timeout: 10_000 }).toBe(iso);
  await expect(calendarHeader(page), 'календарь следует за месяцем открытого дня').toHaveText(monthLabel(nextMonth));
  await expect(page.locator('.cal-day.is-active')).toHaveText('1');
});

// Regression for the D7 defect caught by `reopening a removed day…` in the first green run: every 2 s
// background reload and every background revision handed the renderer a fresh snapshot object, and a
// month cursor derived from the open day's date re-firing on that object snapped the calendar back to
// the open day's month, so walking to a far month never converged. The cursor may only follow the day
// the resolve actually moved to.
test('stepping the calendar away from the open day survives a background graph revision', async ({ page }) => {
  test.setTimeout(180_000);
  const iso = '2031-08-15';
  await prepareEmptyDay(page.request, iso);
  await page.goto('/');
  await openDay(page, iso);
  await page.getByRole('button', { name: 'Следующий месяц' }).click();
  await page.getByRole('button', { name: 'Следующий месяц' }).click();
  const stepped = monthLabel(new Date(2031, 9, 1));
  await expect(calendarHeader(page)).toHaveText(stepped);

  // A write that does NOT change the open page — exactly the churn of the autosave/background reload
  // loop. The region's revision proves the renderer ingested the snapshot before re-checking the cursor.
  const before = await stateOf(page.request);
  await runCommand(page.request, { kind: 'page.create', title: `Фоновая правка ${Date.now()}` });
  await expect.poll(async () => (await stateOf(page.request)).revision, { message: 'граф принял фоновую транзакцию' })
    .toBeGreaterThan(before.revision);
  // Ordinary pages now belong to Knowledge Base. Observe the committed Journal context itself;
  // checking only the host response would not prove that React consumed the background snapshot.
  await expect.poll(async () => Number(await page.locator('.workspace-main').getAttribute('data-revision')))
    .toBeGreaterThan(before.revision);
  await expect(page.locator('[data-journal-date]')).toHaveAttribute('data-journal-date', iso);
  await expect(calendarHeader(page), 'открытый день не возвращает курсор в свой месяц').toHaveText(stepped);
});

// Second half of D7: the cursor must still follow an explicit intent. «Сегодня» is pressed while the
// calendar browses another month, so only the request itself knows which month has to become visible —
// the resolve-identity effect alone cannot express it (the today page may already be the open one).
test('the Today button brings the cursor back to the current month from a far opened day', async ({ page }) => {
  test.setTimeout(180_000);
  const iso = '2031-08-15';
  await prepareEmptyDay(page.request, iso);
  await page.goto('/');
  await openDay(page, iso);
  await expect(calendarHeader(page)).toHaveText(monthLabel(new Date(2031, 7, 1)));
  await openToday(page);
  await expect(calendarHeader(page), '«Сегодня» возвращает курсор в текущий месяц').toHaveText(monthLabel(new Date()));
});

test('marking the open day and following its month never touch the graph', async ({ page }) => {
  test.setTimeout(180_000);
  const [first, second] = twoMonthDays();
  await prepareEmptyDay(page.request, first);
  await prepareEmptyDay(page.request, second);
  await page.goto('/');
  for (const [iso, text] of [[first, 'Первый живой день'], [second, 'Второй живой день']] as const) {
    await openDay(page, iso);
    await addBlockWithText(page, text);
    await blockSurface(page).press('Control+Enter');
    await awaitSaved(page);
  }
  const settled = await readSnapshot(page.request);
  expect(settled.snapshot.pages.filter((p: { journalDate?: string }) => p.journalDate === first || p.journalDate === second)).toHaveLength(2);

  await openDay(page, first);
  await awaitSaved(page);
  const moved = await readSnapshot(page.request);
  expect(moved.snapshot.revision, 'разметка открытого дня не создаёт транзакцию').toBe(settled.snapshot.revision);
  await expect(page.locator('.cal-day.is-active')).toHaveText(String(Number(first.slice(8, 10))));
});

test('erasing the only block and clicking another date removes the leaf and the empty day', async ({ page }) => {
  test.setTimeout(180_000);
  const left = '2031-03-05';
  const leftUuid = await prepareEmptyDay(page.request, left);
  await page.goto('/');
  await openDay(page, left);
  // Полное действие оператора: блок создан, набран, стёр, выход — без Ctrl+Enter и без паузы на
  // фоновое сохранение, то есть черновик ещё жив в renderer'е.
  await typeAndEraseBlock(page);
  await openToday(page);
  await awaitSaved(page);

  await expect.poll(async () => (await liveBlocksOfPage(page.request, leftUuid)).length, { message: 'стёртый лист удаляется вместе с правкой' }).toBe(0);
  await expect.poll(() => livePageForDate(page.request, left), { message: 'пустой день удаляется при уходе' }).toBeUndefined();
});

test('a day emptied after the background save finished is still removed on leave', async ({ page }) => {
  test.setTimeout(180_000);
  const left = '2031-03-12';
  const leftUuid = await prepareEmptyDay(page.request, left);
  await page.goto('/');
  await openDay(page, left);
  await typeAndEraseBlock(page);
  // Тайминг-пин: фоновое сохранение уже забрало черновик (pending пуст), editing pass всё ещё открыт.
  await awaitSaved(page, { timeout: 15_000 });
  await openToday(page);

  await expect.poll(async () => (await liveBlocksOfPage(page.request, leftUuid)).length, { message: 'settle обязан уйти и после того, как автосейв опустошил черновик' }).toBe(0);
  await expect.poll(() => livePageForDate(page.request, left), { message: 'пустой день удаляется при уходе' }).toBeUndefined();
});

test('Ctrl+Enter removes the emptied leaf immediately and leaving removes the empty day', async ({ page }) => {
  test.setTimeout(180_000);
  const left = '2031-03-19';
  const leftUuid = await prepareEmptyDay(page.request, left);
  await page.goto('/');
  await openDay(page, left);
  await typeAndEraseBlock(page);
  await blockSurface(page).press('Control+Enter');
  await awaitSaved(page);
  await expect.poll(async () => (await liveBlocksOfPage(page.request, leftUuid)).length, { message: 'пустой лист удалён по явной клавише' }).toBe(0);
  await expect(dayTitle(page)).toHaveText(left);

  await openToday(page);
  await expect.poll(() => livePageForDate(page.request, left), { message: 'пустой день удалён при уходе' }).toBeUndefined();
});

test('reopening a removed day yields a fresh live canonical page', async ({ page }) => {
  test.setTimeout(180_000);
  const left = '2031-03-26';
  const leftUuid = await prepareEmptyDay(page.request, left);
  await page.goto('/');
  await openDay(page, left);
  await typeAndEraseBlock(page);
  await openToday(page);
  await expect.poll(() => livePageForDate(page.request, left), { timeout: 15_000 }).toBeUndefined();

  await openDay(page, left);
  const revived = await livePageForDate(page.request, left);
  expect(revived?.uuid, 'дата снова разрешается в живую страницу').toBeTruthy();
  expect(revived!.uuid).not.toBe(leftUuid);
  await expect(dayTitle(page)).toHaveText(left);
});

test('an ordinary page without blocks survives being left', async ({ page }) => {
  test.setTimeout(180_000);
  const day = '2031-04-02';
  await prepareEmptyDay(page.request, day);
  await page.goto('/');
  const title = `Пустая обычная ${Date.now()}`;
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  // Переход на созданную страницу стоит команде очереди сохранений; снимок читается после того, как
  // страница появилась, иначе пин зависел бы от скорости очереди, а не от контракта очистки.
  await expect.poll(async () => {
    const snap = await readSnapshot(page.request);
    return snap.snapshot.pages.find((entry: { content: string }) => entry.content === title)?.uuid;
  }, { message: 'созданная страница живая', timeout: 15_000 }).toBeTruthy();
  const created = await readSnapshot(page.request);
  const ordinaryUuid = created.snapshot.pages.find((entry: { uuid: string; content: string }) => entry.content === title)!.uuid;
  expect(created.snapshot.blocks.filter((block: { page: string }) => block.page === ordinaryUuid)).toHaveLength(0);

  await openDay(page, day);
  const after = await readSnapshot(page.request);
  expect(after.snapshot.pages.some((entry: { uuid: string }) => entry.uuid === ordinaryUuid), 'обычная страница не чистится этим путём').toBe(true);
});

test('a journal day the user never opened is not a removal candidate', async ({ page }) => {
  test.setTimeout(180_000);
  const neverOpened = '1997-01-02';
  const neverUuid = await prepareEmptyDay(page.request, neverOpened);
  const opened = '2031-04-05';
  await prepareEmptyDay(page.request, opened);
  await page.goto('/journal');
  // Механизм запасной страницы убран маршрутизацией (add-journal-and-pages-navigation): адрес ленты
  // не разрешается ни в одну страницу, поэтому рендерер вообще ничего не «открыл» — и ни один день не
  // становится кандидатом на очистку. Прежний незакрытый хэш выражал ровно это же состояние.
  await expect(page.locator('.journal-feed')).toBeVisible();
  await expect(page.locator('[data-block]')).toHaveCount(0);
  await expect(page.locator('.cal-day').first()).toBeVisible();
  const fallback = await readSnapshot(page.request);
  expect(fallback.snapshot.pages.some((entry: { uuid: string }) => entry.uuid === neverUuid)).toBe(true);

  await openDay(page, opened);
  await addBlockWithText(page, 'Живая запись открытого дня');
  await blockSurface(page).press('Control+Enter');
  await awaitSaved(page);
  const after = await readSnapshot(page.request);
  expect(after.snapshot.pages.some((entry: { uuid: string }) => entry.uuid === neverUuid), 'запасная неоткрытая страница остаётся живым днём').toBe(true);
});
