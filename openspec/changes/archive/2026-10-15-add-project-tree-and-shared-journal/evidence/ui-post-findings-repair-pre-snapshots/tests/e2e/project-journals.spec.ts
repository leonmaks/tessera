import { test, expect } from '@playwright/test';
import { ProjectJournalDriver, D } from '../support/project-journal-ui.js';

test('project tree groups shared task references by their distinct journal dates', async ({ page }) => {
  const d = new ProjectJournalDriver(page);const p=await d.project(`Date tree ${Date.now()}`);const e=await d.capture('task',[p]);
  await d.semantic({kind:'event.task-set',uuid:e.uuid,deadline:'2031-03-25'});const before=await d.snapshot();
  await d.go(`/projects/${p}/journal`);
  for(const date of [D,'2031-03-25'])await expect(page.locator(`.project-tree [data-journal-date="${date}"] [data-event-reference="${e.uuid}"]`)).toBeVisible();
  expect(await d.snapshot()).toEqual(before);
});

test('general journal with canonical events does not show the initial empty-state invitation', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const e=await d.capture();await d.go('/journal');await expect(d.row(e.uuid)).toBeVisible();
  await expect(page.locator('main .empty')).toHaveCount(0);
});

test('PJ01 real ready empty catalog offers creation without a graph mutation', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const before = await d.snapshot(); await d.go('/projects');
  await expect(page.getByRole('button', { name: 'Создать проект', exact: true })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('Раздел проектов пока недоступен');
  expect(await d.snapshot()).toEqual(before);
});

test('PJ02/03/05 tree controls preserve canonical project identity and expose a virtual journal', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const g = await d.project(`Группа ${Date.now()}`, 'group'); const p = await d.project(`Инициатива ${Date.now()}`, 'initiative', g);
  await d.go('/projects');
  await page.getByRole('button', { name: new RegExp('Развернуть.*Группа') }).click();
  await expect(page.locator(`.project-tree [data-project="${p}"]`)).toBeVisible();
  await d.follow(`/projects/${p}`); await page.getByRole('button', { name: 'Преобразовать в проект' }).click();
  await expect(page.locator('main')).toContainText('Проект');
  await d.follow(`/projects/${p}/journal`); const before = await d.snapshot(); await page.reload();
  await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toBeVisible(); expect(await d.snapshot()).toEqual(before);
});

for (const kind of ['meeting', 'task', 'note'] as const) test(`PJ08 ${kind} one UUID and body in general/A/B/Knowledge`, async ({ page }) => {
  const d = new ProjectJournalDriver(page); const a = await d.project(`A ${Date.now()}`); const b = await d.project(`B ${Date.now()}`); const e = await d.capture(kind, [a, b]);
  const before = await d.snapshot();
  for (const path of [`/events/${e.uuid}`, `/projects/${a}/journal/${e.uuid}`, `/projects/${b}/journal/${e.uuid}`, `/pages/${e.uuid}`]) {
    await d.go(path); await expect(d.body(e.body)).toContainText('Общие заметки');
    expect((await d.snapshot()).blocks.filter(block => block.page === e.uuid)).toEqual(before.blocks.filter(block => block.page === e.uuid));
  }
  expect(await d.snapshot()).toEqual(before);
});

test('PJ22/23/43/44 task roles and direct/descendant filters are read-only and future capture creates no day', async ({ page }) => {
  const d = new ProjectJournalDriver(page); const p = await d.project(`Parent ${Date.now()}`); const q = await d.project(`Child ${Date.now()}`, 'project', p);
  const t = await d.capture('task', [p, q]); await d.semantic({ kind: 'event.task-set', uuid: t.uuid, scheduled: D, deadline: '2031-03-25' });
  const descendantOnly = await d.capture('note', [q], 'Только дочерний проект');
  await d.go(`/projects/${p}/journal`); await page.getByLabel('С даты', { exact: true }).fill(D); await page.getByLabel('По дату', { exact: true }).fill('2031-03-25');
  await expect(d.row(t.uuid)).toHaveCount(2); await expect(d.row(descendantOnly.uuid)).toHaveCount(0); const before = await d.snapshot();
  await page.getByRole('checkbox', { name: 'Включая вложенные проекты' }).check(); await expect(d.row(t.uuid)).toHaveCount(2); await expect(d.row(descendantOnly.uuid)).toHaveCount(1);
  await page.getByRole('checkbox', { name: 'Включая вложенные проекты' }).uncheck(); await expect(d.row(descendantOnly.uuid)).toHaveCount(0); await expect(d.row(t.uuid)).toHaveCount(2);
  await expect(d.row(t.uuid).first()).toContainText('Срок'); expect(await d.snapshot()).toEqual(before);
  await page.getByLabel('Дата новой записи', { exact: true }).fill('2031-04-12'); expect(await d.snapshot()).toEqual(before);
  const pending = await d.quick('task', 'Будущая работа'); const e = await d.readyEvent(pending.body, 'Будущая работа');
  expect((await d.event(e.uuid)).recordingDate).toBe('2031-04-12'); expect((await d.snapshot()).pages.some(p => p.journalDate === '2031-04-12')).toBe(false);
});
