import { expect, test, type Page } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

// add-block-structure-keys: пять структурных клавиатурных операций прохода редактирования.
// Alt+Shift+Down вставляет блок ниже (первым вложенным у блока с детьми), Alt+Shift+Up — выше,
// обе ставят фокус и каретку на новый блок; Escape в пустом блоке без детей снимает фокус и
// удаляет его (обратимо undo), при открытом меню закрывает только меню, непустой блок не трогает;
// Alt+Shift+Right вкладывает блок последним ребёнком предыдущего сиблинга, Alt+Shift+Left поднимает его
// после бывшего родителя, у границ обе пары — no-op. Раскладконезависимость — по физическим кодам.

interface RowSnapshot { uuid: string; depth: number; text: string }

async function createPageWithBlocks(page: Page, titles: string[]): Promise<void> {
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('tessera.layout.v1'));
  const title = `Структура ${Date.now()}`;
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  for (const text of titles) {
    await page.getByRole('button', { name: '+ Добавить блок' }).click();
    await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
    await page.keyboard.type(text);
    await page.keyboard.press('Control+Enter');
    await awaitSaved(page);
  }
}

async function rows(page: Page): Promise<RowSnapshot[]> {
  return page.evaluate(() => [...document.querySelectorAll('[data-testid="block-row"]')].map(row => ({
    uuid: row.getAttribute('data-uuid') ?? '',
    depth: Number(row.getAttribute('data-depth') ?? '0'),
    text: (row.querySelector('[data-block]')?.textContent ?? '').trim(),
  })));
}

async function focusedIn(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const surface = document.activeElement;
    if (!surface || !(surface instanceof HTMLElement) || !surface.matches('.rich-block[contenteditable="true"]')) return null;
    return surface.closest('[data-testid="block-row"]')?.getAttribute('data-uuid') ?? null;
  });
}

/** Открывает проход редактирования блока с заданным текстом и возвращает его uuid. */
async function openPass(page: Page, text: string): Promise<string> {
  const row = page.locator('[data-testid="block-row"]', { has: page.locator(`[data-block]:has-text("${text}")`) }).first();
  const uuid = await row.getAttribute('data-uuid');
  await row.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  return uuid!;
}

/** Делает блок с заданным текстом ребёнком предыдущего через существующий selection-bar. */
async function nestUnderPrevious(page: Page, text: string): Promise<void> {
  const row = page.locator('[data-testid="block-row"]', { has: page.locator(`[data-block]:has-text("${text}")`) }).first();
  await row.locator('.bullet').click();
  await page.locator('.selection-bar button', { hasText: 'Вложить' }).click();
  await page.locator('.selection-bar button', { hasText: '×' }).click();
  await awaitSaved(page);
}

test('structure keys: Alt+Shift+Down creates the next sibling below and takes focus', async ({ page }) => {
  await createPageWithBlocks(page, ['Альфа', 'Бета']);
  const before = await rows(page);
  await openPass(page, 'Альфа');

  await page.keyboard.press('Alt+Shift+ArrowDown');
  // Команда едет через очередь задач приложения: структура читается поллингом, а не одним
  // мгновенным снимком — редактор предыдущего прохода ещё видим, пока ответ не вернулся.
  await expect.poll(async () => (await rows(page)).length, 'вставился ровно один блок').toBe(before.length + 1);
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();

  const after = await rows(page);
  expect(after[0]!.uuid, 'редактируемый блок остался первым').toBe(before[0]!.uuid);
  expect(after[1]!.uuid, 'новый блок стоит между Альфой и Бетой').not.toBe(before[0]!.uuid);
  expect(after[1]!.uuid).not.toBe(before[1]!.uuid);
  expect(after[1]!.depth, 'новый блок — сиблинг того же уровня').toBe(before[0]!.depth);
  expect(after[1]!.text, 'новый блок пуст').toBe('');
  expect(after[2]!.uuid, 'Бета отодвинулась вниз').toBe(before[1]!.uuid);
  expect(await focusedIn(page), 'фокус на новом блоке').toBe(after[1]!.uuid);

  const caret = await page.evaluate(() => {
    const selection = document.getSelection();
    return selection && selection.isCollapsed ? selection.focusOffset : null;
  });
  expect(caret, 'каретка в начале нового блока').toBe(0);
});

test('structure keys: Alt+Shift+Down creates a sibling after the complete existing subtree', async ({ page }) => {
  await createPageWithBlocks(page, ['Альфа', 'Гамма']);
  await nestUnderPrevious(page, 'Гамма');
  const before = await rows(page);
  expect(before[1]!.depth, 'подготовка: Гамма вложена в Альфу').toBe(1);
  await openPass(page, 'Альфа');

  await page.keyboard.press('Alt+Shift+ArrowDown');
  await expect.poll(async () => (await rows(page)).length, 'вставился ровно один блок').toBe(before.length + 1);
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();

  const after = await rows(page);
  expect(after[1]!.uuid, 'существующий потомок остаётся в прежней ветке').toBe(before[1]!.uuid);
  expect(after[1]!.depth).toBe(1);
  expect(after[1]!.text).toBe('Гамма');
  expect(after[2]!.uuid, 'новый блок следует после всей ветки').not.toBe(before[0]!.uuid);
  expect(after[2]!.uuid).not.toBe(before[1]!.uuid);
  expect(after[2]!.depth).toBe(0);
  expect(after[2]!.text, 'новый блок пуст').toBe('');
  expect(await focusedIn(page), 'фокус на новом блоке').toBe(after[2]!.uuid);
});

