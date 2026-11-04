import { expect, test, type Page } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';
import type { EditorCommand, EditorReply } from '@tessera-ts/domain';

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
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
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

interface Box { x: number; y: number; width: number; height: number; top: number; bottom: number; left: number; right: number }

async function expectMenuSurface(menu: import('@playwright/test').Locator): Promise<void> {
  await expect(menu).toHaveCSS('background-color', 'rgb(231, 236, 228)');
  await expect(menu).toHaveCSS('border-bottom-color', 'rgb(220, 228, 215)');
  await expect(menu).toHaveCSS('border-bottom-width', '1px');
  await expect(menu).toHaveCSS('border-bottom-style', 'solid');
  await expect(menu).toHaveCSS('margin-top', '0px');
}

test('MR surface: nested journal menu has a flush sage surface and retains sticky editing', async ({ page }) => {
  await page.goto('/journal/2026-10-14');
  const snapshot = async (): Promise<EditorReply> => {
    const response = await page.request.post('/local/editor', { data: null });
    expect(response.ok()).toBe(true); return await response.json() as EditorReply;
  };
  const send = async (command: EditorCommand): Promise<EditorReply> => {
    const before = await snapshot();
    const response = await page.request.post('/local/editor', { data: { operationId: crypto.randomUUID(), revision: before.snapshot.revision, command } });
    expect(response.ok()).toBe(true); return await response.json() as EditorReply;
  };
  const day = (await send({ kind: 'journal.open', date: '2026-10-14' })).focus!;
  const parent = (await send({ kind: 'block.insert', parent: day, content: 'Родитель МР' })).focus!;
  const paragraphs = Array.from({ length: 40 }, (_, i) => `Строка вложенного блока ${i}`);
  const document = { type: 'doc', schema: 1, content: paragraphs.map(text => ({ type: 'paragraph', content: [{ type: 'text', text }] })) };
  const id = (await send({ kind: 'block.insert', parent, content: paragraphs.join('\n'), document })).focus!;
  await page.reload();
  const row = page.locator(`[data-testid=block-row][data-uuid="${id}"]`);
  await expect(row).toHaveAttribute('data-depth', '1');
  const surface = row.locator('.rich-block'); await surface.click({ position: { x: 40, y: 12 } });
  const editor = row.locator('[contenteditable=true]'); await expect(editor).toBeFocused();
  await editor.evaluate(el => Reflect.set(window, '__mrSurfaceEditor', el));
  const before = await snapshot(); await editor.press('Control+Shift+p');
  const menu = row.getByRole('toolbar'); await expect(menu).toBeVisible(); await expectMenuSurface(menu);
  const wrap = row.locator('.rich-block-wrap--menu');
  const m = (await menu.boundingBox())!, w = (await wrap.boundingBox())!, s = (await surface.boundingBox())!;
  expect(Math.abs(m.y - w.y)).toBeLessThanOrEqual(.5);
  expect(Math.abs(m.width - w.width)).toBeLessThanOrEqual(1);
  expect(m.height).toBeCloseTo(await surface.evaluate(el => parseFloat(getComputedStyle(el).lineHeight)), 0);
  expect(Math.abs(m.y + m.height - s.y)).toBeLessThanOrEqual(1);
  await expect(wrap).toHaveAttribute('data-basic-height-mode', 'auto');
  await page.locator('main').evaluate((el, top) => { el.scrollTop += top - el.getBoundingClientRect().top + 200; }, w.y);
  await expect.poll(async () => (await menu.boundingBox())!.y - (await page.locator('main').boundingBox())!.y).toBeCloseTo(0, 0);
  await expectMenuSurface(menu);
  await page.screenshot({ path: test.info().outputPath('editor-menu-journal-sage.png') });
  await editor.press('Control+End'); await expect(editor).toBeFocused();
  expect(await editor.evaluate(el => Reflect.get(window, '__mrSurfaceEditor') === el)).toBe(true);
  await editor.press('Escape'); await expect(menu).toHaveCount(0); await expect(editor).toBeFocused();
  await expect(wrap).toHaveCount(0);
  expect(await snapshot()).toEqual(before);
});

