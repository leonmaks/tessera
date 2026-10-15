import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

// Red baseline for add-journal-and-pages-navigation (tasks 1.4).
//
// Pinned contract: the app addresses screens by real paths — `/journal` is the feed of non-empty
// journal days newest first, `/journal/<YYYY-MM-DD>` is that day, `/pages` is the ordinary-page
// navigator and `/pages/<uuid>` is one ordinary page. Every navigation control is an anchor whose
// href is exactly that path, an address survives a document reload, history restores the addressed
// view, and an address the app cannot resolve explains itself instead of being rewritten or
// answered with some other page. Namespaces never cross: a journal day UUID under the pages form is
// not the day, and a date whose day does not exist creates nothing — navigation produces no graph
// transaction at all.
//
// Before production there is no routing: `/journal` answers with the SPA shell that still opens the
// first page of the snapshot, no control carries a path href, and a day UUID under `/pages/…` is
// indistinguishable from any other page. Every red below fails on that missing routing, never on an
// infrastructure detail. The E2E graph is shared by the whole suite, so nothing here assumes an
// empty graph — assertions are about the entries this file seeds.

type GraphState = { revision: number; pages: { uuid: string; content: string; journalDate?: string }[]; blocks: { uuid: string; page: string; content: string }[] };

const graphSnapshot = async (request: APIRequestContext): Promise<GraphState> =>
  (await (await request.post('/local/editor', { headers: { 'Content-Type': 'application/json' }, data: 'null' })).json()).snapshot as GraphState;

async function graphCommand(request: APIRequestContext, command: Record<string, unknown>): Promise<void> {
  const current = await graphSnapshot(request);
  const reply = await request.post('/local/editor', {
    headers: { 'Content-Type': 'application/json' },
    data: JSON.stringify({ operationId: randomUUID(), revision: current.revision, command }),
  });
  if (!reply.ok()) throw new Error(`${String(command.kind)} отклонена: ${await reply.text()}`);
}

/** A journal day holding one committed text block, created through the semantic command surface. */
async function seedDay(request: APIRequestContext, iso: string, text: string): Promise<string> {
  const before = await graphSnapshot(request);
  const existing = before.pages.find(page => page.journalDate === iso);
  const dayUuid = existing?.uuid ?? (await (async () => {
    await graphCommand(request, { kind: 'journal.open', date: iso });
    return (await graphSnapshot(request)).pages.find(page => page.journalDate === iso)!.uuid;
  })());
  if (!before.blocks.some(block => block.page === dayUuid)) await graphCommand(request, { kind: 'block.insert', parent: dayUuid, content: text });
  return dayUuid;
}

/** An ordinary page holding one block, returned with its own uuid. */
async function seedPage(request: APIRequestContext, title: string, text: string): Promise<string> {
  const current = await graphSnapshot(request);
  const known = current.pages.find(page => page.content === title && page.journalDate === undefined);
  if (known) return known.uuid;
  await graphCommand(request, { kind: 'page.create', title });
  const created = (await graphSnapshot(request)).pages.find(page => page.content === title && page.journalDate === undefined)!;
  await graphCommand(request, { kind: 'block.insert', parent: created.uuid, content: text });
  return created.uuid;
}

const dayHeading = (page: Page) => page.locator('[data-journal-date]');
const pageTitleBox = (page: Page) => page.getByRole('textbox', { name: 'Название страницы', exact: true });
const feed = (page: Page) => page.locator('.journal-feed');
const feedLinks = (page: Page) => page.locator('.journal-feed a.feed-day');
const navigatorTree = (page: Page) => page.locator('nav[aria-label="Дерево страниц"]');
const notFound = (page: Page) => page.locator('.not-found');
const saveStatus = (page: Page) => page.getByRole('status');
const activeEditor = (page: Page) => page.getByRole('textbox', { name: 'Rich текст блока' });
const blockSurface = (page: Page) => page.getByRole('textbox', { name: 'Текст блока' }).first();

