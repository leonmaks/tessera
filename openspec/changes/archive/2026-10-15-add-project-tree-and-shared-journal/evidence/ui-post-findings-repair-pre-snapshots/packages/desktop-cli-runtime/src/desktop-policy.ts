import { isFirstPartyPath } from '@tessera-ts/domain';

// D4 (add-journal-and-pages-navigation): renderer trust is exactly the closed route table. This is
// the same predicate the request handler serves from, because three consumers read it — the close
// handshake, the window navigation guard and Markdown export trust — so a hand-written copy of the
// path rule would let the shell serve an address whose renderer is not trusted (no clean exit, no
// export) or trust an address it never serves. A fragment is still not part of the decision, and a
// query is still refused outright.
export { resolveShellRequest } from './shell-routes.js';
export type { ShellRequest } from './shell-routes.js';

export function trustedRenderer(raw: string, mainFrame: boolean): boolean {
  try {
    const url = new URL(raw);
    return mainFrame && url.protocol === 'tessera:' && url.hostname === 'app' && !url.port && !url.username && !url.password && isFirstPartyPath(url.pathname) && !url.search;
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