async function rectOf(page: Page, selector: string): Promise<Box> {
  return page.evaluate(selectorText => {
    const node = document.querySelector(selectorText);
    if (!node) throw new Error(`нет узла ${selectorText}`);
    const r = node.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, bottom: r.bottom, left: r.left, right: r.right };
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
  const wrapBox = await rectOf(page, '.rich-block-wrap--menu');
  const surfaceBox = await rectOf(page, '.rich-block[contenteditable="true"]');
  const geometry = await page.evaluate(() => {
    const surface = document.querySelector('.rich-block[contenteditable="true"]')!;
    return { lineHeight: parseFloat(getComputedStyle(surface).lineHeight) };
  });
  expect(Math.abs(menu.top - wrapBox.top), 'МР начинается у внутренней верхней кромки без зазора').toBeLessThanOrEqual(0.5);
  await expectMenuSurface(page.locator('.rich-toolbar'));
  expect(Math.abs(menu.width - wrapBox.width), 'ширина МР равна ширине блока минус две линии контура').toBeLessThanOrEqual(1);
  expect(Math.abs(menu.left - wrapBox.left), 'левый край МР впритык к внутренней кромке контура').toBeLessThanOrEqual(0.5);
  expect(Math.abs(wrapBox.right - menu.right), 'правый край МР впритык к внутренней кромке контура').toBeLessThanOrEqual(0.5);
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
  const wrapBox = await rectOf(page, '.rich-block-wrap--menu');
  const inset = menu.top - wrapBox.top;
  const pushed = await firstLineTop();
  expect(pushed - before, 'первая строка смещена вниз ровно на высоту МР плюс её отступ от верха блока').toBeCloseTo(menu.height + inset, 0);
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

// Integral-element pins: one contour wraps menu and text (surface paints none).
// The 2026-10-17 product decision removes the obsolete top gap; all four menu corners
// remain square while the ordinary block keeps its 5px radius. The menu starts at the inner top
// and sits flush with the contour's inner side edges (width = block width minus the two contour
// lines, never covering the outline), pressing the row itself never steals focus from the
// surface, and Escape closes only the menu while the pass continues.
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
    const s = surface.getBoundingClientRect();
    const style = (el: Element) => getComputedStyle(el);
    return {
      wrapOutlineWidth: style(wrap).outlineWidth,
      wrapOutlineColor: style(wrap).outlineColor,
      surfaceOutlineStyle: style(surface).outlineStyle,
      surfaceLeftGap: s.left - w.left,
      surfaceRightGap: w.right - s.right,
      surfaceBottomGap: w.bottom - s.bottom,
      menuTopLeftRadius: parseFloat(style(menu).borderTopLeftRadius),
      menuTopRightRadius: parseFloat(style(menu).borderTopRightRadius),
      menuBottomRightRadius: parseFloat(style(menu).borderBottomRightRadius),
      menuBottomLeftRadius: parseFloat(style(menu).borderBottomLeftRadius),
      wrapRadius: parseFloat(style(wrap).borderTopLeftRadius),
      topInset: m.top - w.top,
      leftGap: m.left - w.left,
      rightGap: w.right - m.right,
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
  expect(state!.surfaceOutlineStyle, 'поверхность не рисует собственный контур: перекраска в цвет фона оставила бы её полосу 1px, стирающую шалфейный контур обёртки на совпадающих гранях ниже панели и внизу блока').toBe('none');
  expect(Math.abs(state!.surfaceLeftGap), 'поверхность прилегает к левой грани обёртки — там её контур совпал бы с контуром блока').toBeLessThanOrEqual(0.5);
  expect(Math.abs(state!.surfaceRightGap), 'поверхность прилегает к правой грани обёртки').toBeLessThanOrEqual(0.5);
  expect(Math.abs(state!.surfaceBottomGap), 'поверхность прилегает к нижней грани обёртки').toBeLessThanOrEqual(0.5);
  expect(state!.menuTopLeftRadius, 'верхний левый угол МР квадратный').toBe(0);
  expect(state!.menuTopRightRadius, 'верхний правый угол МР квадратный').toBe(0);
  expect(state!.menuBottomRightRadius, 'нижний правый угол МР квадратный').toBe(0);
  expect(state!.menuBottomLeftRadius, 'нижний левый угол МР квадратный').toBe(0);
  expect(state!.wrapRadius, 'блок при открытой МР сохраняет свой радиус 5px').toBe(5);
  expect(Math.abs(state!.topInset), 'МР начинается у внутренней верхней кромки без зазора').toBeLessThanOrEqual(0.5);
  expect(state!.leftGap, 'левый край МР впритык к внутренней кромке контура').toBeLessThanOrEqual(0.5);
  expect(state!.rightGap, 'правый край МР впритык к внутренней кромке контура').toBeLessThanOrEqual(0.5);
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

test('editor menu: switching to another application leaves the pass, the menu and the contour untouched', async ({ page }) => {
  await createBlockWithLines(page, 3);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  // Реальная деактивация окна — переключение на другое приложение или панель разработчика
  // Electron — доходит до рендерера как focusout с relatedTarget null; та же форма события
  // воспроизведена синтетически (детерминированный пин, как для физической раскладки).
  await page.evaluate(() => {
    const surface = document.querySelector('.rich-block[contenteditable="true"]');
    surface?.dispatchEvent(new FocusEvent('focusout', { relatedTarget: null, bubbles: true }));
  });

  await expect(page.locator('.rich-toolbar'), 'смена приложения не закрывает МР').toHaveCount(1);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход редактирования продолжается').toHaveCount(1);
  const state = await page.evaluate(() => {
    const wrap = document.querySelector('.rich-block-wrap.rich-block-wrap--menu');
    const surface = document.querySelector('.rich-block[contenteditable="true"]');
    return {
      outlineColor: wrap ? getComputedStyle(wrap).outlineColor : '',
      surfaceFocused: document.activeElement === surface,
    };
  });
  expect(state.outlineColor, 'контур блока остаётся шалфейным — фокусные стили без изменений').toBe(SAGE);
  expect(state.surfaceFocused, 'фокус остаётся на редактируемой поверхности').toBe(true);
});

test('editor menu: returning to the application restores focus to the edited block', async ({ page }) => {
  await createBlockWithLines(page, 3);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  // Пока приложение неактивно, фокус мог упасть с поверхности вовсе (activeElement — body):
  // потеря фокуса окна сама по себе проход и МР не трогает.
  await page.evaluate(() => (document.querySelector('.rich-block[contenteditable="true"]') as HTMLElement | null)?.blur());
  await expect(page.locator('.rich-toolbar'), 'деактивация окна не закрывает МР').toHaveCount(1);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход переживает потерю фокуса окна').toHaveCount(1);

  // Возврат в приложение: фокус возвращается на последний логичный элемент, пока он доступен.
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const state = await page.evaluate(() => ({
    owner: document.activeElement?.getAttribute('aria-label') ?? '',
    menuShown: !!document.querySelector('.rich-toolbar'),
  }));
  expect(state.owner, 'фокус восстановлен на редактируемую поверхность').toBe('Rich текст блока');
  expect(state.menuShown, 'МР остаётся показанной после возврата').toBe(true);
});

test('editor menu: switching apps with the menu closed keeps the block contour and background', async ({ page }) => {
  await createBlockWithLines(page, 3);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await expect(page.locator('.rich-toolbar'), 'меню скрыто по умолчанию').toHaveCount(0);

  // Реальная деактивация окна снимает с поверхности живой :focus (синтетический dispatchEvent
  // focusout этого не делает, поэтому пины §8 дефект не ловили) — воспроизводим именно реальную
  // потерю: blur() поверхности, затем blur окна; форма события та же targetless-потеря.
  await page.evaluate(() => {
    (document.querySelector('.rich-block[contenteditable="true"]') as HTMLElement | null)?.blur();
    window.dispatchEvent(new Event('blur'));
  });

  const state = await page.evaluate(() => {
    const surface = document.querySelector('.rich-block[contenteditable="true"]');
    return {
      passAlive: !!surface,
      outlineColor: surface ? getComputedStyle(surface).outlineColor : '',
      backgroundColor: surface ? getComputedStyle(surface).backgroundColor : '',
      held: surface?.hasAttribute('data-focus-held') ?? false,
      rootInactive: document.documentElement.hasAttribute('data-window-inactive'),
    };
  });
  expect(state.passAlive, 'проход редактирования продолжается').toBe(true);
  expect(state.outlineColor, 'контур блока остаётся шалфейным без открытой МР').toBe(SAGE);
  expect(state.backgroundColor, 'фон блока остаётся светлым шалфеем без открытой МР').toBe('rgb(242, 245, 238)');
  expect(state.held, 'поверхность помечена удержанным фокусом').toBe(true);
  expect(state.rootInactive, 'корень помечен переключением приложения').toBe(true);
});

test('editor menu: every focused element holds its styles across a switch and regains focus', async ({ page }) => {
  await createBlockWithLines(page, 2);
  const FOCUS_RING = 'rgb(92, 128, 102)';
  await page.getByRole('textbox', { name: 'Поиск' }).click();
  const before = await page.evaluate(() => ({
    isSearch: document.activeElement?.matches('.search input') ?? false,
    outline: getComputedStyle(document.activeElement as Element).outlineColor,
  }));
  expect(before.isSearch, 'фокус на поле поиска страницы').toBe(true);
  expect(before.outline, 'поле поиска несёт фокусное кольцо').toBe(FOCUS_RING);

  // Та же деактивация: blur поля и blur окна — targetless-потеря без нового элемента внутри.
  await page.evaluate(() => {
    (document.querySelector('.search input') as HTMLElement | null)?.blur();
    window.dispatchEvent(new Event('blur'));
  });
  const away = await page.evaluate(() => {
    const input = document.querySelector('.search input');
    return {
      outline: input ? getComputedStyle(input).outlineColor : '',
      held: input?.hasAttribute('data-focus-held') ?? false,
    };
  });
  expect(away.outline, 'фокусное кольцо поля остаётся нарисованным в другом приложении').toBe(FOCUS_RING);
  expect(away.held, 'поле помечено удержанным фокусом').toBe(true);

  // Возврат в приложение: фокус возвращается полю, пока оно доступно и не перехвачено.
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const returned = await page.evaluate(() => ({
    isSearch: document.activeElement?.matches('.search input') ?? false,
    outline: getComputedStyle(document.activeElement as Element).outlineColor,
  }));
  expect(returned.isSearch, 'фокус возвращён полю поиска').toBe(true);
  expect(returned.outline, 'фокусное кольцо поля действует после возврата').toBe(FOCUS_RING);
});

// Outside-click pass exit (operator directive 2026-10-11, add-block-structure-keys §7): a primary
// click on any non-focusable place inside the application — empty page space included — ends the
// editing pass and returns the block to reading mode through the ordinary commit-loss path; no
// caretless limbo may remain. A window deactivation without a pointer press still changes nothing
// (the held-focus pins above stay authoritative).
async function clickEmptyPageSpace(page: Page): Promise<void> {
  const target = await page.evaluate(() => {
    const main = document.querySelector('main');
    if (!main) throw new Error('нет панели страницы');
    const box = main.getBoundingClientRect();
    const rows = [...document.querySelectorAll('[data-testid="block-row"]')];
    const belowRows = rows.length ? rows[rows.length - 1]!.getBoundingClientRect().bottom : box.top;
    return {
      x: box.left + Math.min(240, box.width / 2),
      y: Math.min(Math.max(belowRows + 24, box.top + 24), box.bottom - 16),
    };
  });
  await page.mouse.click(target.x, target.y);
}

test('editor menu: a click on empty page space ends the pass into reading mode', async ({ page }) => {
  await createBlockWithLines(page, 3);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();

  await clickEmptyPageSpace(page);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'клик вне блока завершает проход').toHaveCount(0);
  await expect(page.locator('.rich-toolbar'), 'меню при этом не показано').toHaveCount(0);
  const state = await page.evaluate(() => {
    const surface = document.querySelector('[data-block].rich-readonly');
    return {
      text: surface?.textContent ?? '',
      contour: surface ? getComputedStyle(surface).outlineColor : '',
    };
  });
  expect(state.text, 'содержание блока сохранено в чтении').toContain('Строка меню 0');
  expect(state.contour, 'блок вернулся к фоновому контуру режима чтения').toBe(BACKGROUND);
});

test('editor menu: a click outside with the shown menu closes the menu together with the pass', async ({ page }) => {
  await createBlockWithLines(page, 3);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  await clickEmptyPageSpace(page);
  await expect(page.locator('.rich-toolbar'), 'МР закрывается вместе с проходом').toHaveCount(0);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход завершён').toHaveCount(0);
  await expect(page.locator('[data-block]').first(), 'блок остаётся на странице в чтении').toBeVisible();
});

test('editor menu: an uncommitted draft survives the outside click', async ({ page }) => {
  await createBlockWithLines(page, 2);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  // Черновик без Ctrl+Enter: строка живёт только в очереди черновиков до выхода из прохода.
  await page.keyboard.press('Control+End');
  await page.keyboard.type('Черновик вне коммита');

  await clickEmptyPageSpace(page);
  await awaitSaved(page);
  const text = await page.evaluate(() => document.querySelector('[data-block].rich-readonly')?.textContent ?? '');
  expect(text, 'нечитанный черновик сохранён выходом по клику и показан в чтении').toContain('Черновик вне коммита');
});

// Pass-switch geometry (operator defect report 2026-10-11, add-block-structure-keys §8): ending a
// pass with the shown menu must never leave a clipped read surface behind — the former block keeps
// the full height of all its lines and no row of any nesting depth paints over another. The
// forensics mechanism (design D6): the imperative panel height leaked onto the reused read-surface
// node; the pins here assert the observable geometry, not the mechanism.
interface RowMetric { uuid: string; depth: number; top: number; bottom: number; height: number; sh: number; ch: number }

async function rowMetrics(page: Page): Promise<RowMetric[]> {
  return page.evaluate(() => [...document.querySelectorAll('[data-testid="block-row"]')].map(row => {
    const r = row.getBoundingClientRect();
    const surface = row.querySelector('.rich-block');
    return {
      uuid: row.getAttribute('data-uuid') ?? '',
      depth: Number(row.getAttribute('data-depth') ?? '-1'),
      top: Math.round(r.top * 10) / 10,
      bottom: Math.round(r.bottom * 10) / 10,
      height: Math.round(r.height * 10) / 10,
      sh: surface ? surface.scrollHeight : 0,
      ch: surface ? surface.clientHeight : 0,
    };
  }));
}

function expectNoOverlapAndNoClipping(metrics: RowMetric[]): void {
  for (const [i, m] of metrics.entries()) {
    expect(m.sh, `ряд#${i}: контент не обрезан коробкой ряда`).toBeLessThanOrEqual(m.ch + 1);
  }
  for (let i = 1; i < metrics.length; i++) {
    expect(metrics[i]!.top, `ряд#${i} начинается не выше низа предыдущего`).toBeGreaterThanOrEqual(metrics[i - 1]!.bottom - 0.5);
  }
}

// Родитель в три строки с двумя вложенными (через стоящие структурные клавиши носителя).
async function createParentWithTwoChildren(page: Page): Promise<void> {
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('tessera.layout.v1'));
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Геометрия ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: '+ Добавить блок' }).click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  for (const line of ['Родитель строка один', 'Родитель строка два', 'Родитель строка три']) {
    await page.keyboard.type(line);
    await page.keyboard.press('Enter');
  }
  await page.keyboard.press('Control+Enter');
  await awaitSaved(page);

  await page.locator('[data-testid="block-row"]').first().locator('.rich-block').click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Alt+Shift+ArrowDown');
  await expect.poll(async () => (await rowMetrics(page)).length, 'первый ребёнок вставлен').toBe(2);
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeFocused();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toHaveText('');
  await page.keyboard.type('Дитя раз');
  await awaitSaved(page);
  await page.keyboard.press('Alt+Shift+ArrowRight');
  // Завершение вложения сигнализирует именно ГЛУБИНА ряда (длина списка не меняется) — полл по
  // длине проскочил бы к следующей клавише до ответа команды.
  await expect.poll(async () => (await rowMetrics(page))[1]?.depth ?? -1, 'Дитя раз вложено в родителя').toBe(1);
  await awaitSaved(page);
  await page.keyboard.press('Alt+Shift+ArrowDown');
  await expect.poll(async () => (await rowMetrics(page)).length, 'второй ребёнок вставлен').toBe(3);
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeFocused();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toHaveText('');
  await page.keyboard.type('Дитя два');
  await page.keyboard.press('Control+Enter');
  await awaitSaved(page);
}

