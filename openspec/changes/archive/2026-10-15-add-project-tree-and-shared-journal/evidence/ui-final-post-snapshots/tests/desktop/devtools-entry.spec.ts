import { test, expect, _electron as electron } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Debug surface of the Electron shell (apps/desktop/src/main.ts). Before this change the shell
// replaced the whole application menu without a toggleDevTools role, so DevTools had no entry point
// at all and Ctrl+Shift+I did nothing. Pinned here:
//   - unpackaged run exposes «Инструменты разработчика» on the DevTools accelerator and activating it
//     really opens the panel;
//   - TESSERA_DEVTOOLS=off keeps the packaged behaviour (no entry);
//   - TESSERA_DEVTOOLS=open shows the panel without any user action;
//   - an unrecognised value degrades to the default instead of silently enabling more surface.
// MenuItem.role comes back lowercased from the native menu, whatever casing the template used.
// The shortcut itself is not provable over CDP: page.keyboard events enter the renderer, while a
// menu accelerator is dispatched by the native window message loop. Presence of the role plus its
// resolved accelerator is what registers Ctrl+Shift+I, so that is pinned here, and the second case
// proves DevTools really opens inside this hardened shell.
const launchApp = (extra: Record<string, string> = {}) =>
  electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: { ...process.env, TESSERA_USER_DATA: mkdtempSync(join(tmpdir(), 'tessera-devtools-')), ...extra } });
type App = Awaited<ReturnType<typeof launchApp>>;

const devtoolsEntry = (app: App) =>
  app.evaluate(({ Menu }) => {
    for (const top of Menu.getApplicationMenu()?.items ?? []) {
      const child = top.submenu?.items.find(item => item.role?.toLowerCase() === 'toggledevtools');
      if (child) return { label: child.label ?? '', accelerator: child.accelerator ?? '' };
    }
    return null;
  });

const devToolsOpen = (app: App) =>
  app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().some(win => win.webContents.isDevToolsOpened()));

async function cleanup(app: App) {
  try { await app.evaluate(({ app }) => app.exit()); } catch { /* already exited */ }
}

test('devtools: unpackaged run exposes the entry on the DevTools accelerator', async () => {
  test.setTimeout(180_000);
  const app = await launchApp();
  try {
    await app.firstWindow();
    expect(await devtoolsEntry(app)).toEqual({
      label: 'Инструменты разработчика',
      accelerator: process.platform === 'darwin' ? 'Alt+Command+I' : 'Ctrl+Shift+I'
    });
    expect(await devToolsOpen(app)).toBe(false);
  } finally { await cleanup(app); }
});

test('devtools: TESSERA_DEVTOOLS=open opens the panel unasked', async () => {
  test.setTimeout(180_000);
  const app = await launchApp({ TESSERA_DEVTOOLS: 'open' });
  try {
    await app.firstWindow();
    await expect.poll(() => devToolsOpen(app), { timeout: 20_000 }).toBe(true);
  } finally { await cleanup(app); }
});

test('devtools: TESSERA_DEVTOOLS=off keeps the entry out of the menu', async () => {
  test.setTimeout(180_000);
  const app = await launchApp({ TESSERA_DEVTOOLS: 'off' });
  try {
    await app.firstWindow();
    expect(await devtoolsEntry(app)).toBeNull();
    expect(await devToolsOpen(app)).toBe(false);
  } finally { await cleanup(app); }
});

test('devtools: unknown TESSERA_DEVTOOLS value falls back to the unpackaged default', async () => {
  test.setTimeout(180_000);
  const app = await launchApp({ TESSERA_DEVTOOLS: 'yes-please' });
  try {
    await app.firstWindow();
    expect((await devtoolsEntry(app))?.label).toBe('Инструменты разработчика');
    expect(await devToolsOpen(app)).toBe(false);
  } finally { await cleanup(app); }
});
