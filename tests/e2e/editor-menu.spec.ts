import { expect, test, type Page } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

// add-editor-menu: the operator's «Меню редактора» (МР) contract. A viewing block keeps an
// invisible 1px contour and no menu; an editing pass repaints the contour rgb(89, 122, 97) with
// the menu closed by default; Ctrl+Shift+P toggles the menu by physical key position (any
// keyboard layout); the open menu owns the top of the edited block at full width, one line tall,
// pushing the text down instead of covering it; over scrolled content it pins to the visible
// boundary, and the caret is never allowed to rest beneath it.

const SAGE = 'rgb(89, 122, 97)';
const BACKGROUND = 'rgb(250, 251, 248)';

async function createBlockWithLines(page: Page, lines: number): Promise<void> {
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('tessera.layout.v1'));
  const title = `Меню ${Date.now()}`;
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: '+ Добавить блок' }).click();
  // The new block starts its editing pass; typing must begin only once the editable surface
  // actually owns the focus, otherwise the keystrokes leak into the page-title field.
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  for (let i = 0; i < lines; i++) {
    await page.keyboard.type(`Строка меню ${i}`);
    await page.keyboard.press('Enter');
  }
  await page.keyboard.press('Control+Enter');
  await awaitSaved(page);
}

interface Box { x: number; y: number; width: number; height: number; top: number; bottom: number }

async function rectOf(page: Page, selector: string): Promise<Box> {
  return page.evaluate(selectorText => {
    const node = document.querySelector(selectorText);
    if (!node) throw new Error(`нет узла ${selectorText}`);
    const r = node.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, bottom: r.bottom };
  }, selector);
}

test('editor menu: a viewing block shows no menu and keeps an invisible 1px contour', async ({ page }) => {
  await createBlockWithLines(page, 3);
  await expect(page.locator('[data-block]').first()).toBeVisible();

  // МР exists only inside an editing pass.
  expect(await page.locator('.rich-toolbar').count(), 'в режиме просмотра МР не рендерится').toBe(0);

  const contour = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('[data-block].rich-readonly')!);
    return { width: cs.outlineWidth, style: cs.outlineStyle, color: cs.outlineColor };
  });
  expect(contour.width, 'контур блока в просмотре ровно 1px').toBe('1px');
  expect(contour.color, 'контур блока в просмотре окрашен фоном страницы').toBe(BACKGROUND);
});

test('editor menu: entering a block repaints its contour sage and keeps the menu closed', async ({ page }) => {
  await createBlockWithLines(page, 3);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();

  const contour = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('.rich-block[contenteditable="true"]')!);
    return { width: cs.outlineWidth, color: cs.outlineColor };
  });
  expect(contour.width, 'контур остаётся 1px в редактировании').toBe('1px');
  expect(contour.color, 'контур редактируемого блока rgb(89, 122, 97)').toBe(SAGE);

  expect(await page.locator('.rich-toolbar').count(), 'при входе в блок МР скрыто по умолчанию').toBe(0);
});

