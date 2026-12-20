import { test, expect, _electron as electron, chromium } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { createServer } from 'vite';
import { mkdtempSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { editorReplySchema } from '@tessera-ts/domain';
import { awaitSaved } from '../support/save-state.js';

const block = (page: Page, index = 0) => page.locator('[data-block]').nth(index);
const row = (page: Page, index = 0) => page.getByTestId('block-row').nth(index);
const rows = (page: Page) => page.getByTestId('block-row');
const activeEditor = (page: Page) => page.locator('[data-block][aria-label="Rich текст блока"]');
const snapshot = async (page: Page) => editorReplySchema.parse(await page.evaluate(async () => (await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'null' })).json())).snapshot;

/**
 * Activates a block through the shipped surface (click-to-edit) and returns the mounted TipTap
 * surface, so no keystroke can be delivered before the editor exists.
 */
async function activate(page: Page, index: number): Promise<Locator> {
  const uuid = await block(page, index).getAttribute('data-block');
  await block(page, index).click();
  const editor = page.locator(`[data-block="${uuid}"][aria-label="Rich текст блока"]`);
  await expect(editor).toHaveCount(1);
  await expect(editor).toBeFocused();
  return editor;
}

async function commit(page: Page, editor: Locator) {
  await editor.press('Control+Enter');
  await awaitSaved(page);
  await expect(activeEditor(page)).toHaveCount(0);
}

async function addBlock(page: Page) {
  await page.getByRole('button', { name: 'Добавить блок' }).click();
}

/** Collapsed caret offset inside its text node, used to prove an interior edit really is interior. */
const caretOffset = (page: Page) => page.evaluate(() => {
  const selection = document.getSelection();
  return selection && selection.isCollapsed && selection.anchorNode?.nodeType === Node.TEXT_NODE ? selection.anchorOffset : -1;
});

