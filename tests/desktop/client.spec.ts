import { test, expect, _electron as electron, type Page } from '@playwright/test';
import { mkdtempSync, existsSync, readFileSync, mkdirSync, cpSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { startEditorHost } from '@tessera-ts/desktop-cli-runtime/editor-host';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const launchApp = (profile = mkdtempSync(join(tmpdir(), 'tessera-desktop-')), extra: Record<string, string> = {}) => electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: { ...process.env, TESSERA_USER_DATA: profile, ...extra } });
async function cleanup(app: Awaited<ReturnType<typeof launchApp>>) {
  // Emergency test teardown must not wait on a native unsaved-changes dialog.
  try { await app.evaluate(({ app }) => app.exit()); } catch { /* already exited */ }
}
async function seed(app: Awaited<ReturnType<typeof launchApp>>) {
  const page = await app.firstWindow();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Desktop');
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await expect(page.getByRole('textbox', { name: 'Текст блока' })).toHaveCount(1);
  return page;
}
async function typeIntoBlock(page: Page, text: string) {
  // A block renders as a read-only surface until activated; clicking mounts the
  // TipTap editor, where typing + Ctrl+Enter commits it back to a read-only block.
  const readonly = page.getByRole('textbox', { name: 'Текст блока' });
  await readonly.click();
  const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  await editor.fill(text);
  await editor.press('Control+Enter');
}

test('SQLite runtime: independent editor saves and restarts', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-desktop-'));
  const launch = () => electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: { ...process.env, TESSERA_USER_DATA: profile } });
  let app = await launch();
  try {
    let page = await app.firstWindow();
    await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Electron notes');
    await page.getByRole('button', { name: 'Создать страницу' }).click();
    await page.getByRole('button', { name: 'Добавить блок' }).click();
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
    await typeIntoBlock(page, 'Сохранено в Electron');
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
    await app.close(); app = await launch(); page = await app.firstWindow();
    await expect(page.getByRole('textbox', { name: 'Текст блока' })).toContainText('Сохранено в Electron');
  } finally { await cleanup(app); }
});

test('renderer isolation: no Node, external navigation, popups or native content execution', async () => {
  const app = await launchApp();
  try {
    const page = await seed(app);
    await page.getByRole('textbox', { name: 'Текст блока' }).fill('<script>require("node:fs")</script> file:///secret');
    expect(await page.evaluate(() => [typeof Reflect.get(window, 'require'), typeof Reflect.get(window, 'process')])).toEqual(['undefined', 'undefined']);
    expect(await app.evaluate(({ BrowserWindow }) => {
      const contents = BrowserWindow.getAllWindows()[0]!.webContents;
      const read: unknown = Reflect.get(contents, 'getLastWebPreferences');
      if (typeof read !== 'function') throw new Error('Missing preference inspection');
      const prefs = read.call(contents) as Record<string, unknown>;
      return [prefs.sandbox, prefs.contextIsolation, prefs.nodeIntegration, prefs.webSecurity];
    })).toEqual([true, true, false, true]);
    await page.evaluate(() => { window.open('https://example.com'); location.href = 'file:///secret'; });
    await expect(page.getByRole('textbox', { name: 'Текст блока' })).toHaveCount(1);
    expect(app.windows()).toHaveLength(1); expect(page.url()).toContain('tessera://app/');
    expect(await page.evaluate(async () => { try { await fetch('https://example.com'); return true; } catch { return false; } })).toBe(false);
  } finally { await cleanup(app); }
});

// add-autosave-session-restore-zoom D2: close never asks anything — it flushes through the
// semantic path and exits. A save the graph rejected keeps the window open WITH an explanation;
// fixing the cause and retrying must then let the same close exit. The stub below only absorbs
// the "window stayed open" notice so no real modal blocks the harness; the exit/hold itself is
// decided entirely by the app. The `close:` title prefix is an acceptance invariant (BDD grep).
const absorbCloseNotices = (app: Awaited<ReturnType<typeof launchApp>>) =>
  app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false }); });

