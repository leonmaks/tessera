# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: editor-menu.spec.ts >> editor menu: re-entering the same block starts with the menu closed
- Location: tests\e2e\editor-menu.spec.ts:214:1

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  locator('.rich-toolbar')
Expected: 1
Received: 0
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" locator('.rich-toolbar') with timeout 5000ms
  - waiting for locator('.rich-toolbar')
    - waiting for "http://127.0.0.1:4180/pages/cbb3722b-55fc-47b4-bf97-0cad24b4df85" navigation to finish...
    - navigated to "http://127.0.0.1:4180/pages/cbb3722b-55fc-47b4-bf97-0cad24b4df85"
    13 × locator resolved to 0 elements
       - unexpected value "0"

```

# Page snapshot

```yaml
- generic [ref=f1e3]:
  - banner [ref=f1e4]:
    - generic [ref=f1e5]:
      - button "Показать/скрыть левый сайдбар" [expanded] [ref=f1e6] [cursor=pointer]
      - button "Назад" [ref=f1e9] [cursor=pointer]
      - button "Вперёд" [ref=f1e12] [cursor=pointer]
      - button "Поиск на панели" [ref=f1e15] [cursor=pointer]
    - status
    - generic [ref=f1e19]:
      - button "Ещё" [ref=f1e21] [cursor=pointer]
      - button "Показать/скрыть правый сайдбар" [disabled] [ref=f1e26]
  - generic [ref=f1e29]:
    - navigation "Разделы" [ref=f1e30]:
      - link "Журнал" [ref=f1e32] [cursor=pointer]:
        - /url: /
      - link "Проекты" [ref=f1e37] [cursor=pointer]:
        - /url: /projects
      - link "База знаний" [ref=f1e41] [cursor=pointer]:
        - /url: /pages/cbb3722b-55fc-47b4-bf97-0cad24b4df85
    - complementary [ref=f1e44]:
      - generic [ref=f1e46]:
        - link "▧ Tessera" [ref=f1e47] [cursor=pointer]:
          - /url: /journal
          - generic [ref=f1e48]: ▧
          - text: Tessera
        - generic [ref=f1e49]:
          - text: ⌕
          - textbox "Поиск" [ref=f1e50]:
            - /placeholder: Найти страницу или текст…
        - generic [ref=f1e51]:
          - link "СТРАНИЦЫ" [ref=f1e52] [cursor=pointer]:
            - /url: /pages
          - generic [ref=f1e53]: "14"
        - navigation "Страницы" [ref=f1e54]:
          - link "▤ Заметка" [ref=f1e55] [cursor=pointer]:
            - /url: /pages/8db4e704-c072-4902-990f-c523fb050bcb
            - generic [ref=f1e56]: ▤
            - text: Заметка
          - link "▤ Меню 1792239977626" [ref=f1e57] [cursor=pointer]:
            - /url: /pages/3a2f6ae6-ebe7-439e-bbbe-4e23aa9da4e8
            - generic [ref=f1e58]: ▤
            - text: Меню 1792239977626
          - link "▤ Меню 1792239979393" [ref=f1e59] [cursor=pointer]:
            - /url: /pages/f1bbc4ad-9ab5-49c1-a908-e464721e518a
            - generic [ref=f1e60]: ▤
            - text: Меню 1792239979393
          - link "▤ Меню 1792239981061" [ref=f1e61] [cursor=pointer]:
            - /url: /pages/3c6ea25b-a875-448d-9ea1-1243e7641c8e
            - generic [ref=f1e62]: ▤
            - text: Меню 1792239981061
          - link "▤ Меню 1792239982985" [ref=f1e63] [cursor=pointer]:
            - /url: /pages/92f236c1-2571-4ec1-aa4f-96f953bf0b2f
            - generic [ref=f1e64]: ▤
            - text: Меню 1792239982985
          - link "▤ Меню 1792239984924" [ref=f1e65] [cursor=pointer]:
            - /url: /pages/35eaa9c5-dc34-48b0-b6a4-0dc3ef347ac7
            - generic [ref=f1e66]: ▤
            - text: Меню 1792239984924
          - link "▤ Меню 1792239986657" [ref=f1e67] [cursor=pointer]:
            - /url: /pages/f9f0ec13-f785-4620-a02c-f9031858ec29
            - generic [ref=f1e68]: ▤
            - text: Меню 1792239986657
          - link "▤ Меню 1792239989510" [ref=f1e69] [cursor=pointer]:
            - /url: /pages/2f77c3b6-465f-4a3b-9a3b-762dd502f8c5
            - generic [ref=f1e70]: ▤
            - text: Меню 1792239989510
          - link "▤ Меню 1792239995731" [ref=f1e71] [cursor=pointer]:
            - /url: /pages/e3275a27-767b-45f5-aba4-8c424e478277
            - generic [ref=f1e72]: ▤
            - text: Меню 1792239995731
          - link "▤ Меню 1792239997554" [ref=f1e73] [cursor=pointer]:
            - /url: /pages/cbb3722b-55fc-47b4-bf97-0cad24b4df85
            - generic [ref=f1e74]: ▤
            - text: Меню 1792239997554
          - link "▤ Ordinary 2a8c3999-2269-4e27-95c1-7fcf1686a926" [ref=f1e75] [cursor=pointer]:
            - /url: /pages/c6151e18-7462-4bfc-8aad-3f6f92b51691
            - generic [ref=f1e76]: ▤
            - text: Ordinary 2a8c3999-2269-4e27-95c1-7fcf1686a926
          - link "▤ Ordinary gutter 15d28d0a-0d03-462d-8d29-896c14e8bb95" [ref=f1e77] [cursor=pointer]:
            - /url: /pages/4384ea49-9622-4f5b-89ef-b725762022d0
            - generic [ref=f1e78]: ▤
            - text: Ordinary gutter 15d28d0a-0d03-462d-8d29-896c14e8bb95
          - link "▤ Ordinary gutter 7f22ad35-4bf3-445e-b2de-f0b93bb87f3a" [ref=f1e79] [cursor=pointer]:
            - /url: /pages/6460d887-2138-4379-a919-621ff543cf98
            - generic [ref=f1e80]: ▤
            - text: Ordinary gutter 7f22ad35-4bf3-445e-b2de-f0b93bb87f3a
          - link "▤ Portable Notes" [ref=f1e81] [cursor=pointer]:
            - /url: /pages/32a338aa-30ee-432a-bcf1-ec7e6bd071e6
            - generic [ref=f1e82]: ▤
            - text: Portable Notes
        - generic [ref=f1e83]:
          - textbox "Название новой страницы" [ref=f1e84]:
            - /placeholder: Новая страница…
          - button "Создать страницу" [disabled] [ref=f1e85]: +
    - separator "Изменить ширину боковой панели" [ref=f1e86]
    - main [ref=f1e87]:
      - article [ref=f1e89]:
        - generic [ref=f1e90]:
          - link "Страницы" [ref=f1e91] [cursor=pointer]:
            - /url: /pages
          - text: / Меню 1792239997554
        - textbox "Название страницы" [ref=f1e92]: Меню 1792239997554
        - generic [ref=f1e93]:
          - button "↶ Отменить" [ref=f1e94] [cursor=pointer]
          - button "↷ Повторить" [disabled] [ref=f1e95]
        - generic "Блоки страницы" [ref=f1e96]:
          - generic [ref=f1e97]:
            - button "Свернуть блок" [disabled] [ref=f1e98]
            - button "Выбрать блок" [ref=f1e99]: •
            - generic [ref=f1e100]:
              - textbox "Текст блока" [ref=f1e101]
              - button "Свернуть содержимое блока" [expanded] [ref=f1e102] [cursor=pointer]
              - button "Развернуть блок на весь экран" [ref=f1e105] [cursor=pointer]
        - button "+ Добавить блок" [ref=f1e108] [cursor=pointer]
        - generic [ref=f1e109]: Enter новая строка внутри блока · Ctrl+↵ готово · Shift ↵ мягкий переносНовые блоки — кнопка «+ Добавить блок». Выделение — точка слева. Перетаскивание — перемещение.
