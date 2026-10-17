# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sidebar-resize.spec.ts >> главная панель никогда не скроллится горизонтально
- Location: tests\e2e\sidebar-resize.spec.ts:128:3

# Error details

```
Test timeout of 120000ms exceeded.
```

```
Error: locator.click: Test timeout of 120000ms exceeded.
Call log:
  - waiting for getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true })

```

# Test source

```ts
  31  |     const handle = document.querySelector('.sidebar-resizer');
  32  |     if (!handle) throw new Error('нет ручки границы сайдбара');
  33  |     const cs = getComputedStyle(handle, '::after');
  34  |     return { width: cs.width, color: cs.backgroundColor };
  35  |   });
  36  | 
  37  | const sidebarBox = async (page: import('@playwright/test').Page) =>
  38  |   page.evaluate(() => {
  39  |     const aside = document.querySelector('.sidebar');
  40  |     if (!aside) throw new Error('нет сайдбара');
  41  |     return aside.getBoundingClientRect().toJSON();
  42  |   });
  43  | 
  44  | const dragBoundaryTo = async (page: import('@playwright/test').Page, targetX: number): Promise<void> => {
  45  |   const handle = page.locator('.sidebar-resizer');
  46  |   const box = await handle.boundingBox();
  47  |   if (!box) throw new Error('ручка границы не найдена');
  48  |   await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  49  |   await page.mouse.down();
  50  |   await page.mouse.move(targetX, box.y + box.height / 2, { steps: 10 });
  51  |   await page.mouse.up();
  52  | };
  53  | 
  54  | test.describe(() => {
  55  |   test.use({ viewport: { width: 1280, height: 720 } });
  56  | 
  57  |   test('наведение на границу рисует яркую полосу с курсором ресайза и быстро её гасит (S10)', async ({ page }) => {
  58  |     test.setTimeout(120_000);
  59  |     await page.goto('/');
  60  | 
  61  |     const handle = page.locator('.sidebar-resizer');
  62  |     await expect(handle).toBeVisible();
  63  |     expect(await handle.evaluate(el => getComputedStyle(el).cursor), 'курсор горизонтального ресайза').toBe('ew-resize');
  64  | 
  65  |     const atRest = await bar(page);
  66  |     expect(parseInt(atRest.width, 10), 'в покое полоса узкая').toBeLessThan(4);
  67  | 
  68  |     const box = await handle.boundingBox();
  69  |     if (!box) throw new Error('ручка границы не найдена');
  70  |     await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  71  |     // Фейд 200мс БЕЗ задержки: полный цвет задолго до 400мс (раньше тут ждали 900мс из-за .5s delay).
  72  |     await page.waitForTimeout(400);
  73  |     const hovered = await bar(page);
  74  |     expect(hovered.width, 'полоса показывается толщиной ровно 3px').toBe('3px');
  75  |     expectBoundaryAccent(hovered.color, 'подсветка rgb(89, 122, 97)');
  76  | 
  77  |     // И на вход, и на выход — те же 200мс без задержки: после ухода курсора за 400мс полоса
  78  |     // уже полностью прозрачна. Переход окончен — цвет сериализуется ровно как написано; промежуточные кадры не сравниваем.
  79  |     await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2);
  80  |     await page.waitForTimeout(400);
  81  |     const cooled = await bar(page);
  82  |     expect(cooled.color, 'после ухода курсора полоса быстро погасла').toBe('rgba(0, 0, 0, 0)');
  83  |     expect(parseInt(cooled.width, 10), 'и снова узкая').toBeLessThan(4);
  84  |   });
  85  | 
  86  |   test('перетаскивание вправо упирается в 70% ширины окна', async ({ page }) => {
  87  |     test.setTimeout(120_000);
  88  |     await page.goto('/');
  89  | 
  90  |     await dragBoundaryTo(page, 1200);
  91  |     await page.waitForTimeout(60);
  92  | 
  93  |     const width = (await sidebarBox(page)).width;
  94  |     expect(Math.abs(width - Math.round(1280 * 0.7)), 'потолок справа = 70% окна (896px)').toBeLessThanOrEqual(1);
  95  |     // и переполнения страницы нет
  96  |     const overflow = await page.evaluate(() => ({
  97  |       doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  98  |     }));
  99  |     expect(overflow.doc, 'горизонтального скроллбара документа нет').toBeLessThanOrEqual(1);
  100 |   });
  101 | 
  102 |   test('перетаскивание влево останавливается там, где календарь виден полностью', async ({ page }) => {
  103 |     test.setTimeout(120_000);
  104 |     await page.goto('/');
  105 | 
  106 |     await dragBoundaryTo(page, 30);
  107 |     await page.waitForTimeout(60);
  108 | 
  109 |     const fit = await page.evaluate(() => {
  110 |       const aside = document.querySelector('.sidebar')!.getBoundingClientRect();
  111 |       const cal = document.querySelector('.calendar')!.getBoundingClientRect();
  112 |       return {
  113 |         width: aside.width,
  114 |         calLeftInside: cal.left >= aside.left - 0.5,
  115 |         calRightInside: cal.right <= aside.right + 0.5,
  116 |         docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  117 |         mainOverflow: (() => { const m = document.querySelector('main')!; return m.scrollWidth - m.clientWidth; })(),
  118 |       };
  119 |     });
  120 |     expect(fit.calLeftInside, 'календарь целиком внутри сайдбара слева').toBe(true);
  121 |     expect(fit.calRightInside, 'календарь целиком внутри сайдбара справа (с паддингами)').toBe(true);
  122 |     expect(fit.docOverflow, 'горизонтального скроллбара документа нет').toBeLessThanOrEqual(1);
  123 |     expect(fit.mainOverflow, 'горизонтального скроллбара основной панели нет').toBeLessThanOrEqual(1);
  124 |     expect(fit.width, 'минимум реалистичный (кламп сработал), не ноль').toBeGreaterThan(120);
  125 |     expect(fit.width, 'запрос к 30px остановлен выше — кламп минимума').toBeGreaterThanOrEqual(150);
  126 |   });
  127 | 
  128 |   test('главная панель никогда не скроллится горизонтально', async ({ page }) => {
  129 |     test.setTimeout(120_000);
  130 |     await page.goto('/');
> 131 |     await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
      |                                                                                                                     ^ Error: locator.click: Test timeout of 120000ms exceeded.
  132 |     await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Широкий токен ${Date.now()}`);
  133 |     await page.getByRole('button', { name: 'Создать страницу' }).click();
  134 |     await page.getByRole('button', { name: 'Добавить блок' }).click();
  135 |     const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  136 |     await expect(editor).toBeFocused();
  137 |     await editor.fill('X'.repeat(1600));
  138 |     await page.keyboard.press('Control+Enter');
  139 |     await awaitSaved(page);
  140 | 
  141 |     const state = await page.evaluate(() => {
  142 |       const m = document.querySelector('main')!;
  143 |       return { overflowX: getComputedStyle(m).overflowX, scrollLeft: m.scrollLeft };
  144 |     });
  145 |     expect(state.overflowX, 'горизонтальное переполнение панели скрыто').toBe('hidden');
  146 | 
  147 |     await page.mouse.move(640, 360);
  148 |     await page.mouse.wheel(900, 0);
  149 |     await page.waitForTimeout(80);
  150 |     const scrolled = await page.evaluate(() => document.querySelector('main')!.scrollLeft);
  151 |     expect(scrolled, 'горизонтальное колесо не двигает панель').toBe(0);
  152 |   });
  153 | 
  154 |   test('при зуме граница остаётся чётко под курсором (S9)', async ({ page }) => {
  155 |     test.setTimeout(120_000);
  156 |     await page.goto('/');
  157 |     // Клавиатурный шаг закреплённого зум-контракта: три нажатия → уровень 1.3.
  158 |     for (let i = 0; i < 3; i++) await page.keyboard.press('Control+=');
  159 |     const zoom = await page.evaluate(() => {
  160 |       const cs = getComputedStyle(document.documentElement) as CSSStyleDeclaration & { zoom?: string | number };
  161 |       return typeof cs.zoom === 'number' ? cs.zoom : parseFloat(String(cs.zoom ?? ''));
  162 |     });
  163 |     expect(zoom, 'зум реально поднят перед проверкой трекинга').toBeGreaterThan(1);
  164 | 
  165 |     const handle = page.locator('.sidebar-resizer');
  166 |     const box = await handle.boundingBox();
  167 |     if (!box) throw new Error('ручка границы не найдена');
  168 |     const y = box.y + box.height / 2;
  169 |     await page.mouse.move(box.x + box.width / 2, y);
  170 |     await page.mouse.down();
  171 |     await page.waitForTimeout(50);
  172 |     const grabbed = await sidebarBox(page);
  173 |     expect(Math.abs(grabbed.x + grabbed.width - (box.x + box.width / 2)), 'на захвате граница не отпрыгивает').toBeLessThanOrEqual(2);
  174 |     await page.mouse.move(600, y, { steps: 10 });
  175 |     await page.mouse.up();
  176 |     await page.waitForTimeout(60);
  177 | 
  178 |     const released = await sidebarBox(page);
  179 |     expect(Math.abs(released.x + released.width - 600), 'после сброса граница ровно под курсором при зуме').toBeLessThanOrEqual(2);
  180 |   });
  181 | 
  182 |   test('полоса календаря показывает столько месяцев, сколько влезает (S11)', async ({ page }) => {
  183 |     test.setTimeout(120_000);
  184 |     await page.goto('/');
  185 | 
  186 |     // База: на дефолтной ширине — ровно один месяц, растянутый на всю ширину контента панели,
  187 |     // как до появления полосы (DOM-тождественность дефолта).
  188 |     const key = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  189 |     const now = new Date();
  190 |     const cur = key(now);
  191 |     const next = key(new Date(now.getFullYear(), now.getMonth() + 1, 1));
  192 |     const prev = key(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  193 |     const base = await page.evaluate(() => {
  194 |       const aside = document.querySelector('.sidebar');
  195 |       const inner = document.querySelector('.sidebar-inner');
  196 |       const cal = document.querySelector<HTMLElement>('.calendar');
  197 |       if (!aside || !inner || !cal) throw new Error('сайдбар/календарь не найдены');
  198 |       const cs = getComputedStyle(inner);
  199 |       const acs = getComputedStyle(aside);
  200 |       return {
  201 |         pads: parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight),
  202 |         border: parseFloat(acs.borderRightWidth) + parseFloat(acs.borderLeftWidth),
  203 |         asideWidth: aside.getBoundingClientRect().width,
  204 |         calWidth: cal.getBoundingClientRect().width,
  205 |       };
  206 |     });
  207 |     expect(await page.locator('.calendar').count(), 'на дефолтной ширине ровно один месяц').toBe(1);
  208 |     expect(
  209 |       Math.abs(base.calWidth - (base.asideWidth - base.pads - 2)),
  210 |       'один календарь занимает всю ширину контента панели',
  211 |     ).toBeLessThanOrEqual(3);
  212 |     // S13: у каждого бокса свой видимый заголовок месяца — и на дефолтной ширине тоже.
  213 |     const monthTitle = (isoMonth: string): string => {
  214 |       const [y, m] = isoMonth.split('-').map(Number) as [number, number];
  215 |       return new Date(y, m - 1, 1).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
  216 |     };
  217 |     expect(await page.locator('.calendar .cal-month-name').count(), 'заголовок месяца видим').toBe(1);
  218 |     expect(await page.locator('.calendar .cal-month-name').textContent(), 'заголовок называет свой месяц')
  219 |       .toBe(monthTitle(cur));
  220 | 
  221 |     // Естественная ширина одного месяца: однорамочный probe max-content на сетке
  222 |     // (repeat(7,1fr) схлопывается свободно — только probe даёт собственную ширину),
  223 |     // плюс собственные гориз. паддинги и рамки коробки календаря.
  224 |     const unit = await page.evaluate(() => {
  225 |       const cal = document.querySelector<HTMLElement>('.calendar')!;
  226 |       const grid = cal.querySelector<HTMLElement>('.cal-grid')!;
  227 |       const prevWidth = grid.style.width;
  228 |       grid.style.width = 'max-content';
  229 |       const natural = grid.getBoundingClientRect().width;
  230 |       grid.style.width = prevWidth;
  231 |       const cs = getComputedStyle(cal);
```