test('close: failed save keeps draft and holds the window open until a retry persists', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-close-'));
  let app = await launchApp(profile);
  try {
    const page = await seed(app);
    await page.evaluate(() => { Reflect.set(window, '__originalFetch', window.fetch); window.fetch = async () => { throw new Error('simulated offline'); }; });
    const draft = page.getByRole('textbox', { name: 'Текст блока' });
    await typeIntoBlock(page, 'Не потерять черновик');
    await expect(page.getByRole('alert')).toContainText('simulated offline');
    await absorbCloseNotices(app);
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.close(); });
    // A rejected flush must hold the window open with the draft still on screen…
    await expect.poll(() => app.windows().length, { timeout: 5000 }).toBe(1);
    await expect(draft).toContainText('Не потерять черновик');
    await expect(page.getByRole('alert')).toContainText('Error: simulated offline');
    // …and once the cause is gone, the same close commits and exits without being asked how.
    await page.evaluate(() => { window.fetch = Reflect.get(window, '__originalFetch') as typeof fetch; });
    const closed = app.waitForEvent('close');
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.close(); });
    await closed;
    app = await launchApp(profile);
    await expect((await app.firstWindow()).getByRole('textbox', { name: 'Текст блока' })).toContainText('Не потерять черновик');
  } finally { await cleanup(app); }
});

// Red baseline for TESSERA-RICH-SAVE-BOUNDARY (design D2), retargeted by
// add-autosave-session-restore-zoom D2: a block content commit the graph boundary REJECTS must
// end either in a closed window or in a decipherable report of why the window stayed open —
// never in a silent refusal. The confirmation dialog is gone, so the explanation is carried by
// the renderer report alone.
test('close: a rejected block save explains why the window stays open', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-close-reject-'));
  const app = await launchApp(profile);
  try {
    const page = await seed(app);
    const rejection = 'Invalid rich block document: content.0 Invalid input';
    await page.evaluate((reason: string) => {
      const original = window.fetch.bind(window);
      Reflect.set(window, '__originalFetch', original);
      window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
        const body = typeof init?.body === 'string' ? init.body : '';
        if (body.includes('block.content.set')) {
          return new Response(JSON.stringify({ error: reason }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
        return original(input, init);
      };
    }, rejection);

    await typeIntoBlock(page, 'Отвергнутый черновик');
    await expect(page.getByRole('status')).toHaveText('Не сохранено');
    await expect(page.getByRole('alert')).toContainText(rejection);
    // The report must name the failure as a rejected save in user language, not just relay
    // the raw parser string (RED today: apps/web/src/main.tsx forwards e.message verbatim).
    await expect(page.getByRole('alert')).toContainText(/отклон|отверг/i);

    // Closing over a rejection keeps the window open, but only while explaining.
    await absorbCloseNotices(app);
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.close(); });
    await expect.poll(() => app.windows().length, { timeout: 5000 }).toBe(1);
    await expect(page.getByRole('textbox', { name: 'Текст блока' })).toContainText('Отвергнутый черновик');
    await expect(page.getByRole('status')).not.toHaveText('Все изменения сохранены');
    await expect(page.getByRole('alert')).toContainText(/отклон|отверг/i);

    // Once the rejection cause is gone, retrying the same content actually persists — the
    // explained state must not be a dead end (the next close then exits on its own).
    await page.evaluate(() => { window.fetch = Reflect.get(window, '__originalFetch') as typeof fetch; });
    const closed = app.waitForEvent('close');
    await page.getByRole('button', { name: 'Повторить сохранение' }).click();
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.close(); });
    await closed;
  } finally { await cleanup(app); }
});

test('close: unacknowledged draft survives a held exit and title drafts save before exit', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-close-held-'));
  let app = await launchApp(profile);
  try {
    let page = await seed(app);
    await typeIntoBlock(page, 'Committed');
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
    await page.evaluate(() => { Reflect.set(window, '__originalFetch', window.fetch); window.fetch = async () => { throw new Error('offline'); }; });
    await typeIntoBlock(page, 'Held for retry');
    await expect(page.getByRole('alert')).toBeVisible();
    await absorbCloseNotices(app);
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.close(); });
    await expect.poll(() => app.windows().length, { timeout: 5000 }).toBe(1);
    // Nothing was discarded while the window held open — the very same draft is still on screen
    // and lands intact once the cause is gone and the user retries.
    await expect(page.getByRole('textbox', { name: 'Текст блока' })).toContainText('Held for retry');
    await page.evaluate(() => { window.fetch = Reflect.get(window, '__originalFetch') as typeof fetch; });
    await page.getByRole('button', { name: 'Повторить сохранение' }).click();
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
    let closed = app.waitForEvent('close');
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.close(); });
    await closed; app = await launchApp(profile); page = await app.firstWindow();
    await expect(page.getByRole('textbox', { name: 'Текст блока' })).toContainText('Held for retry');
    await page.getByRole('textbox', { name: 'Название страницы', exact: true }).fill('Renamed before exit');
    closed = app.waitForEvent('close');
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.close(); });
    await closed; app = await launchApp(profile); page = await app.firstWindow();
    await expect(page.getByRole('textbox', { name: 'Название страницы', exact: true })).toHaveValue('Renamed before exit');
  } finally { await cleanup(app); }
});

