# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings.spec.ts >> формат дат журнала выбирается в настройках и перекрашивает день без записи в граф
- Location: tests\e2e\settings.spec.ts:33:3

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[data-journal-date]')
Expected: "04.11.2026"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" locator('[data-journal-date]') with timeout 5000ms
  - waiting for locator('[data-journal-date]')

```

```yaml
- banner:
  - button "Показать/скрыть левый сайдбар" [expanded]
  - button "Назад"
  - button "Вперёд"
  - button "Поиск на панели"
  - status
  - button "Ещё"
  - button "Показать/скрыть правый сайдбар" [disabled]
- navigation "Разделы":
  - link "Журнал":
    - /url: /journal/2026-11-04
  - link "Проекты":
    - /url: /projects
  - link "База знаний":
    - /url: /knowledge
- complementary:
  - link "▧ Tessera":
    - /url: /journal
  - text: ⌕
  - textbox "Поиск":
    - /placeholder: Найти страницу или текст…
  - link "ЖУРНАЛ":
    - /url: /journal
  - button "Открыть сегодняшний день": Сегодня
  - button "Предыдущий месяц"
  - text: ноябрь 2026 г.
  - button "Следующий месяц"
  - group "Календарь журнала":
    - text: ноябрь 2026 г. Пн Вт Ср Чт Пт Сб Вс
    - button "Открыть журнал за 01.11.2026": "1"
    - button "Открыть журнал за 02.11.2026": "2"
    - button "Открыть журнал за 03.11.2026": "3"
    - button "Открыть журнал за 04.11.2026": "4"
    - button "Открыть журнал за 05.11.2026": "5"
    - button "Открыть журнал за 06.11.2026": "6"
    - button "Открыть журнал за 07.11.2026": "7"
    - button "Открыть журнал за 08.11.2026": "8"
    - button "Открыть журнал за 09.11.2026": "9"
    - button "Открыть журнал за 10.11.2026": "10"
    - button "Открыть журнал за 11.11.2026": "11"
    - button "Открыть журнал за 12.11.2026": "12"
    - button "Открыть журнал за 13.11.2026": "13"
    - button "Открыть журнал за 14.11.2026": "14"
    - button "Открыть журнал за 15.11.2026": "15"
    - button "Открыть журнал за 16.11.2026": "16"
    - button "Открыть журнал за 17.11.2026": "17"
    - button "Открыть журнал за 18.11.2026": "18"
    - button "Открыть журнал за 19.11.2026": "19"
    - button "Открыть журнал за 20.11.2026": "20"
    - button "Открыть журнал за 21.11.2026": "21"
    - button "Открыть журнал за 22.11.2026": "22"
    - button "Открыть журнал за 23.11.2026": "23"
    - button "Открыть журнал за 24.11.2026": "24"
    - button "Открыть журнал за 25.11.2026": "25"
    - button "Открыть журнал за 26.11.2026": "26"
    - button "Открыть журнал за 27.11.2026": "27"
    - button "Открыть журнал за 28.11.2026": "28"
    - button "Открыть журнал за 29.11.2026": "29"
    - button "Открыть журнал за 30.11.2026": "30"
- separator "Изменить ширину боковой панели"
- main:
  - heading "Адрес не найден" [level=1]
  - paragraph:
    - text: Дня журнала
    - code: 2026-11-04
    - text: не существует. Переход по адресу ничего не создаёт — откройте дату в календаре слева.
  - paragraph:
    - link "Лента журнала":
      - /url: /journal
    - text: ·
    - link "Все страницы":
      - /url: /pages
