import { openBrowserGraphDatabase } from '@tessera-ts/graph-db/browser-graph';
import { createPortableEditorRuntime } from './portable-editor-runtime.js';

type BrowserRuntime = Awaited<ReturnType<typeof construct>>;
const opened = new Map<string, Promise<BrowserRuntime>>();
/** Public browser capability: semantic methods only; no SQLite handle or SQL port escapes. */
export function openBrowserEditorRuntime(options: { graphName: string }): Promise<BrowserRuntime> {
  const existing = opened.get(options.graphName); if (existing) return existing;
  const opening = construct(options.graphName, () => { if (opened.get(options.graphName) === opening) opened.delete(options.graphName); });
  opened.set(options.graphName, opening); void opening.catch(() => { if (opened.get(options.graphName) === opening) opened.delete(options.graphName); });
  return opening;
}
async function construct(graphName: string, release: () => void) {
  const uuid = { next: () => crypto.randomUUID() }; const graph = await openBrowserGraphDatabase({ graphName, uuid, clock: { now: () => Date.now() } });
  const runtime = createPortableEditorRuntime({ graph, uuid, fingerprint: async input => {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return [...new Uint8Array(bytes)].map(value => value.toString(16).padStart(2, '0')).join('');
  } });
  try { await runtime.read(); } catch (error) { await runtime.close(); throw error; }
  let closing: Promise<void> | undefined;
  return Object.freeze({ ...runtime, backend: 'sqlite-wasm-opfs-sahpool' as const, filename: graph.path, rawHandleExposed: false as const,
    close(): Promise<void> { closing ??= runtime.close().finally(release); return closing; }
  });
}
