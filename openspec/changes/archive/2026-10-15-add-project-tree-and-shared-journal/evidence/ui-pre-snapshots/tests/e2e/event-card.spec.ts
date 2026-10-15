import { test, expect } from '@playwright/test';
import { ProjectJournalDriver } from '../support/project-journal-ui.js';
test('PJ29/30/31 universal fields share canonical Minutes and use reference labels', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const a = await d.project(`Card A ${Date.now()}`); const b = await d.project(`Card B ${Date.now()}`);
  const e = await d.capture('meeting', [a, b]); const u = (await d.legacy({ kind: 'page.create', title: `Участник ${Date.now()}` })).focus!;
  await d.go(`/projects/${b}/journal/${e.uuid}`); const before = await d.snapshot();
  const minutes = page.getByRole('button', { name: 'Развернуть поле Протокол', exact: true }); await minutes.focus(); await minutes.press('Space');
  await d.save(e.minutesBody!, 'Решили начать');
  await page.getByRole('combobox', { name: 'Добавить участника', exact: true }).selectOption(u);
  await expect.poll(async () => (await d.event(e.uuid)).participants).toEqual([u]);
  await d.legacy({ kind: 'page.rename', uuid: u, title: 'Новый участник' }); await page.reload(); await expect(page.locator('main')).toContainText('Новый участник');
  await d.go(`/projects/${a}/journal/${e.uuid}`); await page.getByRole('button', { name: 'Развернуть поле Протокол', exact: true }).click(); await expect(d.body(e.minutesBody!)).toHaveText('Решили начать');
  expect((await d.snapshot()).blocks.map(b => b.uuid)).toEqual(before.blocks.map(b => b.uuid));
});

test('PJ55 inline initiative creation/link commits once and retains card context', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const e = await d.capture(); await d.go(`/events/${e.uuid}`); const before = await d.snapshot();
  await page.getByRole('textbox', { name: 'Название новой темы', exact: true }).fill(`New Topic ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать и связать', exact: true }).click();
  await expect.poll(async () => (await d.event(e.uuid)).projects.length).toBe(1);
  expect((await d.snapshot()).revision).toBe(before.revision + 1); await expect(page).toHaveURL(new RegExp(`/events/${e.uuid}$`)); await expect(d.body(e.body)).toHaveText('Общие заметки');
});

test('PJ09/10 scoped unlink saves latest body, returns to that journal and preserves other links', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const aName = `Unlink A ${Date.now()}`; const a = await d.project(aName); const b = await d.project(`Unlink B ${Date.now()}`);
  const e = await d.capture('meeting', [a,b]); await d.go(`/projects/${a}/journal/${e.uuid}`);
  await d.edit(e.body, 'Последнее слово перед отвязкой!');
  await page.getByRole('button', { name: `Убрать из проекта ${aName}`, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/projects/${a}/journal$`));
  expect((await d.event(e.uuid)).projects).toEqual([b]); expect((await d.snapshot()).blocks.find(block => block.uuid === e.body)?.content).toBe('Последнее слово перед отвязкой!');
  expect((await d.journal({kind:'project',uuid:a})).rows).toEqual([]);
  expect((await d.journal({kind:'project',uuid:b})).rows.filter(row => row.eventUuid === e.uuid)).toHaveLength(1);
});
