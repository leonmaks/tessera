import { expect, test } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

// Red baseline for add-sidebar-resize (tasks 1.1/1.3/1.4/1.5).
//
// Pinned contract: the right boundary of the left sidebar carries a resize affordance — hovering it
// paints a bright band (operator-fixed accent: the house sage rgb(89, 122, 97), 3px shown) with the
// horizontal-resize cursor, applied and removed both with a quick 200ms fade and NO delay (S10,
// operator's final word «фейд 200мс без задержки») — and press-and-drag resizes the sidebar live:
// leftward down to the smallest width where the calendar (with its horizontal paddings and the
// panel's inner padding) is fully visible without any horizontal scrollbar, rightward up to 70% of
// the window's inner width. The journal calendar area itself is a capacity-driven strip (S11): as
// many month boxes render as fit — 1, or current+next, or previous+current+next — under ONE shared
// header. Under the shell's root CSS zoom the boundary must stay exactly under the pointer (S9):
// pointer events deliver visual-space clientX while the width is layout-space, so the verbatim
// conversion renders a ×zoom jump. The main pane itself never scrolls horizontally. Today the
// hover still waits out a 500ms delay, the calendar is a single always-one node, and the drag
// math ignores zoom — every scenario below fails on its targeted defect.

// Operator-fixed accent, third amendment (2026-10-11): rgb(89, 122, 97) — the house sage of the
// logo (#597a61) — and the shown band halves to 3px. Authored rgb serializes back unchanged in the
// settled state, so the pin is the exact computed string.
const expectBoundaryAccent = (color: string, label: string): void => {
  expect(color, `${label}: фирменный шалфей rgb(89, 122, 97)`).toBe('rgb(89, 122, 97)');
};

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

  test('наведение на границу рисует яркую полосу с курсором ресайза и быстро её гасит (S10)', async ({ page }) => {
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
    // Фейд 200мс БЕЗ задержки: полный цвет задолго до 400мс (раньше тут ждали 900мс из-за .5s delay).
    await page.waitForTimeout(400);
    const hovered = await bar(page);
    expect(hovered.width, 'полоса показывается толщиной ровно 3px').toBe('3px');
    expectBoundaryAccent(hovered.color, 'подсветка rgb(89, 122, 97)');

    // И на вход, и на выход — те же 200мс без задержки: после ухода курсора за 400мс полоса
    // уже полностью прозрачна. Переход окончен — цвет сериализуется ровно как написано; промежуточные кадры не сравниваем.
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2);
    await page.waitForTimeout(400);
    const cooled = await bar(page);
    expect(cooled.color, 'после ухода курсора полоса быстро погасла').toBe('rgba(0, 0, 0, 0)');
    expect(parseInt(cooled.width, 10), 'и снова узкая').toBeLessThan(4);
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
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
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

  test('при зуме граница остаётся чётко под курсором (S9)', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');
    // Клавиатурный шаг закреплённого зум-контракта: три нажатия → уровень 1.3.
    for (let i = 0; i < 3; i++) await page.keyboard.press('Control+=');
    const zoom = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement) as CSSStyleDeclaration & { zoom?: string | number };
      return typeof cs.zoom === 'number' ? cs.zoom : parseFloat(String(cs.zoom ?? ''));
    });
    expect(zoom, 'зум реально поднят перед проверкой трекинга').toBeGreaterThan(1);

    const handle = page.locator('.sidebar-resizer');
    const box = await handle.boundingBox();
    if (!box) throw new Error('ручка границы не найдена');
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.down();
    await page.waitForTimeout(50);
    const grabbed = await sidebarBox(page);
    expect(Math.abs(grabbed.x + grabbed.width - (box.x + box.width / 2)), 'на захвате граница не отпрыгивает').toBeLessThanOrEqual(2);
    await page.mouse.move(600, y, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(60);

    const released = await sidebarBox(page);
    expect(Math.abs(released.x + released.width - 600), 'после сброса граница ровно под курсором при зуме').toBeLessThanOrEqual(2);
  });

  test('полоса календаря показывает столько месяцев, сколько влезает (S11)', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');

    // База: на дефолтной ширине — ровно один месяц, растянутый на всю ширину контента панели,
    // как до появления полосы (DOM-тождественность дефолта).
    const key = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const now = new Date();
    const cur = key(now);
    const next = key(new Date(now.getFullYear(), now.getMonth() + 1, 1));
    const prev = key(new Date(now.getFullYear(), now.getMonth() - 1, 1));
    const base = await page.evaluate(() => {
      const aside = document.querySelector('.sidebar');
      const inner = document.querySelector('.sidebar-inner');
      const cal = document.querySelector<HTMLElement>('.calendar');
      if (!aside || !inner || !cal) throw new Error('сайдбар/календарь не найдены');
      const cs = getComputedStyle(inner);
      const acs = getComputedStyle(aside);
      return {
        pads: parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight),
        border: parseFloat(acs.borderRightWidth) + parseFloat(acs.borderLeftWidth),
        asideWidth: aside.getBoundingClientRect().width,
        calWidth: cal.getBoundingClientRect().width,
      };
    });
    expect(await page.locator('.calendar').count(), 'на дефолтной ширине ровно один месяц').toBe(1);
    expect(
      Math.abs(base.calWidth - (base.asideWidth - base.pads - 2)),
      'один календарь занимает всю ширину контента панели',
    ).toBeLessThanOrEqual(3);
    // S13: у каждого бокса свой видимый заголовок месяца — и на дефолтной ширине тоже.
    const monthTitle = (isoMonth: string): string => {
      const [y, m] = isoMonth.split('-').map(Number) as [number, number];
      return new Date(y, m - 1, 1).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
    };
    expect(await page.locator('.calendar .cal-month-name').count(), 'заголовок месяца видим').toBe(1);
    expect(await page.locator('.calendar .cal-month-name').textContent(), 'заголовок называет свой месяц')
      .toBe(monthTitle(cur));

    // Естественная ширина одного месяца: однорамочный probe max-content на сетке
    // (repeat(7,1fr) схлопывается свободно — только probe даёт собственную ширину),
    // плюс собственные гориз. паддинги и рамки коробки календаря.
    const unit = await page.evaluate(() => {
      const cal = document.querySelector<HTMLElement>('.calendar')!;
      const grid = cal.querySelector<HTMLElement>('.cal-grid')!;
      const prevWidth = grid.style.width;
      grid.style.width = 'max-content';
      const natural = grid.getBoundingClientRect().width;
      grid.style.width = prevWidth;
      const cs = getComputedStyle(cal);
      return (
        natural +
        parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) +
        parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth)
      );
    });

    const GAP = 8;
    const SLACK = 30;
    const months = (): Promise<(string | null)[]> =>
      page.evaluate(() =>
        Array.from(document.querySelectorAll('.calendar')).map(c => c.getAttribute('data-journal-month')),
      );
    const dragToMonths = (k: number): Promise<void> =>
      dragBoundaryTo(page, 48 + base.pads + base.border + k * unit + (k - 1) * GAP + SLACK);

    await dragToMonths(2);
    await page.waitForTimeout(80);
    expect(await page.locator('.calendar').count(), 'когда влезает два — их ровно два').toBe(2);
    expect(await months(), 'когда влезает два — текущий и следующий').toEqual([cur, next]);
    const titlesAtTwo = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.calendar .cal-month-name')).map(node => node.textContent));
    expect(titlesAtTwo, 'у каждого из двух боксов свой заголовок месяца').toEqual([monthTitle(cur), monthTitle(next)]);

    await dragToMonths(3);
    await page.waitForTimeout(80);
    expect(await page.locator('.calendar').count(), 'когда влезает три — их ровно три').toBe(3);
    expect(await months(), 'когда влезает три — предыдущий, текущий и следующий').toEqual([prev, cur, next]);
    const titlesAtThree = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.calendar .cal-month-name')).map(node => node.textContent));
    expect(titlesAtThree, 'у каждого из трёх боксов свой заголовок месяца')
      .toEqual([monthTitle(prev), monthTitle(cur), monthTitle(next)]);

    // Заголовок остаётся одним на всю полосу: единственная живая метка и единственная пара стрелок.
    expect(await page.locator('.cal-head span[aria-live="polite"]').count(), 'метка месяца одна').toBe(1);
    expect(await page.getByRole('button', { name: 'Предыдущий месяц' }).count(), 'стрелка назад одна').toBe(1);
    expect(await page.getByRole('button', { name: 'Следующий месяц' }).count(), 'стрелка вперёд одна').toBe(1);

    await dragToMonths(1);
    await page.waitForTimeout(80);
    expect(await page.locator('.calendar').count(), 'обратно к одному месяцу').toBe(1);
    expect(await months(), 'оставшийся месяц — текущий').toEqual([cur]);
  });
});
