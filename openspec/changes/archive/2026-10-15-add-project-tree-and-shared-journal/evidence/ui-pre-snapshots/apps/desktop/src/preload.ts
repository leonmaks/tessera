import { contextBridge, ipcRenderer } from 'electron';
type CloseHandler = (action: 'inspect' | 'save') => Promise<{ dirty: boolean; saved: boolean }>;
type ZoomHandler = (delta: -1 | 0 | 1) => void;
let handler: CloseHandler | undefined;
let zoomHandler: ZoomHandler | undefined;
contextBridge.exposeInMainWorld('tesseraDesktop', {
  onClose(callback: CloseHandler) { handler = callback; },
  onZoom(callback: ZoomHandler) { zoomHandler = callback; }
});
ipcRenderer.on('tessera:close-request', (_event, raw: unknown) => {
  if (!raw || typeof raw !== 'object' || !('id' in raw) || !('action' in raw) || typeof raw.id !== 'string' || !/^[0-9a-f-]{36}$/.test(raw.id) || (raw.action !== 'inspect' && raw.action !== 'save')) return;
  const id = raw.id;
  void Promise.resolve(handler?.(raw.action) ?? { dirty: true, saved: false }).then(reply => {
    ipcRenderer.send('tessera:close-reply', { id, dirty: reply.dirty === true, saved: reply.saved === true });
  }).catch(() => ipcRenderer.send('tessera:close-reply', { id, dirty: true, saved: false }));
});
// D5: the menu delivers zoom intents; only the three canonical deltas cross the bridge and the
// renderer stays the single owner of the persisted level.
ipcRenderer.on('tessera:zoom', (_event, raw: unknown) => {
  if (!raw || typeof raw !== 'object' || !('delta' in raw)) return;
  const delta = (raw as { delta: unknown }).delta;
  if (delta !== -1 && delta !== 0 && delta !== 1) return;
  zoomHandler?.(delta);
});
