import { test, expect, _electron as electron, type Page } from '@playwright/test';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { awaitSaved } from '../support/save-state.js';

// Red baselines for add-autosave-session-restore-zoom, designs D4 (window bounds) and D5 (zoom)
// in the Electron shell (tasks 1.5).
//
// D4 pins <userData>/window.json = {"x","y","width","height"} written on a 500 ms move/resize
// debounce and on close, re-applied after sanitising on the next launch, with corrupt content
// degrading to the 1280x850 default and no error dialog. Today apps/desktop/src/main.ts builds
// `new BrowserWindow({ width: 1280, height: 850, … })` and never reads or writes any bounds file.
// D5 pins that zoom is renderer state: Ctrl+wheel changes CSS zoom on <html>, it is persisted in
// localStorage['tessera.settings.v1'] (which lives in this profile), survives relaunch, and never
// reaches the graph — pinned by byte-identical Markdown exports at two zoom levels. Today the only
// zoom code in the repo is native menu roles, and `grep zoom tests/**` had zero coverage.

const launchApp = (profile = mkdtempSync(join(tmpdir(), 'tessera-desktop-')), extra: Record<string, string> = {}) =>
  electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: { ...process.env, TESSERA_USER_DATA: profile, ...extra } });
type App = Awaited<ReturnType<typeof launchApp>>;
type Bounds = { x: number; y: number; width: number; height: number };

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const windowJson = (profile: string) => join(profile, 'window.json');

async function cleanup(app: App) {
  try { await app.evaluate(({ app }) => app.exit()); } catch { /* already exited */ }
}

async function seed(app: App) {
  const page = await app.firstWindow();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Desktop');
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await expect(page.getByRole('textbox', { name: 'Текст блока' })).toHaveCount(1);
  return page;
}

async function typeIntoBlock(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Текст блока' }).click();
  const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  await expect(editor).toHaveCount(1);
  await editor.fill(text);
  await editor.press('Control+Enter');
  await awaitSaved(page);
}