test('editor menu: Ctrl+Shift+P toggles the menu regardless of the character layer', async ({ page }) => {
  await createBlockWithLines(page, 5);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();

  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar'), 'первое нажатие показывает МР').toHaveCount(1);
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar'), 'второе нажатие скрывает МР').toHaveCount(0);

  // Russian layout: the same physical key produces «З», the shortcut must still land because the
  // match goes through the event's physical code, not through the produced character.
  await page.evaluate(() => {
    const surface = document.querySelector('.rich-block[contenteditable="true"]');
    if (!surface) throw new Error('нет редактируемой поверхности');
    surface.dispatchEvent(new KeyboardEvent('keydown', { key: 'З', code: 'KeyP', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
  });
  await expect(page.locator('.rich-toolbar'), '«З»+Ctrl+Shift с кодом KeyP тоже показывает МР').toHaveCount(1);
});

test('editor menu: the open menu spans the block at one line height above the first line', async ({ page }) => {
  await createBlockWithLines(page, 5);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  const menu = await rectOf(page, '.rich-toolbar');
  const surfaceBox = await rectOf(page, '.rich-block[contenteditable="true"]');
  const geometry = await page.evaluate(() => {
    const surface = document.querySelector('.rich-block[contenteditable="true"]')!;
    return { lineHeight: parseFloat(getComputedStyle(surface).lineHeight) };
  });
  expect(Math.abs(menu.width - surfaceBox.width), 'МР во всю ширину блока').toBeLessThanOrEqual(1);
  expect(Math.abs(menu.height - geometry.lineHeight), 'высота МР равна высоте одной строки блока').toBeLessThanOrEqual(1);
  expect(Math.abs(menu.bottom - surfaceBox.top), 'МР сидит непосредственно над первой строкой').toBeLessThanOrEqual(1);
});

test('editor menu: showing the menu pushes the first line down by the menu height', async ({ page }) => {
  await createBlockWithLines(page, 5);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();

  const firstLineTop = () => page.evaluate(() =>
    (document.querySelector('.rich-block[contenteditable="true"] > p') as HTMLElement).getBoundingClientRect().top);

  await expect(page.locator('.rich-toolbar')).toHaveCount(0);
  const before = await firstLineTop();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);
  const menu = await rectOf(page, '.rich-toolbar');
  const pushed = await firstLineTop();
  expect(pushed - before, 'первая строка смещена вниз ровно на высоту МР').toBeCloseTo(menu.height, 0);
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(0);
  expect(await firstLineTop(), 'скрытие МР возвращает строку на место').toBeCloseTo(before, 0);
});

test('editor menu: the menu pins to the visible boundary over scrolled content', async ({ page }) => {
  await createBlockWithLines(page, 34);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  await page.evaluate(() => { (document.querySelector('main') as HTMLElement).scrollTop = 420; });
  await page.waitForTimeout(120);

  const menu = await rectOf(page, '.rich-toolbar');
  const pane = await page.evaluate(() => {
    const main = document.querySelector('main') as HTMLElement;
    return { top: main.getBoundingClientRect().top, scrollTop: main.scrollTop };
  });
  expect(pane.scrollTop, 'подготовка: контент уехал за верхнюю границу').toBeGreaterThan(0);
  expect(Math.abs(menu.top - pane.top), 'МР прибит к границе видимости панели').toBeLessThanOrEqual(1);
  expect(menu.bottom, 'МР остаётся видим целиком').toBeGreaterThan(0);
});

test('editor menu: the caret never rests beneath the pinned menu', async ({ page }) => {
  await createBlockWithLines(page, 34);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);
  await page.evaluate(() => { (document.querySelector('main') as HTMLElement).scrollTop = 420; });
  await page.waitForTimeout(120);

  // Walk the caret from the end of the block upward across the pinned menu's zone; after every
  // step the caret's line must remain entirely below the menu's bottom edge.
  await page.keyboard.press('Control+End');
  await page.waitForTimeout(80);
  const caretVsMenu = () => page.evaluate(() => {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) throw new Error('нет выделения');
    const caret = selection.getRangeAt(0).getBoundingClientRect();
    const menu = document.querySelector('.rich-toolbar')!.getBoundingClientRect();
    return { caretTop: caret.top, menuBottom: menu.bottom, scrollTop: (document.querySelector('main') as HTMLElement).scrollTop };
  });

  let lowestScroll = -1;
  for (let step = 0; step < 40; step++) {
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(60);
    const state = await caretVsMenu();
    expect(state.caretTop, 'каретка не заходит под МР').toBeGreaterThanOrEqual(state.menuBottom - 1);
    lowestScroll = lowestScroll < 0 ? state.scrollTop : Math.max(lowestScroll, state.scrollTop);
  }
  const finalScroll = await page.evaluate(() => (document.querySelector('main') as HTMLElement).scrollTop);
  expect(finalScroll, 'текст под МР доскроллирован, чтобы каретка осталась видимой').toBeLessThan(lowestScroll);
});

// Menu-lifetime pins (operator defect report 2026-10-11): the menu lives only inside the editing
// pass. Clicking an outside element ends the pass — menu gone, block back to view colors; any
// later entry into a pass starts with the menu closed, even a re-entry into the very block that
// was left with the menu shown; and pressing the menu's own buttons must not end the pass.
test('editor menu: clicking another element closes the menu and ends the pass', async ({ page }) => {
  await createBlockWithLines(page, 5);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  await page.getByRole('textbox', { name: 'Поиск' }).click();
  await expect(page.locator('.rich-toolbar'), 'клик на другой элемент убирает МР').toHaveCount(0);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход редактирования завершён').toHaveCount(0);

  const contour = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('[data-block].rich-readonly')!);
    return { width: cs.outlineWidth, color: cs.outlineColor };
  });
  expect(contour.width, 'контур снова ровно 1px').toBe('1px');
  expect(contour.color, 'контур снова окрашен фоном страницы').toBe(BACKGROUND);
});

