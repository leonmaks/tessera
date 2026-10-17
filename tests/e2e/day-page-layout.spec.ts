import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

// Red baseline for refine-zoom-and-journal-pages (tasks 1.4).
//
// Pinned contract: the journal day canvas is padded 20px top/right/bottom and 28px left; a calendar
// glyph precedes the static date title; the bullet button of a top-level block starts exactly at the
// 28px content boundary; and a parent block's fold chevron is a 22px control hanging in the left
// margin strictly BEFORE its bullet. Today the document pads 58/20/90, bullets sit behind a flow
// fold (19px) and text glyphs, so every geometry assertion below fails on the measurement.
// TESSERA-BASIC-JOURNAL-BLOCKS (operator, 2026-10-17): journal gutter now uses Unit Card's native
// parent marker and no bullet. The original gutter assertions below stay intact on ORDINARY pages;
// journal no-bullet/native-parent coverage lives in basic-journal-blocks.spec.ts. Header cases stay.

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

const ISO = '2026-08-10';

async function seedDayWithParentAndChild(request: APIRequestContext): Promise<void> {
  await graphCommand(request, { kind: 'journal.open', date: ISO });
  const dayUuid = (await graphSnapshot(request)).pages.find(page => page.journalDate === ISO)!.uuid;
  const existing = (await graphSnapshot(request)).blocks.filter(block => block.page === dayUuid);
  if (existing.some(block => block.content === 'Родитель')) return;
  const parentReply = await (await request.post('/local/editor', {
    headers: { 'Content-Type': 'application/json' },
    data: JSON.stringify({ operationId: randomUUID(), revision: (await graphSnapshot(request)).revision, command: { kind: 'block.insert', parent: dayUuid, content: 'Родитель' } }),
  })).json() as { focus: string };
  await graphCommand(request, { kind: 'block.insert', parent: parentReply.focus, content: 'Ребёнок' });
}

const firstRow = (page: Page) => page.locator('[data-testid="block-row"]').first();

async function seedOrdinaryWithParentAndChild(request: APIRequestContext): Promise<string> {
  const title = `Ordinary gutter ${randomUUID()}`;
  await graphCommand(request, { kind: 'page.create', title });
  const pageUuid = (await graphSnapshot(request)).pages.find(page => page.content === title && !page.journalDate)!.uuid;
  const parentReply = await (await request.post('/local/editor', {
    headers: { 'Content-Type': 'application/json' },
    data: JSON.stringify({ operationId: randomUUID(), revision: (await graphSnapshot(request)).revision, command: { kind: 'block.insert', parent: pageUuid, content: 'Родитель' } }),
  })).json() as { focus: string };
  await graphCommand(request, { kind: 'block.insert', parent: parentReply.focus, content: 'Ребёнок' });
  return pageUuid;
}

test('страница дня: паддинги 28 слева и 20 с остальных сторон', async ({ page, request }) => {
  test.setTimeout(120_000);
  await seedDayWithParentAndChild(request);
  await page.goto(`/journal/${ISO}`);
  await expect(page.locator('.document')).toBeVisible({ timeout: 15_000 });

  const pads = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('.document')!);
    return { left: cs.paddingLeft, top: cs.paddingTop, right: cs.paddingRight, bottom: cs.paddingBottom };
  });
  expect(pads.left).toBe('28px');
  expect(pads.top).toBe('20px');
  expect(pads.right).toBe('20px');
  expect(pads.bottom).toBe('20px');
});

test('страница дня: иконка календаря перед датой в заголовке', async ({ page, request }) => {
  test.setTimeout(120_000);
  await seedDayWithParentAndChild(request);
  await page.goto(`/journal/${ISO}`);

  const title = page.locator('h1[data-journal-date]');
  await expect(title).toBeVisible();
  await expect(title.locator('svg')).toBeVisible();
});

test('обычная страница: bullet верхнего блока стоит на границе 28px', async ({ page, request }) => {
  test.setTimeout(120_000);
  const pageUuid = await seedOrdinaryWithParentAndChild(request);
  await page.goto(`/pages/${pageUuid}`);
  await expect(page.locator('.document')).toBeVisible({ timeout: 15_000 });

  await expect(firstRow(page)).toBeVisible();
  const geometry = await page.evaluate(() => {
    const docRect = document.querySelector('.document')!.getBoundingClientRect();
    const row = document.querySelector('[data-testid="block-row"]')!;
    const bullet = row.querySelector<HTMLButtonElement>('.bullet')!.getBoundingClientRect();
    return { docX: docRect.x, bulletX: bullet.x, bulletW: bullet.width };
  });
  expect(Math.abs(geometry.bulletX - (geometry.docX + 28)), 'левый край bullet = граница контента 28px').toBeLessThanOrEqual(1);
});

test('обычная страница: шеврон блока — 22px и строго левее своего bullet', async ({ page, request }) => {
  test.setTimeout(120_000);
  const pageUuid = await seedOrdinaryWithParentAndChild(request);
  await page.goto(`/pages/${pageUuid}`);
  await expect(page.locator('.document')).toBeVisible({ timeout: 15_000 });

  const fold = firstRow(page).locator('button.fold');
  await expect(fold).toBeVisible();
  const geometry = await page.evaluate(() => {
    const row = document.querySelector('[data-testid="block-row"]')!;
    const foldRect = row.querySelector<HTMLButtonElement>('.fold')!.getBoundingClientRect();
    const bulletRect = row.querySelector<HTMLButtonElement>('.bullet')!.getBoundingClientRect();
    return { foldW: foldRect.width, foldR: foldRect.right, bulletL: bulletRect.left, foldL: foldRect.left, docX: document.querySelector('.document')!.getBoundingClientRect().x };
  });
  expect(Math.abs(geometry.foldW - 22), 'кнопка шеврона блока — 22px').toBeLessThanOrEqual(1);
  expect(geometry.foldR, 'шеврон целиком левее кнопки bullet').toBeLessThanOrEqual(geometry.bulletL);
  // и при этом не вылезает за левый край контента документа
  expect(geometry.foldL, 'шеврон висит в левом поле страницы').toBeGreaterThanOrEqual(geometry.docX);
});