test('export: native Markdown destination and cancellation', async () => {
  const app = await launchApp();
  const output = join(mkdtempSync(join(tmpdir(), 'tessera-export-')), 'notes.md');
  try {
    const page = await seed(app); await typeIntoBlock(page, 'Export content');
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
    await app.evaluate(({ session }, output) => { session.defaultSession.once('will-download', (_event, item) => { item.setSavePath(output); }); }, output);
    await page.getByRole('button', { name: 'Markdown' }).click();
    await expect.poll(() => existsSync(output) && readFileSync(output, 'utf8')).toBe('# Desktop\n\n- Export content\n');
    await app.evaluate(({ session }) => { session.defaultSession.once('will-download', (_event, item) => item.cancel()); });
    await page.getByRole('button', { name: 'Markdown' }).click();
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
    expect(readFileSync(output, 'utf8')).toBe('# Desktop\n\n- Export content\n');
  } finally { await cleanup(app); }
});

test('startup failure: unavailable graph displays an error, never saved', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-unavailable-'));
  const invalid = join(profile, 'directory.sqlite'); mkdirSync(invalid);
  const app = await launchApp(profile, { TESSERA_GRAPH_PATH: invalid });
  try { const page = await app.firstWindow(); await expect(page.getByRole('alert')).toBeVisible(); await expect(page.getByRole('status')).toHaveText('Не сохранено'); }
  finally { await cleanup(app); }
});

test('ownership: second process activates original instance without another writer', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-instance-'));
  const app = await launchApp(profile);
  try {
    const page = await seed(app);
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
    const lock = join(profile, 'graphs/default/graph.sqlite.lock'); const before = readFileSync(lock, 'utf8');
    await app.evaluate(({ app }) => { app.once('second-instance', () => { Reflect.set(globalThis, '__activated', true); }); });
    const executable: string = createRequire(import.meta.url)('electron');
    const second = spawn(executable, [resolve('dist/desktop/main.mjs')], { env: { ...process.env, TESSERA_USER_DATA: profile }, windowsHide: true, stdio: 'ignore' });
    await new Promise<void>((done, reject) => { second.once('error', reject); second.once('exit', code => code === 0 ? done() : reject(new Error(`Second launch exited ${code}`))); });
    await expect.poll(() => app.evaluate(() => Reflect.get(globalThis, '__activated'))).toBe(true);
    expect(readFileSync(lock, 'utf8')).toBe(before); expect(app.windows()).toHaveLength(1);
  } finally { await cleanup(app); }
});

test('ownership: explicit existing graph reuses host and does not replace or terminate it', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-existing-'));
  const host = await startEditorHost({ path: join(profile, 'existing.sqlite') });
  const saved = await host.request({ operationId: randomUUID(), revision: 0, command: { kind: 'page.create', title: 'Existing web graph' } });
  const app = await launchApp(join(profile, 'desktop'), { TESSERA_GRAPH_PATH: host.path });
  try {
    await expect((await app.firstWindow()).getByRole('textbox', { name: 'Название страницы', exact: true })).toHaveValue('Existing web graph');
    await app.close();
    expect((await host.request(null)).snapshot.pages).toEqual(saved.snapshot.pages);
  } finally { await cleanup(app); await host.close(); }
});

test('packaged: offline restart from path with spaces preserves UUIDs and revision', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'Tessera packaged '));
  const install = join(dir, 'App with spaces'); cpSync(resolve('dist/releases/Tessera-win32-x64'), install, { recursive: true });
  const profile = join(dir, 'User data');
  const launch = () => electron.launch({ executablePath: join(install, 'Tessera.exe'), cwd: dir, env: { ...process.env, PATH: process.env.SystemRoot + '\\System32', TESSERA_USER_DATA: profile } });
  let app = await launch();
  try {
    let page = await seed(app);
    await typeIntoBlock(page, 'Persisted in packaged app');
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
    const read = () => page.evaluate(async () => (await (await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'null' })).json()).snapshot);
    const before = await read();
    await app.close(); app = await launch(); page = await app.firstWindow();
    await expect(page.getByRole('textbox', { name: 'Текст блока' })).toContainText('Persisted in packaged app');
    const after = await read();
    expect(after.blocks).toEqual(before.blocks); expect(after.pages).toEqual(before.pages); expect(after.revision).toBe(before.revision);
    // Packaged sandbox keeps the renderer offline: external requests are blocked.
    expect(await page.evaluate(async () => { try { await fetch('https://example.com'); return true; } catch { return false; } })).toBe(false);
    await page.screenshot({ path: '.tmp/tessera-electron.png' });
  } finally { await cleanup(app); }
});
