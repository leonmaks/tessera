import {test, expect, _electron as electron} from '@playwright/test';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {createRichTable, type EditorSnapshot} from '@tessera-ts/domain';
import {ProjectJournalDriver} from '../support/project-journal-ui.js';

const durable = ({canUndo: _undo, canRedo: _redo, ...graph}: EditorSnapshot) => graph;
const paragraph = (text: string) => ({type: 'paragraph', content: [{type: 'text', text}]});

for (const surface of ['page', 'journal', 'event'] as const) {
 test(`TVH10 desktop ${surface} restores table position and keeps an empty table across restart`, async () => {
  test.setTimeout(60_000);
  const profile = mkdtempSync(join(tmpdir(), 'tessera-table-panel-space-'));
  const launch = () => electron.launch({
   args: [resolve('dist/desktop/main.mjs')],
   env: {...process.env, TESSERA_USER_DATA: profile},
  });
  let app = await launch();
  try {
   let page = await app.firstWindow();
   await expect(page.locator('.topbar')).toBeVisible();
   let driver = new ProjectJournalDriver(page);
   await driver.go('tessera://app/journal');
   let id: string;
   let path: string;
   if (surface === 'event') {
    const event = await driver.capture('note');
    id = event.body;
    path = `/events/${event.uuid}`;
   } else {
    const root = (await driver.legacy(surface === 'journal'
     ? {kind: 'journal.open', date: '2042-06-15'}
     : {kind: 'page.create', title: 'Table panel desktop'})).focus!;
    id = (await driver.legacy({kind: 'block.insert', parent: root, content: 'Seed'})).focus!;
    path = surface === 'journal' ? '/journal/2042-06-15' : `/pages/${root}`;
   }
   await driver.legacy({kind: 'block.content.set', uuid: id, document: {
    type: 'doc', schema: 1, content: [
     paragraph('Intro'), createRichTable({rows: 1, columns: 1, headers: 'both'}),
     ...Array.from({length: 40}, (_, i) => paragraph(`Following paragraph ${i + 1}`)),
    ],
   }});
   await driver.go(`tessera://app${path}`);
   const host = () => page.locator(`[data-testid=block-row][data-uuid="${id}"]`);
   const controls = () => page.locator(`[data-table-owner-block="${id}"]`);
   await host().locator('.rich-readonly > p').first().click();
   await host().locator('th p').click();
   const table = host().locator('table');
   await table.evaluate(el => {
    const pane = el.closest('main')!;
    pane.scrollTop += Math.max(0, el.getBoundingClientRect().top - pane.getBoundingClientRect().top - 16);
   });
   await table.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
   const before = await driver.snapshot();
   const initial = await table.boundingBox();
   expect(initial).not.toBeNull();
   expect(initial!.y).toBeLessThan(150);
   const trigger = controls().locator('[data-table-view-trigger]');
   await trigger.press('Enter');
   const panel = controls().getByRole('dialog');
   await expect(panel).toBeVisible();
   const reserved = () => table.evaluate(el => parseFloat(getComputedStyle(el.closest('.tableWrapper')!).getPropertyValue('--rich-table-space')) || 0);
   await expect.poll(reserved).toBeGreaterThan(0);
   await page.keyboard.press('Escape');
   await expect(panel).toHaveCount(0);
   expect(await reserved()).toBe(0);
   expect(Math.abs((await table.boundingBox())!.y - initial!.y)).toBeLessThanOrEqual(1);
   expect(await driver.snapshot()).toEqual(before);
   await trigger.press('Enter');
   await expect.poll(reserved).toBeGreaterThan(0);
   await app.close();
   app = await launch();
   page = await app.firstWindow();
   await expect(page.locator('.topbar')).toBeVisible();
   driver = new ProjectJournalDriver(page);
   await driver.go(`tessera://app${path}`);
   await expect(host().locator('table')).toHaveCount(1);
   await expect(page.getByRole('dialog')).toHaveCount(0);
   await expect(page.locator('style[data-table-space]')).toHaveCount(0);
   expect(durable(await driver.snapshot())).toEqual(durable(before));
  } finally {
   try { await app.evaluate(({app}) => app.exit()); } catch { /* The isolated app may already have exited. */ }
  }
 });
}