test('the journal feed lists non-empty days newest first and every day link carries its canonical path', async ({ page, request }) => {
  const older = '2026-07-11';
  const newer = '2026-07-19';
  await seedDay(request, older, 'Ранняя запись');
  await seedDay(request, newer, 'Поздняя запись');
  await seedPage(request, `Обычная для ленты ${Date.now()}`, 'Не журнал');

  await page.goto('/journal');
  await expect(feedLinks(page).first()).toBeVisible();
  const dates = await feedLinks(page).evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
  const indexOfNewer = dates.indexOf(`/journal/${newer}`);
  const indexOfOlder = dates.indexOf(`/journal/${older}`);
  expect(indexOfNewer, 'день новой даты представлен ссылкой').toBeGreaterThanOrEqual(0);
  expect(indexOfOlder, 'день старой даты представлен ссылкой').toBeGreaterThanOrEqual(0);
  expect(indexOfNewer, 'новые даты идут раньше старых').toBeLessThan(indexOfOlder);
  expect(dates.every(href => /^\/journal\/\d{4}-\d{2}-\d{2}$/.test(href ?? '')), 'каждая ссылка ленты — канонический путь дня').toBe(true);

  // Empty days are absent: a day whose only block was removed is no longer offered by the feed.
  const emptyIso = '2026-07-13';
  const emptyDay = await seedDay(request, emptyIso, 'Временная запись пустого дня');
  const leftovers = (await graphSnapshot(request)).blocks.filter(block => block.page === emptyDay).map(block => block.uuid);
  await graphCommand(request, { kind: 'block.delete', uuids: leftovers });
  await page.reload();
  expect((await feedLinks(page).evaluateAll(nodes => nodes.map(node => node.getAttribute('href')))).includes(`/journal/${emptyIso}`), 'пустой день не в ленте').toBe(false);

  await page.locator(`.journal-feed a[href="/journal/${newer}"]`).click();
  await expect(page).toHaveURL(/\/journal\/2026-07-19$/);
  await expect(dayHeading(page)).toHaveAttribute('data-journal-date', newer);
  await expect(blockSurface(page)).toContainText('Поздняя запись');
});

test('the journal section control leads to the feed address', async ({ page }) => {
  await page.goto('/pages');
  const section = page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true });
  await expect(section).toHaveAttribute('href', '/journal');
  await section.click();
  await expect(page).toHaveURL(/\/journal$/);
  await expect(feed(page)).toBeVisible();
});

test('the pages navigator lists real titles only and opens a page at its own address', async ({ page, request }) => {
  const title = '2026-11-26';
  await seedPage(request, title, 'Запись реальной страницы');
  await seedDay(request, title, 'Запись дня журнала');

  await page.goto('/pages');
  const link = navigatorTree(page).getByRole('link', { name: title, exact: true });
  await expect(link).toBeVisible();
  const listed = await navigatorTree(page).locator('a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
  expect(listed.every(href => /^\/pages\/[0-9a-fA-F-]{36}$/.test(href ?? '')), 'навигатор страниц ссылается только на формы страниц').toBe(true);

  await link.click();
  await expect(page).toHaveURL(new RegExp(`/pages/[0-9a-fA-F-]{36}$`));
  await expect(pageTitleBox(page)).toHaveValue(title);
  await expect(dayHeading(page)).toHaveCount(0);
});

test('a deep link to a journal day serves that day and survives a document reload', async ({ page, request }) => {
  const iso = '2026-06-08';
  const uuid = await seedDay(request, iso, 'Глубокая ссылка');

  await page.goto(`/journal/${iso}`);
  await expect(dayHeading(page)).toHaveAttribute('data-journal-date', iso);
  await page.reload();
  await expect(dayHeading(page)).toHaveAttribute('data-journal-date', iso);
  const snap = await graphSnapshot(request);
  expect(snap.pages.filter(page => page.journalDate === iso).map(page => page.uuid), 'адрес не создал второго дня').toEqual([uuid]);
});

test('history traversal restores the addressed views and settles the open editing pass', async ({ page, request }) => {
  const iso = '2026-06-15';
  const draftMarker = `Черновик из истории ${Date.now()}`;
  const uuid = await seedDay(request, iso, 'Запись дня');
  const other = `Страница для истории ${Date.now()}`;
  const otherUuid = await seedPage(request, other, 'Запись страницы');

  // Seed Knowledge's remembered canonical target before building the history under test.
  await page.goto(`/pages/${otherUuid}`);
  await expect(pageTitleBox(page)).toHaveValue(other);
  await page.goto('/journal');
  await page.locator(`.journal-feed a[href="/journal/${iso}"]`).click();
  await expect(dayHeading(page)).toHaveAttribute('data-journal-date', iso);
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await expect(pageTitleBox(page)).toHaveValue(other);

  await page.goBack();
  await expect(page).toHaveURL(/\/journal\/2026-06-15$/);
  await expect(dayHeading(page)).toHaveAttribute('data-journal-date', iso);
  await page.goBack();
  await expect(page).toHaveURL(/\/journal$/);
  await expect(feed(page)).toBeVisible();
  await page.goForward();
  await expect(dayHeading(page)).toHaveAttribute('data-journal-date', iso);
  await page.goForward();
  await expect(pageTitleBox(page)).toHaveValue(other);

  // Стек истории этого прогона — [/journal, /journal/<дата>, /pages/<uuid>]; шаг назад возвращает день,
  // и уже на нём открывается правка, чтобы следующий шаг назад проверил сохранение черновика.
  await page.goBack();
  await expect(page).toHaveURL(/\/journal\/2026-06-15$/);
  await expect(dayHeading(page)).toHaveAttribute('data-journal-date', iso);

  // An editing pass that is still open must be committed before the view changes — including when
  // the change came from history, not from a click.
  await blockSurface(page).click();
  await expect(activeEditor(page)).toHaveCount(1);
  await activeEditor(page).pressSequentially(draftMarker);
  await expect(saveStatus(page)).toHaveText('Сохранение…');
  await page.goBack();
  await expect(page).toHaveURL(/\/journal$/);
  await expect.poll(async () => (await graphSnapshot(request)).blocks.some(block => block.page === uuid && block.content.includes(draftMarker)), {
    message: 'черновик открытого дня обязан сохраниться до смены экрана историей', timeout: 20_000,
  }).toBe(true);
});

test('a journal day UUID under the ordinary page address explains itself without showing the day', async ({ page, request }) => {
  const iso = '2026-05-19';
  const uuid = await seedDay(request, iso, 'Содержимое дня под адресом страницы');

  await page.goto(`/pages/${uuid}`);
  await expect(notFound(page)).toBeVisible();
  await expect(notFound(page).getByRole('link', { name: `/journal/${iso}` })).toHaveAttribute('href', `/journal/${iso}`);
  await expect(dayHeading(page)).toHaveCount(0);
  await expect(page.locator('[data-block]')).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`/pages/${uuid}$`));
});

