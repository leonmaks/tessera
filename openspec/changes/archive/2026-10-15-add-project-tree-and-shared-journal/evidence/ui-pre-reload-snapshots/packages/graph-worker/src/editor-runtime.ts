import { randomUUID, createHash } from 'node:crypto';
import { createGraphDatabase } from '@tessera-ts/graph-db';
import { createPortableEditorRuntime } from './portable-editor-runtime.js';

/** Called only by the graph worker; tests use isolated owned files. */
export function createEditorRuntime(path: string) {
  const uuid = { next: randomUUID };
  const graph = createGraphDatabase({ path, uuid, clock: { now: Date.now } });
  return createPortableEditorRuntime({ graph, uuid, fingerprint: async input => createHash('sha256').update(input).digest('hex') });
}
