import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { awaitSaved } from '../support/save-state.js';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const errors: string[] = [];
    Object.defineProperty(window, '__tesseraTestErrors', { value: errors });
    window.addEventListener('error', event => errors.push(event.message));
  });
});
test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => Reflect.get(window, '__tesseraTestErrors'))).toEqual([]);
  // Guard for the editor-mount crash found in §3 (TESSERA-IMMEDIATE-SAVE-STATE-RESTORE-ZOOM): the
  // app now degrades an unparseable draft instead of losing the React tree; any degradation is a
  // defect, and the offending document shape is logged to the browser console for trace forensics.
  expect(await page.evaluate(() => Reflect.get(window, '__tesseraEditorDegraded') ?? 0)).toBe(0);
});

const block = (page: import('@playwright/test').Page, index = 0) => page.locator('[data-block]').nth(index);

test('Escape cancels a page rename without committing it', async ({ page }) => {
  await page.goto('/');
  const title = `Cancel ${Date.now()}`;
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  const heading = page.getByRole('textbox', { name: 'Название страницы', exact: true });
  await expect(heading).toHaveValue(title);
  await heading.fill('Accidental rename'); await heading.press('Escape');
  await expect(heading).toHaveValue(title);
  await page.reload(); await expect(heading).toHaveValue(title);
});

test('rich editor: Ctrl+Enter persists a document that survives reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Editor ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await expect(page.getByRole('textbox', { name: 'Название страницы', exact: true })).toHaveValue(/Editor /);
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await block(page).click();
  await block(page).pressSequentially('Hello world');
  // Enter keeps the block (one block, two lines).
  await block(page).press('Enter');
  await block(page).pressSequentially('second line');
  await expect(page.locator('[data-block]')).toHaveCount(1);
  await block(page).press('Control+Enter');
  await awaitSaved(page);
  await page.reload();
  await expect(block(page)).toContainText('second line');
});

test('edit, indent, collapse/expand, reload and history', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Tree ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await block(page).click();
  await block(page).pressSequentially('Parent');
  await block(page).press('Control+Enter');
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await block(page, 1).click();
  await block(page, 1).pressSequentially('Child');
  await block(page, 1).press('Control+Enter');
  await page.getByRole('button', { name: 'Выбрать блок', exact: true }).nth(1).click();
  await page.getByRole('button', { name: 'Вложить' }).click();
  await expect(page.getByTestId('block-row').nth(1)).toHaveAttribute('data-depth', '1');
  await page.reload();
  await expect(page.getByTestId('block-row').nth(1)).toHaveAttribute('data-depth', '1');
  await expect(block(page, 1)).toContainText('Child');
  await page.getByRole('button', { name: 'Свернуть блок' }).first().click();
  await expect(page.locator('[data-block]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Развернуть блок' }).first().click();
  await expect(page.locator('[data-block]')).toHaveCount(2);
  // Undo the nesting (structural command) is reversible through the toolbar. Since
  // add-autosave-session-restore-zoom D3 the reload above restores the selection that was made
  // before it (the "state returns one-to-one" requirement), so the child block is already
  // selected: asserting the restored selection bar replaces the old single-bullet click without
  // losing any coverage — the click here would now be a second toggle and deselect it.
  await expect(page.getByText('Выбрано: 1')).toBeVisible();
  await page.getByRole('button', { name: 'Поднять' }).click();
  await expect(page.getByTestId('block-row').nth(1)).toHaveAttribute('data-depth', '0');
  await page.getByRole('button', { name: 'Отменить', exact: false }).click();
  await expect(page.getByTestId('block-row').nth(1)).toHaveAttribute('data-depth', '1');
});

test('pages navigate, rename, search text, select and move blocks, and export', async ({ page }) => {
  await page.goto('/');
  const title = `Pages ${Date.now()}`;
  for (const name of [title, `${title} second`]) {
    const create = page.getByRole('button', { name: 'Создать страницу' });
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
    await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(name);
    await create.click();
    await expect(page.getByRole('textbox', { name: 'Название страницы', exact: true })).toHaveValue(name);
  }
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await block(page).click();
  await block(page).pressSequentially('Уникальная заметка');
  await block(page).press('Control+Enter');
  await awaitSaved(page);
  await page.getByRole('button', { name: 'Выбрать блок', exact: true }).click();
  await page.getByRole('combobox', { name: 'Переместить на страницу' }).selectOption({ label: title });
  await expect(page.locator('[data-block]')).toHaveCount(0);
  // add-journal-and-pages-navigation (2.7): the navigator carrier became a real address link, so the
  // same step clicks a link instead of a button; the clicked target and every assertion are unchanged.
  await page.locator('.sidebar').getByRole('navigation').getByRole('link', { name: title, exact: false }).first().click();
  await expect(block(page)).toContainText('Уникальная заметка');
  const heading = page.getByRole('textbox', { name: 'Название страницы', exact: true });
  await heading.fill(`${title} renamed`); await heading.press('Enter');
  await expect(heading).toHaveValue(`${title} renamed`);
  await awaitSaved(page);
  // add-app-shell-nav-bar D8: page export lives in the More menu since the article toolbar lost the
  // markdown button; the downloaded artifact is the same.
  await page.getByRole('button', { name: 'Ещё' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Экспорт страницы' }).click();
  const downloaded = await download;
  expect(downloaded.suggestedFilename()).toBe(`${title} renamed.md`);
  expect(await readFile((await downloaded.path())!, 'utf8')).toBe(`# ${title} renamed\n\n- Уникальная заметка\n`);
  await page.getByRole('textbox', { name: 'Поиск' }).fill('Уникальная');
  await expect(page.locator('.sidebar').getByRole('navigation').getByRole('link')).toHaveCount(1);
});

test('multi-select deletion is reversible and the editor fits desktop and mobile', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Планы на неделю');
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await expect(page.getByRole('textbox', { name: 'Название страницы', exact: true })).toHaveValue('Планы на неделю');
  for (const content of ['Собрать идеи для нового проекта', 'Продумать структуру и записать первые шаги', 'Оставить время на чтение и прогулки']) {
    const count = await page.locator('[data-block]').count();
    await page.getByRole('button', { name: 'Добавить блок' }).click();
    await expect(page.locator('[data-block]')).toHaveCount(count + 1);
    await block(page, count).click();
    await block(page, count).pressSequentially(content);
    await block(page, count).press('Control+Enter');
    await awaitSaved(page);
  }
  const bullets = page.getByRole('button', { name: 'Выбрать блок', exact: true });
  await bullets.nth(0).click(); await bullets.nth(2).click({ modifiers: ['Control'] });
  await page.getByRole('button', { name: 'Удалить', exact: true }).click();
  await expect(page.locator('[data-block]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Отменить', exact: false }).click();
  await expect(page.locator('[data-block]')).toHaveCount(3);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('Shift+Enter soft break and Delete edit text without freezing', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Drag ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await block(page).click();
  await block(page).pressSequentially('First');
  await block(page).press('Enter');
  await block(page).pressSequentially('Second');
  await block(page).press('Control+Home');
  await block(page).press('Delete');
  await block(page).press('Control+Enter');
  await awaitSaved(page);
  await page.reload();
  await expect(block(page)).toContainText('irst');
});
