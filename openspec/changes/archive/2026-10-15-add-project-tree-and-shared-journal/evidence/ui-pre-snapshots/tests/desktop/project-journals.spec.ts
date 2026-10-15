import { test, expect, _electron as electron } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { ProjectJournalDriver } from '../support/project-journal-ui.js';

test('PJ37 Electron literal project/event routes retain canonical UUIDs through reload and restart', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-project-desktop-'));
  const launch = () => electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: { ...process.env, TESSERA_USER_DATA: profile } });
  let app = await launch();
  try {
    let page = await app.firstWindow(); let d = new ProjectJournalDriver(page); await d.go('tessera://app/projects');
    const p = await d.project('Desktop Project'); const e = await d.capture('meeting', [p], 'Общий desktop текст');
    for (const path of [`/projects/${p}`, `/projects/${p}/journal`, `/projects/${p}/journal/${e.uuid}`, `/events/${e.uuid}`]) {
      await d.go(`tessera://app${path}`); await page.reload(); await expect(page.locator('main')).not.toContainText('Адрес не найден');
      if (path === `/projects/${p}`) await expect(page.locator(`main [data-project-overview="${p}"]`)).toBeVisible();
      else if (path === `/projects/${p}/journal`) { await expect(page.locator(`main [data-project-journal="${p}"]`)).toBeVisible(); await expect(d.row(e.uuid)).toBeVisible(); }
      else { await expect(d.card(e.uuid)).toBeVisible(); await expect(d.body(e.body)).toHaveText('Общий desktop текст'); }
    }
    const before = await d.snapshot(); await app.close(); app = await launch(); page = await app.firstWindow(); d = new ProjectJournalDriver(page);
    await d.go(`tessera://app/events/${e.uuid}`); await expect(d.body(e.body)).toHaveText('Общий desktop текст'); expect(await d.snapshot()).toEqual(before);
  } finally { try { await app.evaluate(({ app }) => app.exit()); } catch { /* closed */ } }
});

test('PJ16/33 Electron close drains pending capture and restores latest text', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-project-close-'));
  const launch = () => electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: { ...process.env, TESSERA_USER_DATA: profile } });
  let app = await launch();
  try {
    let page = await app.firstWindow(); let d = new ProjectJournalDriver(page); await d.go('tessera://app/journal');
    const capture = await d.quick('note', 'Последняя буква!'); await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.close());
    await expect.poll(() => page.isClosed()).toBe(true); app = await launch(); page = await app.firstWindow(); d = new ProjectJournalDriver(page);
    await d.go('tessera://app/journal'); expect((await d.snapshot()).blocks.find(b => b.uuid === capture.body)?.content).toBe('Последняя буква!');
  } finally { try { await app.evaluate(({ app }) => app.exit()); } catch { /* closed */ } }
});
