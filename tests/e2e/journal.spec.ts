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

// The editor E2E graph is shared by all tests in this file, and journal day
// pages are canonical (one per date), so tests must never assume an empty
// graph. They assert on their own page/blocks and wait for a committed block
// insert before writing into it.
test('journal Today opens an editable canonical page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
  const heading = page.getByRole('textbox', { name: 'Название страницы', exact: true });
  await expect(heading).toHaveValue(/\d+/);
  const title = await heading.inputValue();
  const snapshot = await readSnapshot(page.request);
  expect(snapshot.snapshot.pages.filter((p: { content: string }) => p.content === title)).toHaveLength(1);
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
});

test('opening the calendar day twice is idempotent and does not duplicate the page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
  const heading = page.getByRole('textbox', { name: 'Название страницы', exact: true });
  await expect(heading).toHaveValue(/\d+/);
  const title = await heading.inputValue();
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
  await expect(heading).toHaveValue(title);
  const snapshot = await readSnapshot(page.request);
  expect(snapshot.snapshot.pages.filter((p: { content: string }) => p.content === title)).toHaveLength(1);
  await expect(blocks).toHaveCount(before + 1);
  await expect(blocks.last()).toContainText('Одна запись');
});

// Red baseline for TESSERA-RICH-SAVE-BOUNDARY (design D6): the journal day page must be
// titled with the canonical ISO date, while identity keeps resolving by canonical date.
test('journal day page title is the canonical ISO date', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
  const heading = page.getByRole('textbox', { name: 'Название страницы', exact: true });
  // RED at baseline: display is produced with ru-RU long format ("8 октября 2026 г.").
  await expect(heading).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
  const title = await heading.inputValue();
  const uuidForTitle = async () => {
    const snapshot = await readSnapshot(page.request);
    return snapshot.snapshot.pages.find((p: { content: string }) => p.content === title)?.uuid as string | undefined;
  };
  const first = await uuidForTitle();
  expect(first).toBeTruthy();

  // A second opening of the same day resolves to the SAME page node, never a duplicate.
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Away ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.locator('.cal-day.is-today').first().click();
  await expect(heading).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
  expect(await uuidForTitle()).toBe(first);
});

// Companion guard for the delta's second scenario: a journal page created/retitled earlier
// keeps its identity when the day is reopened — the existing page opens unchanged instead of
// a second page for the date being created. Green at baseline by intent (identity has always
// resolved by :journal/date); it protects the presentation fix from regressing resolution.
test('reopening a journal day resolves the existing retitled page without duplicating it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
  const heading = page.getByRole('textbox', { name: 'Название страницы', exact: true });
  await expect(heading).toHaveValue(/\S/);
  const titleBefore = await heading.inputValue();
  const original = await readSnapshot(page.request);
  const uuidBefore = original.snapshot.pages.find((p: { content: string }) => p.content === titleBefore)?.uuid as string;
  expect(uuidBefore).toBeTruthy();

  // Retitle the day page exactly like an operator would.
  await heading.fill('Renamed journal day');
  await heading.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');

  // Leave the page and open the same calendar day again.
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Away ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.locator('.cal-day.is-today').first().click();
  await expect(heading).toHaveValue('Renamed journal day');
  const after = await readSnapshot(page.request);
  const matches = after.snapshot.pages.filter((p: { content: string }) => p.content === 'Renamed journal day');
  expect(matches).toHaveLength(1);
  expect(matches[0].uuid).toBe(uuidBefore);
});

test('calendar navigates between days creating distinct pages', async ({ page }) => {
  await page.goto('/');
  const dayButtons = page.getByRole('button', { name: /Открыть журнал за \d+/ });
  await dayButtons.nth(0).click();
  const heading = page.getByRole('textbox', { name: 'Название страницы', exact: true });
  const first = await heading.inputValue();
  // Step to the next calendar month so a different date is guaranteed.
  await page.getByRole('button', { name: 'Следующий месяц' }).click();
  const other = page.getByRole('button', { name: /Открыть журнал за \d+/ }).first();
  await other.click();
  const second = await heading.inputValue();
  expect(second).not.toBe(first);
  const snapshot = await readSnapshot(page.request);
  const created = snapshot.snapshot.pages.filter((p: { content: string }) => p.content === first || p.content === second);
  expect(created.map((p: { uuid: string }) => p.uuid)).toHaveLength(2);
  expect(new Set(created.map((p: { uuid: string }) => p.uuid)).size).toBe(2);
});
