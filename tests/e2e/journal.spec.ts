import { expect, test } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';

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
  await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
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
  await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
  // Click the same journal day in the calendar again.
  await page.locator('.cal-day.is-today').first().click();
  await expect(dayTitle(page)).toHaveText(iso!);
  const snapshot = await readSnapshot(page.request);
  expect(snapshot.snapshot.pages.filter((p: { content: string }) => p.content === iso)).toHaveLength(1);
  await expect(blocks).toHaveCount(before + 1);
  await expect(blocks.last()).toContainText('Одна запись');
});

test('the display format restyles the open day instantly, persists, and never touches the graph', async ({ page }) => {
  await page.goto('/');
  await openToday(page);
  await expect(dayTitle(page)).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
  const iso = await dayTitle(page).getAttribute('data-journal-date');
  const revisionBefore = (await readSnapshot(page.request)).snapshot.revision as number;

  const format = page.getByLabel('Формат дат журнала');
  await expect(format).toBeVisible();
  await format.selectOption('DD.MM.YYYY');
  await expect(dayTitle(page)).toHaveText(isoToDayMonthYear(iso!));
  const after = await readSnapshot(page.request);
  expect(after.snapshot.revision).toBe(revisionBefore);
  // The stored page title stays canonical ISO while presentation changed.
  expect(after.snapshot.pages.filter((p: { content: string }) => p.content === iso)).toHaveLength(1);

  await page.reload();
  await expect(dayTitle(page)).toHaveText(isoToDayMonthYear(iso!));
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
  await page.goto('/');
  const dayButtons = page.getByRole('button', { name: /Открыть журнал за \d+/ });
  await dayButtons.nth(0).click();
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