test('editor menu: entering a child from a parent pass with the shown menu keeps the parent full height', async ({ page }) => {
  await createParentWithTwoChildren(page);
  const baseline = await rowMetrics(page);
  expect(baseline).toHaveLength(3);

  await page.locator('[data-testid="block-row"]').first().locator('.rich-block').click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  // Клик мышкой в первого снизу вложенного блока — точный жест оператора.
  const rows = await page.locator('[data-testid="block-row"]');
  const lastBox = await rows.nth(2).boundingBox();
  expect(lastBox).toBeTruthy();
  await page.mouse.click(lastBox!.x + lastBox!.width / 2, lastBox!.y + 8);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход перешёл на ребёнка').toBeVisible();
  await awaitSaved(page);

  const after = await rowMetrics(page);
  expect(after, 'три ряда на месте').toHaveLength(3);
  expect(Math.abs(after[0]!.height - baseline[0]!.height), 'родитель в чтении держит высоту всех своих строк').toBeLessThanOrEqual(2);
  expectNoOverlapAndNoClipping(after);
});

test('editor menu: the outside-click exit with the shown menu keeps the same geometry', async ({ page }) => {
  await createBlockWithLines(page, 4);
  const beforeTop = await page.locator('[data-testid="block-row"]').first().boundingBox();
  expect(beforeTop).toBeTruthy();

  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);

  await clickEmptyPageSpace(page);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход завершён').toHaveCount(0);
  await awaitSaved(page);

  const after = await rowMetrics(page);
  expect(after, 'ряд многострочного блока остался').toHaveLength(1);
  expect(Math.abs(after[0]!.height - beforeTop!.height), 'высота ряда после выхода равна высоте до входа').toBeLessThanOrEqual(2);
  expectNoOverlapAndNoClipping(after);
});

