import {test, expect, _electron, type ElectronApplication, type Page} from '@playwright/test';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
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
  await expect(page.getByRole('textbox', {name:'Название страницы', exact:true})).toHaveValue('История пустой таблицы');
  const sidebar = page.getByRole('button', {name:'Показать/скрыть левый сайдбар', exact:true});
  if (await sidebar.getAttribute('aria-expanded') === 'true') await sidebar.click();
  await expect(sidebar).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('aside.sidebar')).toHaveClass(/\bclosed\b/);
  await expect.poll(() => page.locator('aside.sidebar').evaluate(element => element.getBoundingClientRect().right)).toBeLessThanOrEqual(50);
  await expect.poll(() => page.evaluate(() => [innerWidth, innerHeight])).toEqual([760, 190]);
  return page;
}

test('Ctrl+Z after a full restart re-removes the restored empty table block', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-persistent-editor-history-'));
  const launch = () => _electron.launch({
    args:[resolve('dist/desktop/main.mjs')],
    env:{...process.env, TESSERA_USER_DATA:profile, TESSERA_GRAPH_PATH:join(profile, 'graph.sqlite')},
  });
  const evidence = process.env.TESSERA_UNDO_SCREENSHOTS;
  if (evidence) mkdirSync(evidence, {recursive:true});
  async function capture(page: Page, name: string) {
    if (evidence) await page.screenshot({path:join(evidence, name + '.png')});
  }
  let app = await launch();
  async function restart(path: string) {
    const stopped = app.process();
    await app.close();
    expect(stopped.exitCode !== null || stopped.signalCode !== null).toBe(true);
    app = await launch();
    expect(app.process().pid).not.toBe(stopped.pid);
    return openPage(app, path);
  }
  try {
    const initial = await app.firstWindow();
    await expect(initial.locator('.topbar')).toBeVisible();
    const seed = new ProjectJournalDriver(initial);
    const root = (await seed.legacy({kind:'page.create', title:'История пустой таблицы'})).focus!;
    const original = {type:'doc', schema:1, content:[createRichTable({rows:1, columns:1, headers:'none'})]};
    const id = (await seed.legacy({kind:'block.insert', parent:root, content:'', document:original})).focus!;
    const path = 'tessera://app/pages/' + root;
    const block = '[data-testid="block-row"][data-uuid="' + id + '"]';
    const page = await openPage(app, path);
    const driver = new ProjectJournalDriver(page);
    const host = page.locator(block);
    const editor = host.locator('.rich-block[contenteditable=true]');
    await host.locator('.rich-readonly td').click();
    await expect(editor).toBeFocused();
    await page.keyboard.press('Control+Shift+P');
    await expect(groupedControl(page, 'toolbar', {name:'Меню редактирования'})).toBeVisible();
    await groupedControl(host, 'button', {name:'Удалить таблицу', exact:true}).click();
    await editor.press('Control+Enter');
    await expect(host).toHaveCount(0);

    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await page.keyboard.press('Control+z');
    await expect(host.locator('.rich-readonly td')).toHaveText('');
    await page.keyboard.press('Control+Shift+z');
    await expect(host).toHaveCount(0);
    await page.keyboard.press('Control+z');
    await expect(host.locator('.rich-readonly td')).toHaveText('');
    const restored = await driver.snapshot();
    expect(restored.blocks.find(entry => entry.uuid === id)?.document).toEqual(original);

    const reopened = await restart(path);
    const reopenedDriver = new ProjectJournalDriver(reopened);
    const table = reopened.locator(block + ' .rich-readonly table');
    await expect(table.locator('td')).toHaveText('');
    await expect(table.locator('th')).toHaveCount(0);
    await expect.poll(async () => (await reopenedDriver.snapshot()).canUndo).toBe(true);
    expect(await reopenedDriver.snapshot()).toEqual(restored);
    await table.evaluate(el => el.scrollIntoView({block:'center'}));
    await expect(table).toBeInViewport({ratio:.99});
    await capture(reopened, '01-restored-table-after-restart');

    await reopened.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await expect.poll(() => reopened.evaluate(() => document.activeElement === document.body)).toBe(true);
    await reopened.keyboard.press('Control+z');
    await expect(reopened.locator(block)).toHaveCount(0);
    const removed = await reopenedDriver.snapshot();
    expect(removed.revision).toBe(restored.revision + 1);
    expect(removed.blocks.some(entry => entry.uuid === id)).toBe(false);
    const addBlock = (window:Page) => window.getByRole('button', {name:'+ Добавить блок', exact:true});
    await addBlock(reopened).scrollIntoViewIfNeeded();
    await capture(reopened, '02-removed-by-ctrl-z-after-restart');

    const checked = await restart(path);
    expect(await new ProjectJournalDriver(checked).snapshot()).toEqual(removed);
    await expect(checked.locator(block)).toHaveCount(0);
    await addBlock(checked).scrollIntoViewIfNeeded();
    await capture(checked, '03-removed-after-next-restart');
  } finally {
    await app.close();
  }
});
