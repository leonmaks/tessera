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
