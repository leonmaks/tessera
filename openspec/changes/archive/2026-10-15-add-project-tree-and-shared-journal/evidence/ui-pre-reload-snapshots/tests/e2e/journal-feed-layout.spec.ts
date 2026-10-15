import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

// Red baseline for refine-zoom-and-journal-pages (tasks 1.3).
//
// Pinned contract: the /journal screen owns its pane — paddings 20px top/right/bottom and 28px
// left with no max-width so the feed reaches the pane's right boundary (today it is capped at 880px
// and shows a dead column on the right); entries are COLLAPSED by default behind a 22px chevron
// fold, a double-chevron «Раскрыть всё» control under the title opens every entry at once and flips
// to «Свернуть всё», and every date carries a calendar glyph. Expansion is renderer view state and
// produces no graph transaction.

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

async function seedDay(request: APIRequestContext, iso: string, text: string): Promise<void> {
  const before = await graphSnapshot(request);
  const known = before.pages.find(page => page.journalDate === iso);
  const dayUuid = known?.uuid ?? await (async () => {
    await graphCommand(request, { kind: 'journal.open', date: iso });
    return (await graphSnapshot(request)).pages.find(page => page.journalDate === iso)!.uuid;
  })();
  // Общий граф всего прогона: день наполняется только если он ещё пуст — как в navigation.spec.
  if (!before.blocks.some(block => block.page === dayUuid)) await graphCommand(request, { kind: 'block.insert', parent: dayUuid, content: text });
}

const entries = (page: Page) => page.locator('.journal-feed article.feed-entry');
const foldButtons = (page: Page) => page.locator('.journal-feed button.feed-fold');
const blockLists = (page: Page) => page.locator('.journal-feed ul.feed-blocks');
const toggleAll = (page: Page) => page.locator('.journal-feed button.feed-toggle-all');

test('journal feed geometry: operator paddings and full pane width', async ({ page, request }) => {
  test.setTimeout(120_000);
  await seedDay(request, '2026-08-01', 'Геометрия ленты');
  await page.goto('/journal');

  const geometry = await page.evaluate(() => {
    const el = document.querySelector('.journal-feed')!;
    const cs = getComputedStyle(el);
    const mainRect = document.querySelector('main')!.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    return {
      padLeft: cs.paddingLeft, padTop: cs.paddingTop, padRight: cs.paddingRight, padBottom: cs.paddingBottom,
      maxWidth: cs.maxWidth,
      feedWidth: rect.width, paneWidth: mainRect.width,
    };
  });
  expect(geometry.padLeft).toBe('28px');
  expect(geometry.padTop).toBe('20px');
  expect(geometry.padRight).toBe('20px');
  expect(geometry.padBottom).toBe('20px');
  expect(geometry.maxWidth, 'лента больше не ограничена 880px').toBe('none');
  expect(Math.abs(geometry.feedWidth - geometry.paneWidth), 'лента занимает всю ширину панели').toBeLessThanOrEqual(1);
});

test('journal feed entries start collapsed and unfold individually', async ({ page, request }) => {
  test.setTimeout(120_000);
  await seedDay(request, '2026-08-02', 'Первая запись дня');
  await seedDay(request, '2026-08-03', 'Вторая запись дня');
  await page.goto('/journal');

  // Граф общий по всему прогону: утверждаем только про записи этого файла.
  const mine = (iso: string) => page.locator(`.journal-feed article.feed-entry`).filter({ has: page.locator(`a[href="/journal/${iso}"]`) });
  await expect(mine('2026-08-02')).toHaveCount(1);
  await expect(mine('2026-08-03')).toHaveCount(1);
  expect(await mine('2026-08-02').locator('ul.feed-blocks').count(), 'по умолчанию запись скрыта').toBe(0);
  expect(await mine('2026-08-03').locator('ul.feed-blocks').count()).toBe(0);

  const firstFold = mine('2026-08-02').locator('button.feed-fold');
  await expect(firstFold).toBeVisible();
  const box = await firstFold.boundingBox();
  expect(Math.abs((box?.width ?? 0) - 22), 'кнопка шеврона страницы — 22px').toBeLessThanOrEqual(1);

  await firstFold.click();
  await expect(mine('2026-08-02').locator('ul.feed-blocks')).toHaveCount(1);
  await expect(mine('2026-08-02').locator('ul.feed-blocks')).toContainText('Первая запись дня');
  expect(await mine('2026-08-03').locator('ul.feed-blocks').count(), 'вторая запись не раскрылась чужим шевроном').toBe(0);

  await mine('2026-08-03').locator('button.feed-fold').click();
  await expect(mine('2026-08-03').locator('ul.feed-blocks')).toHaveCount(1);
  await mine('2026-08-03').locator('button.feed-fold').click();
  await expect(mine('2026-08-03').locator('ul.feed-blocks'), 'повторное нажатие сворачивает страницу').toHaveCount(0);
});

test('«Раскрыть всё» открывает каждую страницу и возвращается в «Свернуть всё»', async ({ page, request }) => {
  test.setTimeout(120_000);
  await seedDay(request, '2026-08-04', 'Запись для массового раскрытия');
  await seedDay(request, '2026-08-05', 'Ещё одна запись');
  await page.goto('/journal');

  await expect(toggleAll(page)).toBeVisible();
  const iconBox = await toggleAll(page).locator('svg').boundingBox();
  expect(Math.abs((iconBox?.width ?? 0) - 40), 'иконка двойного шеврона — 40px').toBeLessThanOrEqual(2);

  await toggleAll(page).click();
  const total = await entries(page).count();
  expect(total, 'в ленте есть хотя бы две записи этого файла').toBeGreaterThanOrEqual(2);
  await expect(blockLists(page), 'раскрыты все страницы ленты').toHaveCount(total);
  await expect(toggleAll(page)).toHaveAccessibleName(/Свернуть всё/);

  await toggleAll(page).click();
  await expect(blockLists(page), 'повторное нажатие сворачивает всё').toHaveCount(0);
  await expect(toggleAll(page)).toHaveAccessibleName(/Раскрыть всё/);
});

test('даты ленты и страницы дня несут иконку календаря', async ({ page, request }) => {
  test.setTimeout(120_000);
  await seedDay(request, '2026-08-06', 'Запись с календарём');
  await page.goto('/journal');

  const linkIcons = page.locator('.journal-feed a.feed-day svg');
  await expect(linkIcons.first()).toBeVisible();
  expect(await linkIcons.count(), 'иконка у каждой даты ленты').toBeGreaterThanOrEqual(1);

  await page.locator('.journal-feed a.feed-day[href="/journal/2026-08-06"]').click();
  await expect(page.locator('h1[data-journal-date]')).toBeVisible();
  await expect(page.locator('h1[data-journal-date] svg'), 'иконка календаря перед датой страницы').toBeVisible();
});

test('раскрытие ленты не производит транзакций графа', async ({ page, request }) => {
  test.setTimeout(120_000);
  await seedDay(request, '2026-08-07', 'Запись без транзакций');
  await page.goto('/journal');
  const before = (await graphSnapshot(request)).revision;

  await toggleAll(page).click();
  const total = await entries(page).count();
  expect(total).toBeGreaterThanOrEqual(1);
  await expect(blockLists(page)).toHaveCount(total);
  await foldButtons(page).first().click();
  await expect(blockLists(page)).toHaveCount(total - 1);
  expect((await graphSnapshot(request)).revision, 'сворачивание и раскрытие — состояние рендерера').toBe(before);
});
