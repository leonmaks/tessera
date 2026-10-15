import { test, expect } from '@playwright/test';
import { ProjectJournalDriver } from '../support/project-journal-ui.js';
test('PJ37/38/39 direct project/event routes survive reload and scope mismatch cannot link', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const p = await d.project(`Routes ${Date.now()}`); const e = await d.capture('note', [p]); const foreign = await d.capture(); const before = await d.snapshot();
  for (const path of [`/projects/${p}`, `/projects/${p}/journal`, `/projects/${p}/journal/${e.uuid}`, `/events/${e.uuid}`]) {
    await d.go(path); await page.reload(); await expect(page.locator('main')).not.toContainText('Адрес не найден');
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    if (path === `/projects/${p}`) await expect(page.locator(`main [data-project-overview="${p}"]`)).toBeVisible();
    else if (path === `/projects/${p}/journal`) { await expect(page.locator(`main [data-project-journal="${p}"]`)).toBeVisible(); await expect(d.row(e.uuid)).toBeVisible(); }
    else { await expect(d.card(e.uuid)).toBeVisible(); await expect(d.body(e.body)).toHaveText('Общие заметки'); }
  }
  await d.go(`/projects/${p}/journal/${foreign.uuid}`); await expect(page.locator('.not-found')).toContainText('не связано');
  await expect(page.getByRole('link', { name: 'Открыть событие', exact: true })).toHaveAttribute('href', `/events/${foreign.uuid}`);
  expect(await d.snapshot()).toEqual(before);
});
test('PJ40 project search and preferences restore without activating editors', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const p = await d.project(`Preference ${Date.now()}`); await d.go(`/projects/${p}/journal`);
  await page.getByRole('combobox', { name: 'Виды событий', exact: true }).selectOption('meeting'); await page.getByLabel('С даты', { exact: true }).fill('2031-03-19');
  await page.getByRole('button', { name: 'Поиск на панели' }).click(); await expect(page.getByRole('textbox', { name: 'Поиск', exact: true })).toBeFocused();
  await page.reload(); await expect(page.getByRole('combobox', { name: 'Виды событий', exact: true })).toHaveValue('meeting');
  await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
});