async function windowBounds(app: App): Promise<Bounds> {
  return app.evaluate(({ BrowserWindow }) => {
    const bounds = BrowserWindow.getAllWindows()[0]!.getBounds();
    return { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
  });
}

async function exportMarkdown(app: App, page: Page, output: string, expected: string) {
  await app.evaluate(({ session }, target: string) => {
    session.defaultSession.once('will-download', (_event, item) => { item.setSavePath(target); });
  }, output);
  // add-app-shell-nav-bar D8: the markdown export is offered from the More menu.
  await page.getByRole('button', { name: 'Ещё' }).click();
  await page.getByRole('menuitem', { name: 'Экспорт страницы' }).click();
  await expect.poll(() => (existsSync(output) ? readFileSync(output, 'utf8') : '<absent>'), { timeout: 20_000 }).toBe(expected);
}

const cssZoom = async (page: Page) =>
  page.evaluate(() => Number.parseFloat((getComputedStyle(document.documentElement) as unknown as { zoom?: string }).zoom ?? '') || 1);
const settingsZoom = async (page: Page) =>
  page.evaluate((key: string) => {
    const raw = localStorage.getItem(key);
    if (raw === null) return Number.NaN;
    const parsed = JSON.parse(raw) as { zoom?: unknown };
    return typeof parsed.zoom === 'number' ? parsed.zoom : Number.NaN;
  }, 'tessera.settings.v1');

test('session: window bounds persist through window.json and relaunch', async () => {
  test.setTimeout(180_000);
  const profile = mkdtempSync(join(tmpdir(), 'tessera-bounds-'));
  let app = await launchApp(profile);
  try {
    await app.firstWindow();
    const wanted: Bounds = { x: 220, y: 150, width: 1024, height: 720 };
    await app.evaluate(({ BrowserWindow }, bounds: Bounds) => {
      BrowserWindow.getAllWindows()[0]!.setBounds(bounds);
    }, wanted);

    // D4: a 500 ms move/resize debounce must land the file without closing anything.
    await expect.poll(() => existsSync(windowJson(profile)), { timeout: 5_000, message: 'window.json must be written on resize/move debounce' }).toBe(true);
    await sleep(400);
    await app.close();

    const stored = JSON.parse(readFileSync(windowJson(profile), 'utf8')) as Bounds;
    for (const key of ['x', 'y', 'width', 'height'] as const) {
      expect(Math.abs(stored[key] - wanted[key]), `persisted ${key} follows the window`).toBeLessThanOrEqual(2);
    }

    app = await launchApp(profile);
    await app.firstWindow();
    const after = await windowBounds(app);
    for (const key of ['x', 'y', 'width', 'height'] as const) {
      expect(Math.abs(after[key] - stored[key]), `relaunch restores ${key}`).toBeLessThanOrEqual(2);
    }
  } finally { await cleanup(app); }
});

test('session: corrupt window.json falls back to defaults without dialogs', async () => {
  test.setTimeout(180_000);
  const profile = mkdtempSync(join(tmpdir(), 'tessera-bounds-corrupt-'));
  writeFileSync(windowJson(profile), 'not-json{{');
  const app = await launchApp(profile);
  try {
    const page = await app.firstWindow();
    const bounds = await windowBounds(app);
    // Green-by-absence today: nobody reads the file, so the hard-coded default happens to win.
    // It is kept as the guard that D4's sanitiser must not turn garbage into a dialog or a
    // broken window (sanitizeWindowBounds -> undefined -> 1280x850).
    expect(bounds.width).toBe(1280);
    expect(bounds.height).toBe(850);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await awaitSaved(page, { timeout: 20_000 });
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Название новой страницы' })).toBeEditable();
  } finally { await cleanup(app); }
});

test('zoom: ctrl+wheel level survives relaunch and export bytes match', async () => {
  test.setTimeout(180_000);
  const profile = mkdtempSync(join(tmpdir(), 'tessera-zoom-'));
  const dir = mkdtempSync(join(tmpdir(), 'tessera-zoom-export-'));
  const before = join(dir, 'zoom-default.md');
  const after = join(dir, 'zoom-in.md');
  const EXPORTED = '# Desktop\n\n- Zoom parity\n';
  let app = await launchApp(profile);
  try {
    const page = await seed(app);
    await typeIntoBlock(page, 'Zoom parity');
    await exportMarkdown(app, page, before, EXPORTED);

    expect(await cssZoom(page)).toBe(1);
    const area = await page.getByTestId('block-row').first().boundingBox();
    expect(area, 'precondition: there is an editor area to wheel over').not.toBeNull();
    await page.mouse.move((area?.x ?? 0) + 120, (area?.y ?? 0) + 8);
    await page.keyboard.down('Control');
    for (let step = 0; step < 3; step++) await page.mouse.wheel(0, 120);
    await page.keyboard.up('Control');

    const level = await cssZoom(page);
    expect(Math.abs(level - 1), 'ctrl+wheel must change the CSS zoom of <html>').toBeGreaterThanOrEqual(0.05);
    expect(level).toBeGreaterThanOrEqual(0.5);
    expect(level).toBeLessThanOrEqual(2);
    await expect.poll(() => settingsZoom(page), { timeout: 5_000, message: 'tessera.settings.v1 must hold the zoom level' }).toBeCloseTo(level, 2);

    await app.close();
    app = await launchApp(profile);
    const relaunched = await app.firstWindow();
    await awaitSaved(relaunched, { timeout: 20_000 });
    await expect.poll(() => cssZoom(relaunched), { timeout: 15_000 }).toBeCloseTo(level, 2);

    // Zoom is presentation only: the exported bytes are identical at both levels.
    await exportMarkdown(app, relaunched, after, EXPORTED);
    expect(readFileSync(after, 'utf8')).toBe(readFileSync(before, 'utf8'));
  } finally { await cleanup(app); }
});
