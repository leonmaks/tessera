import { expect, test } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

test('@phase-07 Ctrl+Enter commits and Enter keeps the block', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Split ' + Date.now());
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const blocks = page.locator('[data-block]');
  await blocks.first().click();
  await blocks.first().pressSequentially('Hello world');
  await blocks.first().press('Enter');
  // Plain Enter adds a line inside the same block; the block count must stay 1.
  await expect(blocks).toHaveCount(1);
  // Ctrl+Enter confirms and persists the document.
  await blocks.first().press('Control+Enter');
  await awaitSaved(page);
  await page.reload();
  await expect(blocks.first()).toContainText('Hello world');
});

test('@phase-07 collapse is renderer-local', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Collapse ' + Date.now());
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const blocks = page.locator('[data-block]');
  await blocks.first().click();
  await blocks.first().pressSequentially('Parent');
  await blocks.first().press('Control+Enter');
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await blocks.nth(1).click();
  await blocks.nth(1).pressSequentially('Child');
  await blocks.nth(1).press('Control+Enter');
  await page.getByRole('button', { name: 'Выбрать блок', exact: true }).nth(1).click();
  await page.getByRole('button', { name: 'Вложить' }).click();
  await expect(page.getByTestId('block-row').nth(1)).toHaveAttribute('data-depth', '1');
  const read = async () => (await page.request.post('/local/editor', { data: 'null', headers: { 'Content-Type': 'application/json' } })).json();
  const before = await read();
  await page.getByRole('button', { name: 'Свернуть блок' }).first().click();
  await expect(page.locator('[data-block]')).toHaveCount(1);
  expect((await read()).snapshot).toEqual(before.snapshot);
  await page.getByRole('button', { name: 'Развернуть блок' }).first().click();
});

// add-active-day-marking-and-empty-cleanup (tasks 1.6). Red baseline: выход из пустого листа через
// активацию другого блока обязан усадить его так же, как Ctrl+Enter (D2), а фоновый autosave стёртого
// черновика при открытой правке — НЕ трогать блок (режим keep). Первый тест сегодня краснеет, потому
// что settle-команды нет; второй — охранная граница, она обязана остаться зелёной и после реализации.
const readSnapshot = async (page: import('@playwright/test').Page) =>
  (await page.request.post('/local/editor', { data: 'null', headers: { 'Content-Type': 'application/json' } })).json() as Promise<{
    snapshot: { pages: { uuid: string; content: string }[]; blocks: { uuid: string; page: string; content: string }[] };
  }>;

const contentsOf = async (page: import('@playwright/test').Page, title: string) => {
  const state = await readSnapshot(page);
  const pageUuid = state.snapshot.pages.find((entry) => entry.content === title)?.uuid ?? '';
  return state.snapshot.blocks.filter((block) => block.page === pageUuid).map((block) => block.content).sort();
};

test('leaving an emptied leaf by activating another block settles it like Ctrl+Enter', async ({ page }) => {
  test.setTimeout(180_000);
  const title = `SettleOnActivate ${Date.now()}`;
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const witness = page.locator('[data-block]').first();
  await witness.click();
  await witness.pressSequentially('Оставленная строка');
  await witness.press('Control+Enter');
  await awaitSaved(page);

  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const second = page.getByRole('textbox', { name: 'Rich текст блока' });
  await expect(second).toBeFocused();
  await second.pressSequentially('Временная строка');
  await second.press('Control+A');
  await second.press('Backspace');
  await expect(second).toHaveText('');

  // Выход — клик по другому блоку, без Ctrl+Enter.
  await page.locator('[data-block]').first().click();
  await expect(page.getByRole('textbox', { name: 'Rich текст блока' })).toBeFocused();
  await awaitSaved(page);
  await expect.poll(() => contentsOf(page, title), { message: 'пустой лист удалён при уходе активацией' })
    .toEqual(['Оставленная строка']);
});

test('background autosave of an erased draft keeps the block while the edit is open', async ({ page }) => {
  test.setTimeout(180_000);
  const title = `KeepWhileEditing ${Date.now()}`;
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const first = page.locator('[data-block]').first();
  await first.click();
  await first.pressSequentially('Исходная строка');
  await first.press('Control+Enter');
  await awaitSaved(page);

  const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  await expect(editor).toHaveCount(0);
  await page.locator('[data-block]').first().click();
  await expect(editor).toBeFocused();
  await editor.press('Control+A');
  await editor.press('Backspace');
  // Правка ещё открыта: автосейв может записать пустой документ, но удаление листа привязано к уходу.
  // Предусловие: фон забрал стёртый черновик.
  await awaitSaved(page, { timeout: 15_000 });
  await expect(editor, 'пока правка открыта, блок не удаляется').toHaveCount(1);
  await expect(page.locator('[data-block]')).toHaveCount(1);
  expect(await contentsOf(page, title)).toEqual(['']);
});

// TODO(fixme): the rich block editor does not yet render [[wiki-link]] as a clickable
// link; backlink derivation itself is worker-verified by tests/unit/editor-runtime.test.ts
// ("materializes semantic backlinks in the same committed block update"). UI link
// rendering for wiki references in rich blocks is a follow-up.
test.fixme('@phase-07 backlink panel is derived from the worker semantic projection', async ({ page }) => {
  await page.goto('/');
  const suffix = Date.now().toString();
  const create = page.getByRole('button', { name: 'Создать страницу' });
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Architecture ${suffix}`);
  await create.click();
  await expect(page.getByRole('textbox', { name: 'Название страницы', exact: true })).toHaveValue(`Architecture ${suffix}`);
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Notes ${suffix}`);
  await create.click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await page.locator('[data-block]').first().click();
  await page.locator('[data-block]').first().pressSequentially(`See [[Architecture ${suffix}]]`);
  await page.locator('[data-block]').first().press('Control+Enter');
  await page.getByRole('button', { name: 'Выбрать блок', exact: true }).first().click();
  await page.getByRole('button', { name: 'Вложить' }).click();
  await page.getByRole('link', { name: `Architecture ${suffix}` }).click();
  await expect(page.getByRole('region', { name: 'Связанные ссылки' })).toContainText(`See [[Architecture ${suffix}]]`);
});