test('editor menu: re-entering the same block starts with the menu closed', async ({ page }) => {
  await createBlockWithLines(page, 3);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  await page.getByRole('textbox', { name: 'Поиск' }).click();
  await expect(page.locator('.rich-toolbar')).toHaveCount(0);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await expect(page.locator('.rich-toolbar'), 'повторный вход в тот же блок начинается с закрытой МР').toHaveCount(0);
});

test('editor menu: using the menu buttons does not end the pass', async ({ page }) => {
  await createBlockWithLines(page, 3);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  await page.locator('.rich-toolbar button[aria-label="Жирный"]').click();
  await expect(page.locator('.rich-toolbar'), 'нажатие кнопки МР не завершает проход').toHaveCount(1);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'блок остаётся в режиме редактирования').toHaveCount(1);
});

// Integral-element pins (operator directive 2026-10-11): the shown menu becomes the first
// internal row of the edited block — one contour wraps menu and text (surface paints none), the
// menu's top corners carry exactly the block's radius, the menu never leaves the block's border
// box (so the outline around it stays fully visible), pressing the row itself never steals focus
// from the surface, and Escape closes only the menu while the pass continues.
test('editor menu: the shown menu is an integral element of the edited block', async ({ page }) => {
  await createBlockWithLines(page, 5);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  const state = await page.evaluate(() => {
    const wrap = document.querySelector('.rich-block-wrap.rich-block-wrap--menu');
    const surface = document.querySelector('.rich-block[contenteditable="true"]');
    const menu = document.querySelector('.rich-toolbar');
    if (!wrap || !surface || !menu) return null;
    const w = wrap.getBoundingClientRect(), m = menu.getBoundingClientRect();
    const style = (el: Element) => getComputedStyle(el);
    return {
      wrapOutlineWidth: style(wrap).outlineWidth,
      wrapOutlineColor: style(wrap).outlineColor,
      surfaceOutlineColor: style(surface).outlineColor,
      menuTopLeftRadius: parseFloat(style(menu).borderTopLeftRadius),
      menuTopRightRadius: parseFloat(style(menu).borderTopRightRadius),
      blockBottomRightRadius: parseFloat(style(surface).borderBottomRightRadius),
      inside: {
        top: m.top >= w.top - 0.5,
        left: m.left >= w.left - 0.5,
        right: m.right <= w.right + 0.5,
        bottom: m.bottom <= w.bottom + 0.5,
      },
    };
  });
  expect(state, 'обёртка прохода с МР найдена').not.toBeNull();
  expect(state!.wrapOutlineWidth, 'при открытом МР контур блока несёт обёртка').toBe('1px');
  expect(state!.wrapOutlineColor, 'контур обёртки sage rgb(89, 122, 97)').toBe(SAGE);
  expect(state!.surfaceOutlineColor, 'поверхность не рисует второй контур сквозь блок').toBe(BACKGROUND);
  expect(state!.menuTopLeftRadius, 'левый верхний радиус МР равен радиусу блока').toBe(state!.blockBottomRightRadius);
  expect(state!.menuTopRightRadius, 'правый верхний радиус МР равен радиусу блока').toBe(state!.blockBottomRightRadius);
  expect(state!.inside.top && state!.inside.left && state!.inside.right && state!.inside.bottom, 'МР внутри границы блока по всем сторонам').toBe(true);
});

test('editor menu: pressing the menu row itself keeps the editing pass intact', async ({ page }) => {
  await createBlockWithLines(page, 3);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  // The row's left padding strip — the menu's own background, not one of its buttons.
  await page.locator('.rich-toolbar').click({ position: { x: 2, y: 14 } });
  await expect(page.locator('.rich-toolbar'), 'нажатие фона МР не закрывает меню').toHaveCount(1);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход продолжается').toHaveCount(1);
  const focusOwner = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
  expect(focusOwner, 'фокус остаётся на редактируемой поверхности').toBe('Rich текст блока');
});

test('editor menu: Escape closes only the menu and the pass continues', async ({ page }) => {
  await createBlockWithLines(page, 3);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  await page.keyboard.press('Escape');
  await expect(page.locator('.rich-toolbar'), 'Escape скрывает МР').toHaveCount(0);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход не завершается').toHaveCount(1);
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar'), 'Ctrl+Shift+P снова показывает МР в том же проходе').toHaveCount(1);
});
