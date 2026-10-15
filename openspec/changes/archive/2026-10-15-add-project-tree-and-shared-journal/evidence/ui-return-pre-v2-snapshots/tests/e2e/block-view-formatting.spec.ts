import { expect, test, type Page } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

// Red baseline for refine-zoom-and-journal-pages (tasks 1.5).
//
// Pinned contract: a block outside the editing pass renders its canonical rich document with the
// SAME visual vocabulary the open editor uses — bold stays bold (computed font-weight >= 600),
// italic stays italic, an H1 stays a heading element, hard breaks keep their lines — and markup
// typed into a block remains inert text. Today the read-only surface is a plain-text projection, so
// every assertion below fails on the missing formatting.

async function openEditor(page: Page, title: string) {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await page.getByRole('textbox', { name: 'Текст блока' }).click();
  const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  await expect(editor).toHaveCount(1);
  await expect(editor).toBeFocused();
  return editor;
}

async function commitAndReadSurface(page: Page): Promise<ReturnType<Page['locator']>> {
  await page.keyboard.press('Control+Enter');
  await awaitSaved(page);
  return page.locator('.rich-readonly').first();
}

test('полужирное начертание живёт после ухода из блока', async ({ page }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page, `Формат Ж ${Date.now()}`);
  // add-editor-menu: панель форматирования теперь скрыта по умолчанию — раскрываем её шорткатом.
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-block-wrap .rich-toolbar')).toHaveCount(1);
  await page.getByRole('button', { name: 'Жирный' }).click();
  await editor.pressSequentially('жирный фрагмент');
  await page.getByRole('button', { name: 'Жирный' }).click();
  await editor.pressSequentially(' хвост');

  const surface = await commitAndReadSurface(page);
  await expect(surface).toContainText('жирный фрагмент хвост');
  const weight = await surface.evaluate((el: HTMLElement) => {
    const strong = el.querySelector('strong') ?? el.querySelector('[style*="font-weight"]');
    if (!strong) return null;
    return Number(getComputedStyle(strong).fontWeight);
  });
  expect(weight, 'прочитанный блок показывает полужирное начертание').not.toBeNull();
  expect(weight ?? 0).toBeGreaterThanOrEqual(600);
});

test('курсив живёт после ухода из блока', async ({ page }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page, `Формат К ${Date.now()}`);
  // add-editor-menu: панель форматирования теперь скрыта по умолчанию — раскрываем её шорткатом.
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-block-wrap .rich-toolbar')).toHaveCount(1);
  await page.getByRole('button', { name: 'Курсив' }).click();
  await editor.pressSequentially('наклонный');

  const surface = await commitAndReadSurface(page);
  await expect(surface).toContainText('наклонный');
  const style = await surface.evaluate((el: HTMLElement) => {
    const em = el.querySelector('em') ?? el.querySelector('i');
    if (!em) return null;
    return getComputedStyle(em).fontStyle;
  });
  expect(style, 'прочитанный блок показывает курсив').toBe('italic');
});

test('заголовок остаётся заголовком в прочитанном блоке', async ({ page }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page, `Формат H1 ${Date.now()}`);
  // add-editor-menu: панель форматирования теперь скрыта по умолчанию — раскрываем её шорткатом.
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-block-wrap .rich-toolbar')).toHaveCount(1);
  await page.getByRole('button', { name: 'Заголовок 1' }).click();
  await editor.pressSequentially('Большой заголовок');

  const surface = await commitAndReadSurface(page);
  await expect(surface.locator('h1')).toHaveText('Большой заголовок');
});

test('мягкий перенос сохраняет строки в прочитанном блоке', async ({ page }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page, `Формат Строки ${Date.now()}`);
  await editor.pressSequentially('строка один');
  await editor.press('Enter');
  await editor.pressSequentially('строка два');

  const surface = await commitAndReadSurface(page);
  await expect(surface).toContainText('строка один');
  await expect(surface).toContainText('строка два');
  // Контракт разделения строк стоит наравне с interior-edit/caret-stability: прочитанный блок
  // хранит `\n` текстом (их разрушает любая перестройка в ProseMirror-структуру) и показывает
  // разрыв визуально — тем же pre-wrap словарём, что и открытый редактор.
  const layout = await surface.evaluate((el: HTMLElement) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return {
      newline: (el.textContent ?? '').includes('\n'),
      lines: Array.from(range.getClientRects()).filter(rect => rect.height > 0).length,
    };
  });
  expect(layout.newline, 'прочитанный блок хранит перевод строки между строками').toBe(true);
  expect(layout.lines, 'перевод строки остаётся видимым разрывом строк').toBeGreaterThanOrEqual(2);
});

test('разметка, введённая в блок, остаётся буквальным текстом', async ({ page }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page, `Формат Инъекция ${Date.now()}`);
  await editor.fill('<b onmouseover="alert(1)">x</b><script>alert(2)</script>');

  const surface = await commitAndReadSurface(page);
  await expect(surface).toContainText('<b onmouseover="alert(1)">x</b>');
  const created = await surface.evaluate((el: HTMLElement) => ({
    boldElements: el.querySelectorAll('b').length,
    scriptElements: el.querySelectorAll('script').length,
    imgElements: el.querySelectorAll('img').length,
  }));
  expect(created.boldElements, 'разметка не становится элементами').toBe(0);
  expect(created.scriptElements).toBe(0);
  expect(created.imgElements).toBe(0);
});