async function scenario(page: Page) {
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Parity');
  await page.getByRole('button', { name: 'Создать страницу' }).click();

  // Editing intent: an unmodified Enter adds a line INSIDE the block (TESSERA-RICH-BLOCK-KEYBOARD),
  // so the block tree only changes through explicit structural commands below.
  await addBlock(page);
  let editor = await activate(page, 0);
  await editor.pressSequentially('Hello world');
  await editor.press('Enter');
  await editor.pressSequentially('again');
  await expect(rows(page)).toHaveCount(1);
  await commit(page, editor);

  // A second pass edits at an interior caret (mirroring the green Control+Home case in
  // tests/e2e/working-editor.spec.ts), so logical-position coverage is not quietly lost. The caret
  // position is asserted before the edit, because an offset that silently drifted would turn this
  // step into an append and the comparison into a weaker test than it claims to be.
  editor = await activate(page, 0);
  await editor.press('Control+Home');
  await expect.poll(() => caretOffset(page)).toBe(0);
  for (let i = 0; i < 6; i++) await editor.press('ArrowRight', { delay: 40 });
  await expect.poll(() => caretOffset(page)).toBe(6);
  await editor.press('Delete');
  await commit(page, editor);
  await expect(block(page)).toHaveText('Hello orld\nagain');

  await addBlock(page);
  editor = await activate(page, 1);
  await editor.pressSequentially('Second block');
  await commit(page, editor);

  // Structural intent: nesting comes from the selection bar, not from Tab.
  await page.getByRole('button', { name: 'Выбрать блок', exact: true }).nth(1).click();
  await page.getByRole('button', { name: 'Вложить' }).click();
  await expect(row(page, 1)).toHaveAttribute('data-depth', '1');

  // Collapse intent: view state only, so it must not advance the graph revision.
  const before = await snapshot(page);
  const collapse = page.getByRole('button', { name: 'Свернуть блок', exact: true });
  await expect(collapse.first()).toBeEnabled();
  await collapse.first().click();
  await expect(page.locator('[data-block]')).toHaveCount(1);
  expect((await snapshot(page)).revision).toBe(before.revision);
  await page.getByRole('button', { name: 'Развернуть блок', exact: true }).first().click();
  await expect(page.locator('[data-block]')).toHaveCount(2);

  // History intent: the toolbar pair reverses and replays the structural command.
  await page.getByRole('button', { name: '↶ Отменить' }).click();
  await expect(row(page, 1)).toHaveAttribute('data-depth', '0');
  await page.getByRole('button', { name: '↷ Повторить' }).click();
  await expect(row(page, 1)).toHaveAttribute('data-depth', '1');

  // Movement intent: the nested subtree moves to another page through one semantic move.
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Destination');
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await expect(page.getByRole('textbox', { name: 'Название страницы', exact: true })).toHaveValue('Destination');
  // add-journal-and-pages-navigation (2.7): in both shells the navigator's address carrier is a real
  // link now; the compared intents and every assertion below are unchanged.
  await page.locator('.sidebar').getByRole('navigation').getByRole('link', { name: 'Parity' }).click();
  await page.getByRole('button', { name: 'Выбрать блок', exact: true }).first().click();
  await page.getByRole('combobox', { name: 'Переместить на страницу' }).selectOption({ label: 'Destination' });
  await expect(rows(page)).toHaveCount(0);

  // Search intent: the filtered list narrows AND the located page really lands the moved block.
  await page.getByRole('textbox', { name: 'Поиск' }).fill('again');
  await expect(page.locator('.sidebar').getByRole('navigation').getByRole('link')).toHaveCount(1);
  await page.locator('.sidebar').getByRole('navigation').getByRole('link').first().click();
  await expect(rows(page)).toHaveCount(2);
  await expect(block(page)).toContainText('Hello orld');

  // The compared state must not be allowed to degenerate: proved inside the shell, before the read
  // that feeds the cross-shell comparison, rather than only by the comparison itself.
  const state = await snapshot(page);
  const names = new Map([...state.pages, ...state.blocks].map(entity => [entity.uuid, entity.content]));
  expect(state.blocks.length).toBeGreaterThanOrEqual(2);
  expect(state.blocks.some(b => state.blocks.some(parent => parent.uuid === b.parent))).toBe(true);
  const moved = state.blocks.filter(b => names.get(b.page) === 'Destination');
  expect(moved.length).toBe(2);
  const edited = moved.find(b => b.content.startsWith('Hello'))?.content ?? '';
  expect(edited).toBe('Hello orld\nagain');
  return { revision: state.revision, pages: state.pages.map(p => p.content).sort(), blocks: state.blocks.map(b => ({ content: b.content, parent: names.get(b.parent), page: names.get(b.page) })).sort((a, b) => a.content.localeCompare(b.content)) };
}
test('cross-shell: identical editing, history, movement, search, collapse and export', async () => {
  test.setTimeout(180_000);
  const channel = process.env.TESSERA_BROWSER_CHANNEL ?? 'msedge';
  const dir = mkdtempSync(join(tmpdir(), 'tessera-cross-shell-'));
  const prior = process.env.TESSERA_GRAPH_PATH; process.env.TESSERA_GRAPH_PATH = join(dir, 'web.sqlite');
  const server = await createServer({ configFile: resolve('vite.config.ts'), root: resolve('apps/web'), server: { host: '127.0.0.1', port: 0 } });
  if (prior === undefined) delete process.env.TESSERA_GRAPH_PATH; else process.env.TESSERA_GRAPH_PATH = prior;
  await server.listen();
  const browser = await chromium.launch({ channel });
  console.log(`cross-shell web engine channel: ${channel} (engine version ${browser.version()})`);
  const app = await electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: { ...process.env, TESSERA_USER_DATA: join(dir, 'desktop') } });
  try {
    const web = await browser.newPage(); await web.goto(server.resolvedUrls!.local[0]!);
    const desktop = await app.firstWindow();
    expect(await scenario(desktop)).toEqual(await scenario(web));
    const output = join(dir, 'desktop.md');
    await app.evaluate(({ session }, output) => { session.defaultSession.once('will-download', (_event, item) => item.setSavePath(output)); }, output);
    // add-app-shell-nav-bar D8: export goes through the More menu in both shells; the parity
    // comparison is between identical downloaded artifacts, exactly as before.
    await desktop.getByRole('button', { name: 'Ещё' }).click();
    await desktop.getByRole('menuitem', { name: 'Экспорт страницы' }).click();
    const download = web.waitForEvent('download');
    await web.getByRole('button', { name: 'Ещё' }).click();
    await web.getByRole('menuitem', { name: 'Экспорт страницы' }).click();
    const downloaded = await download;
    await expect.poll(() => { try { return readFileSync(output, 'utf8'); } catch { return ''; } }).toBe(readFileSync((await downloaded.path())!, 'utf8'));
  } finally { try { await app.evaluate(({ app }) => app.exit()); } catch { /* closed */ } await browser.close(); await server.close(); }
});

test('desktop relaunch restores the active single-block journal tab and its day', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-journal-tabs-'));
  const launch = () => electron.launch({
    args: [resolve('dist/desktop/main.mjs')],
    env: { ...process.env, TESSERA_USER_DATA: profile },
  });
  let app = await launch();
  try {
    let page = await app.firstWindow();
    await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
    await addBlock(page);
    const editor = activeEditor(page);
    await editor.fill('Блок после перезапуска');
    await commit(page, editor);
    await row(page).locator('.journal-bullet').click();
    const activeTab = () => page.getByRole('tab', { name: 'Блок после перезапуска' });
    await expect(activeTab()).toHaveAttribute('aria-selected', 'true');
    const labels = await page.getByRole('tab').allTextContents();
    expect(labels).toEqual([expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), 'Блок после перезапуска']);
    const before = await snapshot(page);
    const closed = app.waitForEvent('close');
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]?.close(); });
    await closed;

    app = await launch();
    page = await app.firstWindow();
    await expect(page.getByRole('tab')).toHaveText(labels);
    await expect(activeTab()).toHaveAttribute('aria-selected', 'true');
    await expect(activeEditor(page)).toBeFocused();
    await expect(rows(page)).toHaveCount(1);
    await expect(page.locator('.basic-block-timestamps time')).toHaveCount(2);
    expect((await snapshot(page)).revision).toBe(before.revision);
  } finally {
    try { await app.evaluate(({ app }) => app.exit()); } catch { /* closed */ }
  }
});
