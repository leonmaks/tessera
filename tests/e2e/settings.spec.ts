import { expect, test } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import { ProjectJournalDriver } from '../support/project-journal-ui.js';

// Red baseline for add-sidebar-resize S14 (task 1.6): the operator moves «Формат дат журнала» and
// the storage lines («Локальный граф», «Данные хранятся на этом компьютере») onto a settings page
// that opens from the More menu's «Настройки» entry at the first-party /settings address. Today the
// menu entry is an inert disabled button, /settings resolves to nothing, the select lives in the
// sidebar and the facts live in the sidebar footer — every scenario below fails on its defect.

const readSnapshot = async (request: APIRequestContext) =>
  (await request.post('/local/editor', { data: 'null', headers: { 'Content-Type': 'application/json' } })).json();

const dayTitle = (page: import('@playwright/test').Page) => page.locator('[data-journal-date]');
const todayIso = (() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
})();
const isoToDayMonthYear = (iso: string): string => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

test.describe(() => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('меню «Ещё» открывает страницу настроек по адресу /settings', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');
    await page.getByRole('button', { name: 'Ещё' }).click();
    await page.getByRole('menuitem', { name: 'Настройки' }).click();
    await expect(page, 'адрес настроек — первосторонний /settings').toHaveURL(/\/settings$/);
    await expect(page.locator('.settings'), 'экран настроек отрисован').toBeVisible();
    await expect(page.locator('.screen-title'), 'заголовок экрана').toHaveText('Настройки');
  });

  test('формат дат журнала выбирается в настройках и перекрашивает день без записи в граф', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
    await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
    await expect.poll(() => dayTitle(page).getAttribute('data-journal-date'), { timeout: 10_000 }).toBe(todayIso);
    // Leaving an opened empty day legitimately removes it. This presentation-only
    // check starts with saved content so its revision excludes that lifecycle operation.
    const driver = new ProjectJournalDriver(page);
    const day = (await driver.snapshot()).pages.find(candidate => candidate.journalDate === todayIso);
    if (!day) throw new Error('Expected the opened canonical journal day');
    const content = 'Заметка для проверки формата даты';
    const note = await driver.legacy({ kind: 'block.insert', parent: day.uuid, content });
    await expect.poll(async () => (await driver.snapshot()).blocks.find(block => block.uuid === note.focus)?.content).toBe(content);
    await expect(page.locator(`[data-block="${note.focus}"]`).first()).toContainText(content);
    const revisionBefore = (await readSnapshot(page.request)).snapshot.revision as number;

    // Контракт: выбор живёт на странице настроек, а не в сайдбаре.
    await page.getByRole('button', { name: 'Ещё' }).click();
    await page.getByRole('menuitem', { name: 'Настройки' }).click();
    await expect(page).toHaveURL(/\/settings$/);

    const format = page.getByLabel('Формат дат журнала');
    await expect(format, 'формат дат журнала живёт на настройках').toBeVisible();
    await format.selectOption('DD.MM.YYYY');

    // Возврат к открытому дню назадом по истории: презентация уже другая, граф не тронут.
    await page.goBack();
    await expect(dayTitle(page)).toHaveText(isoToDayMonthYear(todayIso));
    const after = await readSnapshot(page.request);
    expect(after.snapshot.revision, 'ни одной транзакции из настройки').toBe(revisionBefore);

    await page.reload();
    await expect(dayTitle(page), 'выбор переживает перезагрузку').toHaveText(isoToDayMonthYear(todayIso));

    await page.getByRole('button', { name: 'Ещё' }).click();
    await page.getByRole('menuitem', { name: 'Настройки' }).click();
    await expect(page.getByLabel('Формат дат журнала')).toHaveValue('DD.MM.YYYY');
    const reloaded = await readSnapshot(page.request);
    expect(reloaded.snapshot.revision).toBe(revisionBefore);
  });

  test('факты хранения переехали из сайдбара на страницу настроек', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');
    await expect(page.locator('.sidebar footer'), 'у сайдбара больше нет футера').toHaveCount(0);
    await expect(page.locator('.sidebar').getByText('Локальный граф')).toHaveCount(0);

    await page.getByRole('button', { name: 'Ещё' }).click();
    await page.getByRole('menuitem', { name: 'Настройки' }).click();
    await expect(page).toHaveURL(/\/settings$/);

    const storage = page.locator('.settings .settings-storage');
    await expect(storage, 'строка локального графа на настройках').toContainText('Локальный граф');
    await expect(storage).toContainText('Данные хранятся на этом компьютере');
    await expect(storage.locator('.status-dot'), 'статус-точка при строке графа').toHaveCount(1);
  });
});