```

# Test source

```ts
  119 |   await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  120 | 
  121 |   const firstLineTop = () => page.evaluate(() =>
  122 |     (document.querySelector('.rich-block[contenteditable="true"] > p') as HTMLElement).getBoundingClientRect().top);
  123 | 
  124 |   await expect(page.locator('.rich-toolbar')).toHaveCount(0);
  125 |   const before = await firstLineTop();
  126 |   await page.keyboard.press('Control+Shift+p');
  127 |   await expect(page.locator('.rich-toolbar')).toHaveCount(1);
  128 |   const menu = await rectOf(page, '.rich-toolbar');
  129 |   const wrapBox = await rectOf(page, '.rich-block-wrap--menu');
  130 |   const inset = menu.top - wrapBox.top;
  131 |   const pushed = await firstLineTop();
  132 |   expect(pushed - before, 'первая строка смещена вниз ровно на высоту МР плюс её отступ от верха блока').toBeCloseTo(menu.height + inset, 0);
  133 |   await page.keyboard.press('Control+Shift+p');
  134 |   await expect(page.locator('.rich-toolbar')).toHaveCount(0);
  135 |   expect(await firstLineTop(), 'скрытие МР возвращает строку на место').toBeCloseTo(before, 0);
  136 | });
  137 | 
  138 | test('editor menu: the menu pins to the visible boundary over scrolled content', async ({ page }) => {
  139 |   await createBlockWithLines(page, 34);
  140 |   await page.locator('[data-block]').first().click();
  141 |   await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  142 |   await page.keyboard.press('Control+Shift+p');
  143 |   await expect(page.locator('.rich-toolbar')).toHaveCount(1);
  144 | 
  145 |   await page.evaluate(() => { (document.querySelector('main') as HTMLElement).scrollTop = 420; });
  146 |   await page.waitForTimeout(120);
  147 | 
  148 |   const menu = await rectOf(page, '.rich-toolbar');
  149 |   const pane = await page.evaluate(() => {
  150 |     const main = document.querySelector('main') as HTMLElement;
  151 |     return { top: main.getBoundingClientRect().top, scrollTop: main.scrollTop };
  152 |   });
  153 |   expect(pane.scrollTop, 'подготовка: контент уехал за верхнюю границу').toBeGreaterThan(0);
  154 |   expect(Math.abs(menu.top - pane.top), 'МР прибит к границе видимости панели').toBeLessThanOrEqual(1);
  155 |   expect(menu.bottom, 'МР остаётся видим целиком').toBeGreaterThan(0);
  156 | });
  157 | 
  158 | test('editor menu: the caret never rests beneath the pinned menu', async ({ page }) => {
  159 |   await createBlockWithLines(page, 34);
  160 |   await page.locator('[data-block]').first().click();
  161 |   await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  162 |   await page.keyboard.press('Control+Shift+p');
  163 |   await expect(page.locator('.rich-toolbar')).toHaveCount(1);
  164 |   await page.evaluate(() => { (document.querySelector('main') as HTMLElement).scrollTop = 420; });
  165 |   await page.waitForTimeout(120);
  166 | 
  167 |   // Walk the caret from the end of the block upward across the pinned menu's zone; after every
  168 |   // step the caret's line must remain entirely below the menu's bottom edge.
  169 |   await page.keyboard.press('Control+End');
  170 |   await page.waitForTimeout(80);
  171 |   const caretVsMenu = () => page.evaluate(() => {
  172 |     const selection = document.getSelection();
  173 |     if (!selection || selection.rangeCount === 0) throw new Error('нет выделения');
  174 |     const caret = selection.getRangeAt(0).getBoundingClientRect();
  175 |     const menu = document.querySelector('.rich-toolbar')!.getBoundingClientRect();
  176 |     return { caretTop: caret.top, menuBottom: menu.bottom, scrollTop: (document.querySelector('main') as HTMLElement).scrollTop };
  177 |   });
  178 | 
  179 |   let lowestScroll = -1;
  180 |   for (let step = 0; step < 40; step++) {
  181 |     await page.keyboard.press('ArrowUp');
  182 |     await page.waitForTimeout(60);
  183 |     const state = await caretVsMenu();
  184 |     expect(state.caretTop, 'каретка не заходит под МР').toBeGreaterThanOrEqual(state.menuBottom - 1);
  185 |     lowestScroll = lowestScroll < 0 ? state.scrollTop : Math.max(lowestScroll, state.scrollTop);
  186 |   }
  187 |   const finalScroll = await page.evaluate(() => (document.querySelector('main') as HTMLElement).scrollTop);
  188 |   expect(finalScroll, 'текст под МР доскроллирован, чтобы каретка осталась видимой').toBeLessThan(lowestScroll);
  189 | });
  190 | 
  191 | // Menu-lifetime pins (operator defect report 2026-10-11): the menu lives only inside the editing
  192 | // pass. Clicking an outside element ends the pass — menu gone, block back to view colors; any
  193 | // later entry into a pass starts with the menu closed, even a re-entry into the very block that
  194 | // was left with the menu shown; and pressing the menu's own buttons must not end the pass.
  195 | test('editor menu: clicking another element closes the menu and ends the pass', async ({ page }) => {
  196 |   await createBlockWithLines(page, 5);
  197 |   await page.locator('[data-block]').first().click();
  198 |   await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  199 |   await page.keyboard.press('Control+Shift+p');
  200 |   await expect(page.locator('.rich-toolbar')).toHaveCount(1);
  201 | 
  202 |   await page.getByRole('textbox', { name: 'Поиск' }).click();
  203 |   await expect(page.locator('.rich-toolbar'), 'клик на другой элемент убирает МР').toHaveCount(0);
  204 |   await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход редактирования завершён').toHaveCount(0);
  205 | 
  206 |   const contour = await page.evaluate(() => {
  207 |     const cs = getComputedStyle(document.querySelector('[data-block].rich-readonly')!);
  208 |     return { width: cs.outlineWidth, color: cs.outlineColor };
  209 |   });
  210 |   expect(contour.width, 'контур снова ровно 1px').toBe('1px');
  211 |   expect(contour.color, 'контур снова окрашен фоном страницы').toBe(BACKGROUND);
  212 | });
  213 | 
  214 | test('editor menu: re-entering the same block starts with the menu closed', async ({ page }) => {
  215 |   await createBlockWithLines(page, 3);
  216 |   await page.locator('[data-block]').first().click();
  217 |   await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  218 |   await page.keyboard.press('Control+Shift+p');
> 219 |   await expect(page.locator('.rich-toolbar')).toHaveCount(1);
      |                                               ^ Error: expect(locator).toHaveCount(expected) failed
  220 | 
  221 |   await page.getByRole('textbox', { name: 'Поиск' }).click();
  222 |   await expect(page.locator('.rich-toolbar')).toHaveCount(0);
  223 |   await page.locator('[data-block]').first().click();
  224 |   await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  225 |   await expect(page.locator('.rich-toolbar'), 'повторный вход в тот же блок начинается с закрытой МР').toHaveCount(0);
  226 | });
  227 | 
  228 | test('editor menu: using the menu buttons does not end the pass', async ({ page }) => {
  229 |   await createBlockWithLines(page, 3);
  230 |   await page.locator('[data-block]').first().click();
  231 |   await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  232 |   await page.keyboard.press('Control+Shift+p');
  233 |   await expect(page.locator('.rich-toolbar')).toHaveCount(1);
  234 | 
  235 |   await page.locator('.rich-toolbar button[aria-label="Жирный"]').click();
  236 |   await expect(page.locator('.rich-toolbar'), 'нажатие кнопки МР не завершает проход').toHaveCount(1);
  237 |   await expect(page.locator('.rich-block[contenteditable="true"]'), 'блок остаётся в режиме редактирования').toHaveCount(1);
  238 | });
  239 | 
  240 | // Integral-element pins (operator directive 2026-10-11, third-iteration numerics): the shown
  241 | // menu becomes an inset row of the edited block — one contour wraps menu and text (surface
  242 | // paints none), all four menu corners are square while the block keeps its 5px radius, the menu
  243 | // starts exactly one radius below the contour's inner top edge (clear of the corner curvature)
  244 | // and sits flush with the contour's inner side edges (width = block width minus the two contour
  245 | // lines, never covering the outline), pressing the row itself never steals focus from the
  246 | // surface, and Escape closes only the menu while the pass continues.
  247 | test('editor menu: the shown menu is an integral element of the edited block', async ({ page }) => {
  248 |   await createBlockWithLines(page, 5);
  249 |   await page.locator('[data-block]').first().click();
  250 |   await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  251 |   await page.keyboard.press('Control+Shift+p');
  252 |   await expect(page.locator('.rich-toolbar')).toHaveCount(1);
  253 | 
  254 |   const state = await page.evaluate(() => {
  255 |     const wrap = document.querySelector('.rich-block-wrap.rich-block-wrap--menu');
  256 |     const surface = document.querySelector('.rich-block[contenteditable="true"]');
  257 |     const menu = document.querySelector('.rich-toolbar');
  258 |     if (!wrap || !surface || !menu) return null;
  259 |     const w = wrap.getBoundingClientRect(), m = menu.getBoundingClientRect();
  260 |     const s = surface.getBoundingClientRect();
  261 |     const style = (el: Element) => getComputedStyle(el);
  262 |     return {
  263 |       wrapOutlineWidth: style(wrap).outlineWidth,
  264 |       wrapOutlineColor: style(wrap).outlineColor,
  265 |       surfaceOutlineStyle: style(surface).outlineStyle,
  266 |       surfaceLeftGap: s.left - w.left,
  267 |       surfaceRightGap: w.right - s.right,
  268 |       surfaceBottomGap: w.bottom - s.bottom,
  269 |       menuTopLeftRadius: parseFloat(style(menu).borderTopLeftRadius),
  270 |       menuTopRightRadius: parseFloat(style(menu).borderTopRightRadius),
  271 |       menuBottomRightRadius: parseFloat(style(menu).borderBottomRightRadius),
  272 |       menuBottomLeftRadius: parseFloat(style(menu).borderBottomLeftRadius),
  273 |       wrapRadius: parseFloat(style(wrap).borderTopLeftRadius),
  274 |       topInset: m.top - w.top,
  275 |       leftGap: m.left - w.left,
  276 |       rightGap: w.right - m.right,
  277 |       inside: {
  278 |         top: m.top >= w.top - 0.5,
  279 |         left: m.left >= w.left - 0.5,
  280 |         right: m.right <= w.right + 0.5,
  281 |         bottom: m.bottom <= w.bottom + 0.5,
  282 |       },
  283 |     };
  284 |   });
  285 |   expect(state, 'обёртка прохода с МР найдена').not.toBeNull();
  286 |   expect(state!.wrapOutlineWidth, 'при открытом МР контур блока несёт обёртка').toBe('1px');
  287 |   expect(state!.wrapOutlineColor, 'контур обёртки sage rgb(89, 122, 97)').toBe(SAGE);
  288 |   expect(state!.surfaceOutlineStyle, 'поверхность не рисует собственный контур: перекраска в цвет фона оставила бы её полосу 1px, стирающую шалфейный контур обёртки на совпадающих гранях ниже панели и внизу блока').toBe('none');
  289 |   expect(Math.abs(state!.surfaceLeftGap), 'поверхность прилегает к левой грани обёртки — там её контур совпал бы с контуром блока').toBeLessThanOrEqual(0.5);
  290 |   expect(Math.abs(state!.surfaceRightGap), 'поверхность прилегает к правой грани обёртки').toBeLessThanOrEqual(0.5);
  291 |   expect(Math.abs(state!.surfaceBottomGap), 'поверхность прилегает к нижней грани обёртки').toBeLessThanOrEqual(0.5);
  292 |   expect(state!.menuTopLeftRadius, 'верхний левый угол МР квадратный').toBe(0);
  293 |   expect(state!.menuTopRightRadius, 'верхний правый угол МР квадратный').toBe(0);
  294 |   expect(state!.menuBottomRightRadius, 'нижний правый угол МР квадратный').toBe(0);
  295 |   expect(state!.menuBottomLeftRadius, 'нижний левый угол МР квадратный').toBe(0);
  296 |   expect(state!.wrapRadius, 'блок при открытой МР сохраняет свой радиус 5px').toBe(5);
  297 |   expect(Math.abs(state!.topInset - 5), 'МР начинается ровно на радиус ниже внутренней кромки контура — вне зоны скругления углов').toBeLessThanOrEqual(0.5);
  298 |   expect(state!.leftGap, 'левый край МР впритык к внутренней кромке контура').toBeLessThanOrEqual(0.5);
  299 |   expect(state!.rightGap, 'правый край МР впритык к внутренней кромке контура').toBeLessThanOrEqual(0.5);
  300 |   expect(state!.inside.top && state!.inside.left && state!.inside.right && state!.inside.bottom, 'МР внутри границы блока по всем сторонам').toBe(true);
  301 | });
  302 | 
  303 | test('editor menu: pressing the menu row itself keeps the editing pass intact', async ({ page }) => {
  304 |   await createBlockWithLines(page, 3);
  305 |   await page.locator('[data-block]').first().click();
  306 |   await expect(page.locator('.rich-block[contenteditable="true"]')).toBeVisible();
  307 |   await page.keyboard.press('Control+Shift+p');
  308 |   await expect(page.locator('.rich-toolbar')).toHaveCount(1);
  309 | 
  310 |   // The row's left padding strip — the menu's own background, not one of its buttons.
  311 |   await page.locator('.rich-toolbar').click({ position: { x: 2, y: 14 } });
  312 |   await expect(page.locator('.rich-toolbar'), 'нажатие фона МР не закрывает меню').toHaveCount(1);
  313 |   await expect(page.locator('.rich-block[contenteditable="true"]'), 'проход продолжается').toHaveCount(1);
  314 |   const focusOwner = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
  315 |   expect(focusOwner, 'фокус остаётся на редактируемой поверхности').toBe('Rich текст блока');
  316 | });
  317 | 
  318 | test('editor menu: Escape closes only the menu and the pass continues', async ({ page }) => {
  319 |   await createBlockWithLines(page, 3);
```