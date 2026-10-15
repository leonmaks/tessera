import { test, expect, _electron as electron, type Page } from '@playwright/test';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { awaitSaved } from '../support/save-state.js';

// Red baseline for add-autosave-session-restore-zoom, designs D2 + D1 (tasks 1.5/1.6c).
//
// Pinned contract: closing the window with unacknowledged edits drains the renderer queue,
// commits through the semantic path and EXITS — no save/cancel/discard dialog is ever consulted
// (the confirmation showMessageBox is removed; only a rejected save keeps the window open and is
// then explained). Today apps/desktop/src/main.ts `requestClose()` inspects drafts, calls
// `dialog.showMessageBox` whenever the renderer reports dirty and routes the answer through
// `closeDecision(save|cancel|discard)`, so a dirty draft always opens a dialog.
//
// The title prefix `close:` is an invariant — tests/bdd/steps/electron-desktop.steps.ts spawns this
// config with `-g "close:<…>"` taken from the BDD Examples table (tasks 1.6c).
//
// The spy answers «Отмена» (response 1): under today's contract that provably keeps the window
// open, so "the app exited" can only be observed when the dialog was never consulted at all.
// Measured on this host: the injected main-process evaluate scope has NO Node module scope
// (`require is not defined`), so a file marker written from inside the spy is impossible; the
// counter below is therefore read back from the still-open main process when the exit did not
// happen, which makes the red transcript name the exact number of dialog consultations.

const launchApp = (profile = mkdtempSync(join(tmpdir(), 'tessera-desktop-')), extra: Record<string, string> = {}) =>
  electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: { ...process.env, TESSERA_USER_DATA: profile, ...extra } });
type App = Awaited<ReturnType<typeof launchApp>>;

async function cleanup(app: App) {
  // Emergency teardown must not wait on a native unsaved-changes dialog.
  try { await app.evaluate(({ app }) => app.exit()); } catch { /* already exited */ }
}

async function seed(app: App) {
  const page = await app.firstWindow();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Desktop');
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await expect(page.getByRole('textbox', { name: 'Текст блока' })).toHaveCount(1);
  await awaitSaved(page);
  return page;
}

/** Replaces the main-process question dialog with a counted, cancelling spy (+ best-effort file marker). */
async function installDialogSpy(app: App, markerFile: string) {
  await app.evaluate(({ dialog }, markerPath: string) => {
    const counters = globalThis as { __tesseraDialogCalls?: number };
    counters.__tesseraDialogCalls = 0;
    dialog.showMessageBox = (async () => {
      counters.__tesseraDialogCalls = (counters.__tesseraDialogCalls ?? 0) + 1;
      try {
        const fs = require('fs') as typeof import('node:fs');
        fs.appendFileSync(markerPath, 'dialog');
      } catch { /* measured: this scope has no require, so the marker leg can never run today */ }
      return { response: 1, checkboxChecked: false };
    }) as unknown as typeof dialog.showMessageBox;
  }, markerFile);
}

/** Reads the spy counter back from the main process; only possible while the app is still alive. */
async function readDialogCalls(app: App): Promise<number> {
  try {
    return await app.evaluate(() => (globalThis as { __tesseraDialogCalls?: number }).__tesseraDialogCalls ?? 0);
  } catch {
    return -1;
  }
}

async function closeWindow(app: App) {
  const closed = app.waitForEvent('close', { timeout: 25_000 }).then(() => true).catch(() => false);
  await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.close(); });
  return closed;
}

async function activateEditor(page: Page) {
  await page.getByRole('textbox', { name: 'Текст блока' }).click();
  const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  await expect(editor).toHaveCount(1);
  await expect(editor).toBeFocused();
  return editor;
}

test('close: dirty draft flushes and the app exits with no dialog consulted', async () => {
  test.setTimeout(180_000);
  const profile = mkdtempSync(join(tmpdir(), 'tessera-close-autosave-'));
  const markerFile = join(profile, 'dialog-calls.log');
  let app = await launchApp(profile);
  try {
    const page = await seed(app);
    await installDialogSpy(app, markerFile);

    const editor = await activateEditor(page);
    await editor.fill('Flushed before exit');
    // Precondition: there genuinely is an unacknowledged draft at close time.
    await expect(page.getByRole('status')).toHaveText('Сохранение…');
    await expect(page.getByRole('alert')).toHaveCount(0);

    const closed = await closeWindow(app);
    // While the window is still open the counter is readable; after an exit the exit itself is the
    // proof that nothing was asked.
    const consultations = closed ? 0 : await readDialogCalls(app);
    expect(closed, `a dirty draft must be flushed and the app must exit without asking (dialog consultations: ${consultations})`).toBe(true);
    expect(consultations, 'close must not consult dialog.showMessageBox').toBe(0);
    expect(existsSync(markerFile), 'dialog.showMessageBox was consulted on close').toBe(false);

    app = await launchApp(profile);
    await expect((await app.firstWindow()).getByRole('textbox', { name: 'Текст блока' }))
      .toContainText('Flushed before exit', { timeout: 20_000 });
  } finally { await cleanup(app); }
});

