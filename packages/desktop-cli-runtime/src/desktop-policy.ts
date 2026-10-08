export function trustedRenderer(raw: string, mainFrame: boolean): boolean {
  try {
    const url = new URL(raw);
    return mainFrame && url.protocol === 'tessera:' && url.hostname === 'app' && !url.port && !url.username && !url.password && (url.pathname === '/' || url.pathname === '/index.html') && !url.search;
  } catch { return false; }
}
// add-autosave-session-restore-zoom D2: edits are persisted automatically and the close path
// flushes through semantic commands, so the only input to "may we exit" is whether every draft
// was acknowledged. The former closeDecision(save|cancel|discard) branch was removed by the
// operator product decision (no save/cancel/discard prompt may exist to answer).
export function closeAfterFlush(saved: boolean): boolean {
  return saved;
}
export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}
export function sanitizeWindowBounds(raw: unknown): WindowBounds | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const value = raw as Record<string, unknown>;
  for (const key of ['x', 'y', 'width', 'height'] as const) {
    const member = value[key];
    if (typeof member !== 'number' || !Number.isInteger(member) || Math.abs(member) > 100000) return undefined;
  }
  const { x, y, width, height } = value as unknown as WindowBounds;
  // A stored size below the window's own minimum would launch an unusable shell; stored
  // coordinates are trusted only inside the magnitude bound above.
  if (width < 700 || height < 500) return undefined;
  return { x, y, width, height };
}
export function markdownDownloadOptions(filename: string, url: string, trusted: boolean) {
  if (!trusted || !url.startsWith('blob:tessera://app/')) return undefined;
  return { title: 'Экспорт Markdown', defaultPath: filename.replace(/[<>:"/\\|?*]/g, '_'), filters: [{ name: 'Markdown', extensions: ['md'] }] };
}