```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test';
  2  | import type { APIRequestContext } from '@playwright/test';
  3  | 
  4  | // Red baseline for add-sidebar-resize S14 (task 1.6): the operator moves «Формат дат журнала» and
  5  | // the storage lines («Локальный граф», «Данные хранятся на этом компьютере») onto a settings page
  6  | // that opens from the More menu's «Настройки» entry at the first-party /settings address. Today the
  7  | // menu entry is an inert disabled button, /settings resolves to nothing, the select lives in the
  8  | // sidebar and the facts live in the sidebar footer — every scenario below fails on its defect.
  9  | 
  10 | const readSnapshot = async (request: APIRequestContext) =>
  11 |   (await request.post('/local/editor', { data: 'null', headers: { 'Content-Type': 'application/json' } })).json();
  12 | 
  13 | const dayTitle = (page: import('@playwright/test').Page) => page.locator('[data-journal-date]');
  14 | const todayIso = (() => {
  15 |   const d = new Date();
  16 |   return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  17 | })();
  18 | const isoToDayMonthYear = (iso: string): string => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
  19 | 
  20 | test.describe(() => {
  21 |   test.use({ viewport: { width: 1280, height: 720 } });
  22 | 
  23 |   test('меню «Ещё» открывает страницу настроек по адресу /settings', async ({ page }) => {
  24 |     test.setTimeout(120_000);
  25 |     await page.goto('/');
  26 |     await page.getByRole('button', { name: 'Ещё' }).click();
  27 |     await page.getByRole('menuitem', { name: 'Настройки' }).click();
  28 |     await expect(page, 'адрес настроек — первосторонний /settings').toHaveURL(/\/settings$/);
  29 |     await expect(page.locator('.settings'), 'экран настроек отрисован').toBeVisible();
  30 |     await expect(page.locator('.screen-title'), 'заголовок экрана').toHaveText('Настройки');
  31 |   });
  32 | 
  33 |   test('формат дат журнала выбирается в настройках и перекрашивает день без записи в граф', async ({ page }) => {
  34 |     test.setTimeout(120_000);
  35 |     await page.goto('/');
  36 |     await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
  37 |     await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
  38 |     await expect.poll(() => dayTitle(page).getAttribute('data-journal-date'), { timeout: 10_000 }).toBe(todayIso);
  39 |     const revisionBefore = (await readSnapshot(page.request)).snapshot.revision as number;
  40 | 
  41 |     // Контракт: выбор живёт на странице настроек, а не в сайдбаре.
  42 |     await page.getByRole('button', { name: 'Ещё' }).click();
  43 |     await page.getByRole('menuitem', { name: 'Настройки' }).click();
  44 |     await expect(page).toHaveURL(/\/settings$/);
  45 | 
  46 |     const format = page.getByLabel('Формат дат журнала');
  47 |     await expect(format, 'формат дат журнала живёт на настройках').toBeVisible();
  48 |     await format.selectOption('DD.MM.YYYY');
  49 | 
  50 |     // Возврат к открытому дню назадом по истории: презентация уже другая, граф не тронут.
  51 |     await page.goBack();
> 52 |     await expect(dayTitle(page)).toHaveText(isoToDayMonthYear(todayIso));
     |                                  ^ Error: expect(locator).toHaveText(expected) failed
  53 |     const after = await readSnapshot(page.request);
  54 |     expect(after.snapshot.revision, 'ни одной транзакции из настройки').toBe(revisionBefore);
  55 | 
  56 |     await page.reload();
  57 |     await expect(dayTitle(page), 'выбор переживает перезагрузку').toHaveText(isoToDayMonthYear(todayIso));
  58 | 
  59 |     await page.getByRole('button', { name: 'Ещё' }).click();
  60 |     await page.getByRole('menuitem', { name: 'Настройки' }).click();
  61 |     await expect(page.getByLabel('Формат дат журнала')).toHaveValue('DD.MM.YYYY');
  62 |     const reloaded = await readSnapshot(page.request);
  63 |     expect(reloaded.snapshot.revision).toBe(revisionBefore);
  64 |   });
  65 | 
  66 |   test('факты хранения переехали из сайдбара на страницу настроек', async ({ page }) => {
  67 |     test.setTimeout(120_000);
  68 |     await page.goto('/');
  69 |     await expect(page.locator('.sidebar footer'), 'у сайдбара больше нет футера').toHaveCount(0);
  70 |     await expect(page.locator('.sidebar').getByText('Локальный граф')).toHaveCount(0);
  71 | 
  72 |     await page.getByRole('button', { name: 'Ещё' }).click();
  73 |     await page.getByRole('menuitem', { name: 'Настройки' }).click();
  74 |     await expect(page).toHaveURL(/\/settings$/);
  75 | 
  76 |     const storage = page.locator('.settings .settings-storage');
  77 |     await expect(storage, 'строка локального графа на настройках').toContainText('Локальный граф');
  78 |     await expect(storage).toContainText('Данные хранятся на этом компьютере');
  79 |     await expect(storage.locator('.status-dot'), 'статус-точка при строке графа').toHaveCount(1);
  80 |   });
  81 | });
  82 | 
```