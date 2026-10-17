import { app, BrowserWindow, dialog, ipcMain, Menu, protocol, session } from 'electron';
import { readFile } from 'node:fs/promises';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { startEditorHost } from '@tessera-ts/desktop-cli-runtime/editor-host';
import type { EditorHost } from '@tessera-ts/desktop-cli-runtime/editor-host';
import { trustedRenderer, closeAfterFlush, resolveShellRequest, sanitizeWindowBounds, markdownDownloadOptions, type WindowBounds } from '@tessera-ts/desktop-cli-runtime/desktop-policy';

app.setName('Tessera');
if (process.env.TESSERA_USER_DATA) app.setPath('userData', resolve(process.env.TESSERA_USER_DATA));
protocol.registerSchemesAsPrivileged([{ scheme: 'tessera', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
const root = fileURLToPath(new URL('.', import.meta.url));
// DevTools is a debug surface, so the shipped shell keeps it off by design: the app menu carries the
// entry only when asked for. TESSERA_DEVTOOLS=off|menu|open wins over the default (menu unpackaged,
// off packaged); an unrecognised value falls back to the default instead of silently enabling.
const devtoolsRequested = process.env.TESSERA_DEVTOOLS;
const devtoolsMode = devtoolsRequested === 'off' || devtoolsRequested === 'menu' || devtoolsRequested === 'open'
  ? devtoolsRequested
  : app.isPackaged ? 'off' : 'menu';
let window: BrowserWindow | undefined, host: EditorHost | undefined;
let startupError = 'Graph runtime unavailable';
let quitting = false, checkingClose = false;
let boundsTimer: ReturnType<typeof setTimeout> | undefined;
// D4: window geometry is shell state persisted in <userData>/window.json — read (sanitised) at
// startup, written on a 500 ms move/resize debounce and synchronously before a successful exit.
const windowBoundsFile = () => join(app.getPath('userData'), 'window.json');
function storedWindowBounds(): WindowBounds | undefined {
  try { return sanitizeWindowBounds(JSON.parse(readFileSync(windowBoundsFile(), 'utf8'))); } catch { return undefined; }
}
function persistWindowBounds() {
  if (!window || window.isDestroyed()) return;
  if (boundsTimer) { clearTimeout(boundsTimer); boundsTimer = undefined; }
  try { writeFileSync(windowBoundsFile(), JSON.stringify(window.getBounds()), 'utf8'); } catch { /* geometry persistence is optional */ }
}
const replySchema = z.strictObject({ id: z.uuid(), dirty: z.boolean(), saved: z.boolean() });
const waiting = new Map<string, (reply: z.infer<typeof replySchema>) => void>();
ipcMain.on('tessera:close-reply', (event, raw: unknown) => {
  if (!window || event.sender !== window.webContents || event.senderFrame !== event.sender.mainFrame || !trustedRenderer(event.senderFrame.url, true)) return;
  const reply = replySchema.safeParse(raw); if (reply.success) waiting.get(reply.data.id)?.(reply.data);
});
async function inspectDrafts(action: 'inspect' | 'save') {
  const id = randomUUID();
  return new Promise<z.infer<typeof replySchema>>((done, reject) => {
    const timer = setTimeout(() => { waiting.delete(id); reject(new Error('Редактор не ответил. Окно оставлено открытым.')); }, 20000);
    waiting.set(id, reply => { clearTimeout(timer); waiting.delete(id); done(reply); });
    window!.webContents.send('tessera:close-request', { id, action });
  });
}
async function requestClose() {
  if (checkingClose || quitting) return;
  // D2 boundary refinement (§3 defect): the save-gate needs a renderer that can answer. A window
  // whose document never loaded has no user data to lose — waiting its 20 s inspect timeout and
  // then opening a modal would deadlock the exit forever (observed as a forced-kill teardown
  // timeout). A loaded-but-unreachable renderer keeps the old explained-hold behaviour below.
  if (!window || window.isDestroyed() || window.webContents.getURL() === '') {
    persistWindowBounds();
    await host?.close();
    quitting = true; window?.destroy(); app.quit();
    return;
  }
  checkingClose = true;
  window?.setEnabled(false);
  try {
    // D2: edits autosave and the flush goes through the same semantic commands as any other
    // write, so closing never asks the user anything — it commits and exits. Only a save the
    // graph rejected keeps the window open, and then it explains itself without discarding.
    const saved = (await inspectDrafts('save')).saved;
    if (!closeAfterFlush(saved)) {
      await dialog.showMessageBox(window!, { type: 'info', title: 'Tessera', message: 'Окно не закрыто: изменение не удалось сохранить.', detail: 'Черновик остался в редакторе — ничего не отвергнуто. Исправьте причину и закройте окно снова.', buttons: ['Понятно'], noLink: true });
      return;
    }
    persistWindowBounds();
    await host?.close();
    quitting = true; window?.destroy(); app.quit();
  } catch (error) { await dialog.showMessageBox(window!, { type: 'error', message: String(error), title: 'Tessera — не удалось закрыть' }); }
  finally { checkingClose = false; if (window && !window.isDestroyed()) window.setEnabled(true); }
}
if (!app.requestSingleInstanceLock()) { app.quit(); }
else {
  app.on('second-instance', () => { if (window?.isMinimized()) window.restore(); window?.show(); window?.focus(); });
  app.on('before-quit', event => { if (!quitting && window) { event.preventDefault(); void requestClose(); } });
  app.on('window-all-closed', () => { if (quitting) app.quit(); });
  void app.whenReady().then(async () => {
    const ses = session.defaultSession;
    ses.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    ses.setPermissionCheckHandler(() => false);
    ses.webRequest.onBeforeRequest((details, callback) => { callback({ cancel: !details.url.startsWith('tessera://app/') && !details.url.startsWith('blob:tessera://app/') && !details.url.startsWith('devtools://') }); });
    const csp = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'";
    await ses.protocol.handle('tessera', async request => {
      try {
        const url = new URL(request.url);
        if (url.hostname !== 'app' || url.port || url.username || url.password) return new Response('Forbidden', { status: 403 });
        // D4 (add-journal-and-pages-navigation): a first-party address is a closed path grammar, so it
        // never carries a query. Answering /index.html?next=//evil with the document would hand the
        // renderer an URL that trustedRenderer refuses — the shell must not serve what it does not trust.
        if (url.search) return Response.json({ error: 'Query is not part of a first-party address' }, { status: 400 });
        if (url.pathname === '/local/editor') {
          if (!host) return Response.json({ error: startupError }, { status: 503 });
          const origin = request.headers.get('origin');
          if (origin && origin !== 'tessera://app') return new Response('Forbidden origin', { status: 403 });
          if (request.method !== 'POST' || request.headers.get('content-type') !== 'application/json') return new Response('JSON POST required', { status: 405 });
          const text = await request.text(); if (Buffer.byteLength(text) > 1_000_000) return new Response('Too large', { status: 413 });
          return Response.json(await host.handle(JSON.parse(text)), { headers: { 'Cache-Control': 'no-store' } });
        }
        if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
        // D4: an existing file is served exactly as before; a recognised route gets the same packaged
        // document with the same headers; anything else stays an error instead of a catch-all document,
        // which is what keeps /foreign.html and /journal/../etc untrustworthy addresses.
        const target = resolveShellRequest(join(root, 'web'), url.pathname);
        if (!target) return Response.json({ error: `Unknown address: ${url.pathname}` }, { status: 404 });
        const path = target.kind === 'route' ? join(root, 'web', 'index.html') : target.path;
        const type = target.kind === 'route' ? 'text/html' : (({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' } as Record<string, string>)[extname(path)] ?? 'application/octet-stream');
        return new Response(await readFile(path), { headers: { 'Content-Type': type, 'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff' } });
      } catch (error) { return Response.json({ error: String(error) }, { status: 400 }); }
    });
    const storedBounds = storedWindowBounds();
    window = new BrowserWindow({ title: 'Tessera', ...(storedBounds ?? { width: 1280, height: 850 }), minWidth: 700, minHeight: 500, backgroundColor: '#f8f7f4', webPreferences: { preload: join(root, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true, webviewTag: false } });
    const scheduleBounds = () => { if (boundsTimer) clearTimeout(boundsTimer); boundsTimer = setTimeout(persistWindowBounds, 500); };
    window.on('move', scheduleBounds); window.on('resize', scheduleBounds);
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', (event, url) => { if (!trustedRenderer(url, true)) event.preventDefault(); });
    window.webContents.on('will-attach-webview', event => event.preventDefault());
    window.on('close', event => { if (!quitting) { event.preventDefault(); void requestClose(); } });
    ses.on('will-download', (_event, item, contents) => {
      const options = markdownDownloadOptions(item.getFilename(), item.getURL(), contents === window?.webContents && trustedRenderer(contents.getURL(), true));
      if (!options) { item.cancel(); return; }
      item.setSaveDialogOptions(options);
      item.on('done', (_event, state) => { if (state === 'interrupted') void dialog.showMessageBox(window!, { type: 'error', message: 'Не удалось сохранить Markdown' }); });
    });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'Файл', submenu: [{ label: 'Расположение данных', click: () => { void dialog.showMessageBox(window!, { message: 'Граф Tessera', detail: host?.path ?? 'Граф недоступен' }); } }, { type: 'separator' }, { label: 'Выход', accelerator: 'Alt+F4', click: () => { void requestClose(); } }] },
      { label: 'Правка', submenu: [{ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
      // D5: native zoom roles would change the webContents zoom factor behind the renderer's
      // back; the menu forwards the intent so the persisted CSS zoom stays the single level.
      { label: 'Вид', submenu: [
        { label: 'Увеличить масштаб', accelerator: 'CmdOrCtrl+=', click: () => { window?.webContents.send('tessera:zoom', { delta: 1 }); } },
        { label: 'Уменьшить масштаб', accelerator: 'CmdOrCtrl+-', click: () => { window?.webContents.send('tessera:zoom', { delta: -1 }); } },
        { label: 'Сбросить масштаб', accelerator: 'CmdOrCtrl+0', click: () => { window?.webContents.send('tessera:zoom', { delta: 0 }); } },
        { role: 'togglefullscreen' },
        ...(devtoolsMode === 'off' ? [] : [{ label: 'Инструменты разработчика', role: 'toggleDevTools' as const }])
      ] }
    ]));
    try { host = await startEditorHost({ path: process.env.TESSERA_GRAPH_PATH || join(app.getPath('userData'), 'graphs/default/graph.sqlite'), workerEntry: new URL('./worker.mjs', import.meta.url) }); }
    catch (error) { startupError = `Не удалось открыть граф: ${String(error)}. Проверьте доступ к файлу или закройте приложение, уже открывшее этот граф.`; console.error('Tessera graph startup failed:', error); }
    // 'open' is the only mode that shows the panel unasked, and only for an explicit operator
    // request: a docked panel perturbs webContents geometry, which the desktop specs measure.
    if (devtoolsMode === 'open') window.webContents.openDevTools();
    await window.loadURL('tessera://app/index.html');
  }).catch(error => { if (quitting || window?.isDestroyed()) { quitting = true; app.quit(); return; } console.error(error); dialog.showErrorBox('Tessera — ошибка запуска', String(error)); void (host?.close() ?? Promise.resolve()).finally(() => { quitting = true; app.quit(); }); });
}