test('a canonical date without a day and a non-canonical date both resolve to nothing and write nothing', async ({ page, request }) => {
  const missing = '1996-03-04';
  const before = await graphSnapshot(request);

  await page.goto(`/journal/${missing}`);
  await expect(notFound(page)).toBeVisible();
  await expect(page).toHaveURL(/\/journal\/1996-03-04$/);
  expect((await graphSnapshot(request)).pages.some(page => page.journalDate === missing), 'навигация не создаёт день').toBe(false);

  await page.goto('/journal/2026-1-5');
  await expect(notFound(page)).toBeVisible();
  await expect(page).toHaveURL(/\/journal\/2026-1-5$/);
  const after = await graphSnapshot(request);
  expect(after.revision, 'ни одна транзакция не произведена из адресной строки').toBe(before.revision);
  expect(after.pages.filter(page => page.journalDate !== undefined).map(page => page.uuid).sort())
    .toEqual(before.pages.filter(page => page.journalDate !== undefined).map(page => page.uuid).sort());
});

test('an address without a page draws the listing instead of some page', async ({ page, request }) => {
  await seedPage(request, `Резерв не нужен ${Date.now()}`, 'Запись первой страницы снапшота');
  await seedDay(request, '2026-04-21', 'Запись дня для ленты');

  await page.goto('/journal');
  await expect(feed(page)).toBeVisible();
  await expect(pageTitleBox(page)).toHaveCount(0);
  await expect(dayHeading(page)).toHaveCount(0);

  await page.goto('/pages');
  await expect(navigatorTree(page)).toBeVisible();
  await expect(pageTitleBox(page)).toHaveCount(0);
  await expect(dayHeading(page)).toHaveCount(0);
});

test('a modifier click keeps the native browser behaviour', async ({ page, context, request }) => {
  const iso = '2026-04-27';
  await seedDay(request, iso, 'Ссылка для модификатора');
  await page.goto('/journal');
  const link = page.locator(`.journal-feed a[href="/journal/${iso}"]`);
  await expect(link).toBeVisible();
  // Замер при зелёной интеграции: Chromium открывает вкладку по Ctrl+click в фоне и сообщает о ней на
  // контексте, а не событием `popup` на странице. Контракт от этого не слабее — приложение клик не
  // перехватывает, новая вкладка открылась по адресу ссылки, а текущий экран остался на ленте.
  const opened = context.waitForEvent('page');
  await link.click({ modifiers: ['ControlOrMeta'] });
  const tab = await opened;
  await tab.waitForLoadState();
  expect(tab.url()).toContain(`/journal/${iso}`);
  await tab.close();
  await expect(page).toHaveURL(/\/journal$/);
});