test('structure keys: Alt+Shift+Up creates the block above and takes focus', async ({ page }) => {
  await createPageWithBlocks(page, ['Альфа', 'Бета']);
  const before = await rows(page);
  await openPass(page, 'Альфа');

  await page.keyboard.press('Alt+Shift+ArrowUp');
  await expect.poll(async () => (await rows(page)).length, 'вставился ровно один блок').toBe(before.length + 1);
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();

  const after = await rows(page);
  expect(after[0]!.uuid, 'новый блок встал выше Альфы').not.toBe(before[0]!.uuid);
  expect(after[0]!.depth, 'новый блок — сиблинг того же уровня').toBe(0);
  expect(after[0]!.text, 'новый блок пуст').toBe('');
  expect(after[1]!.uuid, 'Альфа отодвинулась вниз').toBe(before[0]!.uuid);
  expect(after[2]!.uuid).toBe(before[1]!.uuid);
  expect(await focusedIn(page), 'фокус на новом блоке').toBe(after[0]!.uuid);
});

test('structure keys: a collapsed parent stays collapsed while its new sibling is visible', async ({ page }) => {
  await createPageWithBlocks(page, ['Альфа', 'Гамма']);
  await nestUnderPrevious(page, 'Гамма');
  const parentRow = page.locator('[data-testid="block-row"]', { has: page.locator('[data-block]:has-text("Альфа")') }).first();
  await parentRow.locator('.fold').click();
  await expect(page.locator('.child-count'), 'подготовка: дети свёрнуты за счётчиком').toBeVisible();
  await openPass(page, 'Альфа');

  await page.keyboard.press('Alt+Shift+ArrowDown');
  await expect.poll(async () => (await rows(page)).length, 'видны родитель и новый сосед').toBe(2);
  await expect(page.locator('.child-count'), 'потомки остаются свёрнутыми').toHaveCount(1);

  const after = await rows(page);
  expect(after[1]!.depth).toBe(0);
  expect(after[1]!.text, 'новый блок пуст').toBe('');
  await parentRow.locator('.fold').click();
  const expanded = await rows(page);
  expect(expanded[1]!.text).toBe('Гамма');
  expect(expanded[1]!.depth).toBe(1);
  expect(expanded[2]!.uuid).toBe(after[1]!.uuid);
});

test('structure keys: the insertion keys ignore the character layer', async ({ page }) => {
  await createPageWithBlocks(page, ['Альфа']);
  await openPass(page, 'Альфа');

  // Русская раскладка: та же физическая клавиша производит другой символ; совпадение идёт по
  // физическому коду ArrowDown, как у закреплённого Ctrl+Shift+P по KeyP.
  await page.evaluate(() => {
    const surface = document.querySelector('.rich-block[contenteditable="true"]');
    if (!surface) throw new Error('нет редактируемой поверхности');
    surface.dispatchEvent(new KeyboardEvent('keydown', { key: 'Стрелка вниз', code: 'ArrowDown', altKey: true, shiftKey: true, bubbles: true, cancelable: true }));
  });
  await expect.poll(async () => (await rows(page)).length, 'вставка произошла и по физическому коду').toBe(2);
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();

  const after = await rows(page);
  expect(after[1]!.text, 'новый блок пуст').toBe('');
  expect(await focusedIn(page), 'фокус на новом блоке').toBe(after[1]!.uuid);
});

test('structure keys: Escape removes an empty childless block and one undo restores it', async ({ page }) => {
  await createPageWithBlocks(page, []);
  await page.getByRole('button', { name: '+ Добавить блок' }).click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  expect(await rows(page), 'подготовка: один пустой блок').toHaveLength(1);

  await page.keyboard.press('Escape');
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход завершён, фокус снят').toHaveCount(0);
  await expect.poll(() => rows(page), 'пустой блок удалён со страницы').toHaveLength(0);

  await page.locator('.toolbar button[title="Ctrl+Z"]').click();
  await expect.poll(() => rows(page), 'одно undo вернуло блок').toHaveLength(1);
});

test('structure keys: Escape keeps an emptied block that still has children', async ({ page }) => {
  await createPageWithBlocks(page, ['Альфа', 'Гамма']);
  await nestUnderPrevious(page, 'Гамма');
  const before = await rows(page);
  await openPass(page, 'Альфа');
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Delete');

  await page.keyboard.press('Escape');
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход завершён').toHaveCount(0);

  const after = await rows(page);
  expect(after, 'блок с детьми не удаляется').toHaveLength(before.length);
  expect(after.find(entry => entry.uuid === before[0]!.uuid), 'Альфа осталась на странице').toBeTruthy();
  expect(after.find(entry => entry.text === 'Гамма'), 'Гамма не тронута').toBeTruthy();
});