test('close: acknowledged content never asks anything', async () => {
  test.setTimeout(180_000);
  const profile = mkdtempSync(join(tmpdir(), 'tessera-close-clean-'));
  let app = await launchApp(profile);
  try {
    const page = await seed(app);
    const editor = await activateEditor(page);
    await editor.fill('Acknowledged before exit');
    await editor.press('Control+Enter');
    await awaitSaved(page);
    await expect(page.getByRole('alert')).toHaveCount(0);

    await installDialogSpy(app, join(profile, 'dialog-calls.log'));
    const closed = await closeWindow(app);
    expect(closed, 'fully saved content closes the app immediately').toBe(true);
    expect(existsSync(join(profile, 'dialog-calls.log')), 'dialog.showMessageBox was consulted on close').toBe(false);

    const relaunched = await launchApp(profile);
    try {
      await expect((await relaunched.firstWindow()).getByRole('textbox', { name: 'Текст блока' }))
        .toContainText('Acknowledged before exit', { timeout: 20_000 });
    } finally { await cleanup(relaunched); }
  } finally { await cleanup(app); }
});

// Карв-аут add-active-day-marking-and-empty-cleanup (tasks 1.7). Очистка пустых страниц привязана к
// уходу со страницы внутри приложения; закрытие окна остаётся путём flush'а черновика (autosave D2),
// а не точкой удаления. Пин ставит на дне два блока, второй очищает до нуля и закрывает окно без
// явного сохранения: ни блок, ни страница не должны исчезнуть, состояние обязано вернуться после
// перезапуска. Дня достаточно двух строк, потому что journal.open при повторном открытии сам создаёт
// один пустой блок — одна строка не различила бы живую страницу и заново созданную.
test('close: a cleared block and its journal day are left alone and come back', async () => {
  test.setTimeout(240_000);
  const profile = mkdtempSync(join(tmpdir(), 'tessera-close-journal-'));
  const graphPath = join(profile, 'graph.sqlite');
  let app = await launchApp(profile, { TESSERA_GRAPH_PATH: graphPath });
  try {
    const page = await app.firstWindow();
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
    await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
    await expect(page.locator('[data-journal-date]')).toHaveCount(1, { timeout: 20_000 });
    // День открывается пустым (journal.open не создаёт блоков), поэтому обе строки ставятся через
    // «Добавить блок»: одна строка не различила бы живую страницу и заново созданный день.
    await page.getByRole('button', { name: 'Добавить блок' }).click();
    const witness = page.getByRole('textbox', { name: 'Rich текст блока' });
    await expect(witness).toBeFocused();
    await witness.fill('Свидетель выхода');
    await witness.press('Control+Enter');
    await awaitSaved(page);
    await page.getByRole('button', { name: 'Добавить блок' }).click();
    const second = page.getByRole('textbox', { name: 'Rich текст блока' });
    await expect(second).toBeFocused();
    await second.fill('Вторая строка');
    await second.press('Control+Enter');
    await awaitSaved(page);

    // Второй блок очищается полностью, и окно закрывается без Ctrl+Enter: черновик ещё не подтверждён.
    await page.locator('[data-block]').nth(1).click();
    const again = page.getByRole('textbox', { name: 'Rich текст блока' });
    await expect(again).toBeFocused();
    await again.press('Control+A');
    await again.press('Backspace');
    await expect(again).toHaveText('');
    expect(await closeWindow(app), 'окно закрывается').toBe(true);

    app = await launchApp(profile, { TESSERA_GRAPH_PATH: graphPath });
    const back = await app.firstWindow();
    await back.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
    await back.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
    await expect(back.getByRole('textbox', { name: 'Текст блока' }).filter({ hasText: 'Свидетель выхода' }))
      .toHaveCount(1, { timeout: 20_000 });
    await expect(back.locator('[data-block]'), 'на закрытии не удаляется ни блок, ни страница')
      .toHaveCount(2);
  } finally { await cleanup(app); }
});
