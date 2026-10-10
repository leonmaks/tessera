import { expect, test } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

// Red baseline for add-sidebar-resize (tasks 1.1/1.3).
//
// Pinned contract: the right boundary of the left sidebar carries a resize affordance — hovering it
// paints a thick bright band with the horizontal-resize cursor, applied and removed smoothly with a
// 500ms delay — and press-and-drag resizes the sidebar live: leftward down to the smallest width
// where the calendar (with its horizontal paddings and the panel's inner padding) is fully visible
// without any horizontal scrollbar, rightward up to 70% of the window's inner width. The main pane
// itself never scrolls horizontally, whatever its content does. Today the boundary is inert
// decoration: no handle exists, and `main` computes overflow-x:auto, so every scenario below fails
// on the missing element or the visible horizontal scrollbar.

const ACCENT = 'rgb(232, 89, 12)';

type BarState = { width: string; color: string };

const bar = async (page: import('@playwright/test').Page): Promise<BarState> =>
  page.evaluate(() => {
    const handle = document.querySelector('.sidebar-resizer');
    if (!handle) throw new Error('нет ручки границы сайдбара');
    const cs = getComputedStyle(handle, '::after');
    return { width: cs.width, color: cs.backgroundColor };
  });

const sidebarBox = async (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const aside = document.querySelector('.sidebar');
    if (!aside) throw new Error('нет сайдбара');
    return aside.getBoundingClientRect().toJSON();
  });

const dragBoundaryTo = async (page: import('@playwright/test').Page, targetX: number): Promise<void> => {
  const handle = page.locator('.sidebar-resizer');
  const box = await handle.boundingBox();
  if (!box) throw new Error('ручка границы не найдена');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetX, box.y + box.height / 2, { steps: 10 });
  await page.mouse.up();
};

test.describe(() => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('наведение на границу рисует яркую полосу с курсором ресайза и убирает её с задержкой', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');

    const handle = page.locator('.sidebar-resizer');
    await expect(handle).toBeVisible();
    expect(await handle.evaluate(el => getComputedStyle(el).cursor), 'курсор горизонтального ресайза').toBe('ew-resize');

    const atRest = await bar(page);
    expect(parseInt(atRest.width, 10), 'в покое полоса узкая').toBeLessThan(4);

    const box = await handle.boundingBox();
    if (!box) throw new Error('ручка границы не найдена');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    // 500мс задержка + 250мс анимация + запас
    await page.waitForTimeout(900);
    const hovered = await bar(page);
    expect(parseInt(hovered.width, 10), 'полоса становится толстой').toBeGreaterThanOrEqual(5);
    expect(hovered.color, 'подсветка ярким цветом').toBe(ACCENT);

    // Уход курсора: подсветка НЕ исчезает мгновенно — только после той же задержки.
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2);
    await page.waitForTimeout(200);
    const justLeft = await bar(page);
    expect(justLeft.color, 'сразу после ухода полоса ещё на месте').toBe(ACCENT);
    await page.waitForTimeout(800);
    const cooled = await bar(page);
    expect(cooled.color, 'после задержки полоса погасла').toBe('rgba(0, 0, 0, 0)');
    expect(parseInt(cooled.width, 10)).toBeLessThan(4);
  });

  test('перетаскивание вправо упирается в 70% ширины окна', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');

    await dragBoundaryTo(page, 1200);
    await page.waitForTimeout(60);

    const width = (await sidebarBox(page)).width;
    expect(Math.abs(width - Math.round(1280 * 0.7)), 'потолок справа = 70% окна (896px)').toBeLessThanOrEqual(1);
    // и переполнения страницы нет
    const overflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    expect(overflow.doc, 'горизонтального скроллбара документа нет').toBeLessThanOrEqual(1);
  });

  test('перетаскивание влево останавливается там, где календарь виден полностью', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');

    await dragBoundaryTo(page, 30);
    await page.waitForTimeout(60);

    const fit = await page.evaluate(() => {
      const aside = document.querySelector('.sidebar')!.getBoundingClientRect();
      const cal = document.querySelector('.calendar')!.getBoundingClientRect();
      return {
        width: aside.width,
        calLeftInside: cal.left >= aside.left - 0.5,
        calRightInside: cal.right <= aside.right + 0.5,
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        mainOverflow: (() => { const m = document.querySelector('main')!; return m.scrollWidth - m.clientWidth; })(),
      };
    });
    expect(fit.calLeftInside, 'календарь целиком внутри сайдбара слева').toBe(true);
    expect(fit.calRightInside, 'календарь целиком внутри сайдбара справа (с паддингами)').toBe(true);
    expect(fit.docOverflow, 'горизонтального скроллбара документа нет').toBeLessThanOrEqual(1);
    expect(fit.mainOverflow, 'горизонтального скроллбара основной панели нет').toBeLessThanOrEqual(1);
    expect(fit.width, 'минимум реалистичный (кламп сработал), не ноль').toBeGreaterThan(120);
    expect(fit.width, 'запрос к 30px остановлен выше — кламп минимума').toBeGreaterThanOrEqual(150);
  });

  test('главная панель никогда не скроллится горизонтально', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');
    await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Широкий токен ${Date.now()}`);
    await page.getByRole('button', { name: 'Создать страницу' }).click();
    await page.getByRole('button', { name: 'Добавить блок' }).click();
    const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
    await expect(editor).toBeFocused();
    await editor.fill('X'.repeat(1600));
    await page.keyboard.press('Control+Enter');
    await awaitSaved(page);

    const state = await page.evaluate(() => {
      const m = document.querySelector('main')!;
      return { overflowX: getComputedStyle(m).overflowX, scrollLeft: m.scrollLeft };
    });
    expect(state.overflowX, 'горизонтальное переполнение панели скрыто').toBe('hidden');

    await page.mouse.move(640, 360);
    await page.mouse.wheel(900, 0);
    await page.waitForTimeout(80);
    const scrolled = await page.evaluate(() => document.querySelector('main')!.scrollLeft);
    expect(scrolled, 'горизонтальное колесо не двигает панель').toBe(0);
  });
});