test('editor menu: no clipped or overlapping row remains anywhere after a cross-branch switch', async ({ page }) => {
  await createParentWithTwoChildren(page);
  // Дядя — корневой блок над родителем: клик в него уводит проход в другую ветвь дерева.
  await page.locator('[data-testid="block-row"]').first().locator('.rich-block').click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Alt+Shift+ArrowUp');
  await expect.poll(async () => (await rowMetrics(page)).length, 'Дядя вставлен над родителем').toBe(4);
  await page.keyboard.type('Дядя сбоку');
  await page.keyboard.press('Control+Enter');
  await awaitSaved(page);

  // Панель МР открывается у родителя-предка, клик — в блок другой ветви.
  await page.locator('[data-testid="block-row"]').nth(1).locator('.rich-block').click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar')).toHaveCount(1);
  const uncle = await page.locator('[data-testid="block-row"]').first().boundingBox();
  expect(uncle).toBeTruthy();
  await page.mouse.click(uncle!.x + uncle!.width / 2, uncle!.y + 8);
  await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход перешёл к Дяде').toBeVisible();
  await awaitSaved(page);

  const after = await rowMetrics(page);
  expect(after, 'все четыре ряда на месте').toHaveLength(4);
  expectNoOverlapAndNoClipping(after);
});

test('editor menu: toggling the menu inside a pass keeps the editing surface element', async ({ page }) => {
  await createBlockWithLines(page, 2);
  await page.locator('[data-block]').first().click();
  await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  await page.keyboard.press('Control+End');
  await page.keyboard.type('Хвост каретки');

  await page.evaluate(() => {
    const surface = document.querySelector('.rich-block[contenteditable="true"]') as HTMLElement | null;
    if (!surface) throw new Error('нет редактируемой поверхности');
    (surface as unknown as Record<string, unknown>).__tesseraPin = 'pass';
  });
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar'), 'меню показано').toHaveCount(1);
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-toolbar'), 'меню скрыто').toHaveCount(0);

  const identity = await page.evaluate(() => {
    const surface = document.querySelector('.rich-block[contenteditable="true"]') as (HTMLElement & { __tesseraPin?: string }) | null;
    return { pin: surface?.__tesseraPin ?? null, text: surface?.textContent ?? '' };
  });
  expect(identity.pin, 'элемент редактора не пересоздавался toggle панели').toBe('pass');
  expect(identity.text, 'текст с хвостом каретки на месте').toContain('Хвост каретки');
});