test('structure keys: Escape with the shown menu closes only the menu', async ({ page }) => {
  await createPageWithBlocks(page, []);
  await page.getByRole('button', { name: '+ Добавить блок' }).click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  await page.keyboard.press('Escape');
  await expect(page.locator('.rich-toolbar'), 'Escape при открытой МР закрывает только меню').toHaveCount(0);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход продолжается даже на пустом блоке').toHaveCount(1);
  await expect.poll(() => rows(page), 'блок не удалён').toHaveLength(1);
});

test('structure keys: Escape leaves a non-empty block intact', async ({ page }) => {
  await createPageWithBlocks(page, ['Альфа', 'Бета']);
  const before = await rows(page);
  await openPass(page, 'Альфа');

  await page.keyboard.press('Escape');

  const after = await rows(page);
  expect(after, 'структура страницы не изменилась').toEqual(before);
  expect(after.find(entry => entry.text === 'Альфа')?.text, 'содержание блока сохранено').toBe('Альфа');
});

test('structure keys: Alt+Shift+Right nests the block under its previous sibling and keeps the surface', async ({ page }) => {
  await createPageWithBlocks(page, ['Альфа', 'Бета']);
  await openPass(page, 'Бета');
  await page.keyboard.press('End');
  const caretBefore = await page.evaluate(() => {
    const selection = document.getSelection();
    return selection ? { offset: selection.focusOffset, text: selection.focusNode?.textContent ?? '' } : null;
  });
  await page.evaluate(() => {
    const surface = document.querySelector('.rich-block[contenteditable="true"]') as HTMLElement | null;
    if (!surface) throw new Error('нет редактируемой поверхности');
    (surface as unknown as Record<string, unknown>).__surfacePin = 42;
  });

  await page.keyboard.press('Alt+Shift+ArrowRight');
  await expect.poll(async () => (await rows(page))[1]!.depth, 'Бета стала ребёнком предыдущего сиблинга').toBe(1);
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();

  const after = await rows(page);
  expect(after[0]!.text).toBe('Альфа');
  expect(after[1]!.text).toBe('Бета');
  expect(await focusedIn(page), 'проход остаётся на перемещённом блоке').toBe(after[1]!.uuid);
  const pin = await page.evaluate(() => {
    const surface = document.querySelector('.rich-block[contenteditable="true"]') as unknown as Record<string, unknown> | null;
    return surface?.__surfacePin ?? null;
  });
  expect(pin, 'поверхность редактирования не пересоздавалась — каретка жива').toBe(42);
  const caretAfter = await page.evaluate(() => {
    const selection = document.getSelection();
    return selection ? { offset: selection.focusOffset, text: selection.focusNode?.textContent ?? '' } : null;
  });
  expect(caretAfter, 'каретка не сдвинулась').toEqual(caretBefore);
});

test('structure keys: Alt+Shift+Left raises the block after its former parent', async ({ page }) => {
  await createPageWithBlocks(page, ['Альфа', 'Бета', 'Дельта']);
  await nestUnderPrevious(page, 'Бета');
  const before = await rows(page);
  expect(before[1]!.depth, 'подготовка: Бета вложена в Альфу').toBe(1);
  await openPass(page, 'Бета');

  await page.keyboard.press('Alt+Shift+ArrowLeft');
  await expect.poll(async () => (await rows(page))[1]!.depth, 'Бета вышла на верхний уровень сразу после бывшего родителя').toBe(0);
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();

  const after = await rows(page);
  expect(after.map(entry => entry.uuid), 'порядок и состав не изменились').toEqual(before.map(entry => entry.uuid));
  expect(after[2]!.depth, 'Дельта осталась на верхнем уровне после Беты').toBe(0);
  expect(await focusedIn(page), 'проход остаётся на перемещённом блоке').toBe(after[1]!.uuid);
});

test('structure keys: Alt+Shift+Right on the block without a previous sibling changes nothing', async ({ page }) => {
  await createPageWithBlocks(page, ['Альфа', 'Бета']);
  const before = await rows(page);
  await openPass(page, 'Альфа');

  await page.keyboard.press('Alt+Shift+ArrowRight');
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход не прерван').toBeVisible();

  const after = await rows(page);
  expect(after, 'дерево блока не изменилось').toEqual(before);
  expect(await focusedIn(page), 'проход остаётся на блоке').toBe(before[0]!.uuid);
});

test('structure keys: Alt+Shift+Left on a top-level block changes nothing', async ({ page }) => {
  await createPageWithBlocks(page, ['Альфа', 'Бета']);
  const before = await rows(page);
  await openPass(page, 'Бета');

  await page.keyboard.press('Alt+Shift+ArrowLeft');
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход не прерван').toBeVisible();

  const after = await rows(page);
  expect(after, 'дерево блока не изменилось').toEqual(before);
  expect(await focusedIn(page), 'проход остаётся на блоке').toBe(before[1]!.uuid);
});
