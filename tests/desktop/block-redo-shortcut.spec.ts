import {test, expect, _electron, type ElectronApplication, type Page} from '@playwright/test';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {createRichTable} from '@tessera-ts/domain';
import {groupedControl} from '../support/editor-menu.js';
import {ProjectJournalDriver} from '../support/project-journal-ui.js';

async function openPage(app: ElectronApplication, path: string): Promise<Page> {
  const page = await app.firstWindow();
  await expect(page.locator('.topbar')).toBeVisible();
  await app.evaluate(({BrowserWindow}) => {
    const window = BrowserWindow.getAllWindows()[0]!;
    window.setMinimumSize(700, 190);
    window.setContentSize(760, 190);
  });
  if (page.url() !== path) await new ProjectJournalDriver(page).go(path);
  await expect(page.getByRole('textbox', {name:'Название страницы', exact:true})).toHaveValue('Empty table redo');
  const sidebar = page.getByRole('button', {name:'Показать/скрыть левый сайдбар', exact:true});
  if (await sidebar.getAttribute('aria-expanded') === 'true') await sidebar.click();
  await expect.poll(() => page.evaluate(() => [innerWidth, innerHeight])).toEqual([760, 190]);
  return page;
}

for (const undoAgain of [false, true]) {
  test(undoAgain
    ? 'page Ctrl+Z without changing focus restores the same block after redo and restart'
    : 'page Ctrl+Shift+Z repeats removal of an empty table block and survives restart', async () => {
    const profile = mkdtempSync(join(tmpdir(), 'tessera-block-redo-'));
    const launch = () => _electron.launch({
      args:[resolve('dist/desktop/main.mjs')],
      env:{...process.env, TESSERA_USER_DATA:profile, TESSERA_GRAPH_PATH:join(profile, 'graph.sqlite')},
    });
    let app = await launch();
    try {
      const start = await app.firstWindow();
      await expect(start.locator('.topbar')).toBeVisible();
      const seed = new ProjectJournalDriver(start);
      const root = (await seed.legacy({kind:'page.create', title:'Empty table redo'})).focus!;
      const original = {type:'doc', schema:1, content:[createRichTable({rows:1, columns:1, headers:'none'})]};
      const id = (await seed.legacy({kind:'block.insert', parent:root, content:'', document:original})).focus!;
      const path = 'tessera://app/pages/' + root;
      const page = await openPage(app, path);
      const driver = new ProjectJournalDriver(page);
      const host = page.locator('[data-testid="block-row"][data-uuid="' + id + '"]');
      const outline = page.getByLabel('Блоки страницы', {exact:true});
      const editor = host.locator('.rich-block[contenteditable=true]');
      const state = () => driver.snapshot();

      await host.locator('.rich-readonly td').click();
      await expect(editor).toBeFocused();
      await page.keyboard.press('Control+Shift+P');
      await expect(groupedControl(page, 'toolbar', {name:'Меню редактирования'})).toBeVisible();
      await groupedControl(host, 'button', {name:'Удалить таблицу', exact:true}).click();
      await expect(editor.locator('table')).toHaveCount(0);
      await editor.press('Control+Enter');
      await expect(host).toHaveCount(0);
      await expect.poll(async () => (await state()).blocks.some(block => block.uuid === id)).toBe(false);

      await page.getByRole('button', {name:'↶ Отменить', exact:true}).press('Control+z');
      await expect(host.locator('.rich-readonly td')).toHaveText('');
      await expect(host.locator('th')).toHaveCount(0);
      const redo = page.getByRole('button', {name:'↷ Повторить', exact:true});
      await expect(redo).toBeEnabled();
      const beforeRedo = await state();
      expect(beforeRedo.blocks.find(block => block.uuid === id)?.document).toEqual(original);

      const title = page.getByRole('textbox', {name:'Название страницы', exact:true});
      await title.press('Control+Shift+z');
      await expect(title).toBeFocused();
      await expect(redo).toBeEnabled();
      expect(await state()).toEqual(beforeRedo);

      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
      await page.keyboard.press('Control+Shift+z');
      await expect.poll(async () => (await state()).blocks.some(block => block.uuid === id)).toBe(false);
      expect((await state()).revision).toBe(beforeRedo.revision + 1);
      await expect(outline.getByTestId('block-row')).toHaveCount(0);

      if (undoAgain) {
        await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
        await page.keyboard.press('Control+z');
        await expect(host.locator('.rich-readonly td')).toHaveCount(1);
        await expect(host.locator('.rich-readonly td')).toHaveText('');
        await expect(host.locator('th')).toHaveCount(0);
        const restored = await state();
        expect(restored.revision).toBe(beforeRedo.revision + 2);
        const previousBlock = beforeRedo.blocks.find(block => block.uuid === id)!;
        expect(restored.blocks.find(block => block.uuid === id)).toMatchObject({
          uuid:id, parent:previousBlock.parent, page:root, order:previousBlock.order, document:original,
        });
      }
      const beforeClose = await state();
      const oldProcess = app.process();
      await app.close();
      expect(oldProcess.exitCode !== null || oldProcess.signalCode !== null).toBe(true);
      app = await launch();
      expect(app.process().pid).not.toBe(oldProcess.pid);
      const reopened = await openPage(app, path);
      const persisted = await new ProjectJournalDriver(reopened).snapshot();
      expect(persisted.pages.some(entry => entry.uuid === root)).toBe(true);
      if (undoAgain) {
        expect(persisted.blocks.find(block => block.uuid === id)).toEqual(beforeClose.blocks.find(block => block.uuid === id));
        const table = reopened.locator('[data-testid="block-row"][data-uuid="' + id + '"] .rich-readonly table');
        await expect(table).toHaveCount(1);
        await expect(table.locator('tr')).toHaveCount(1);
        await expect(table.locator('td')).toHaveCount(1);
        await expect(table.locator('td')).toHaveText('');
        await expect(table.locator('th')).toHaveCount(0);
      } else {
        expect(persisted.blocks.some(block => block.uuid === id)).toBe(false);
      }
      await expect(reopened.getByLabel('Блоки страницы', {exact:true}).getByTestId('block-row')).toHaveCount(undoAgain ? 1 : 0);
    } finally {
      await app.close();
    }
  });
}
