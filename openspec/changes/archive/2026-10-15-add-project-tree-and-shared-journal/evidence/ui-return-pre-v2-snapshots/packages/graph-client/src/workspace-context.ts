import { asUUID, parseWorkspaceProjection, parseWorkspaceScope, stableJson } from '@tessera-ts/domain';
import type { EditorSnapshot, WorkspaceProjection, WorkspaceScope } from '@tessera-ts/domain';

/** A view cache only: validated immutable resources, never a mutable graph authority. */
export function createWorkspaceContext(options: { graphId: string; publishSnapshot(snapshot: EditorSnapshot): void }) {
  const graphId = asUUID(options.graphId); let generation = 0; let scope: WorkspaceScope | undefined;
  let current: WorkspaceProjection | null = null; let publishedRevision = -1;
  return {
    begin(next: unknown): number { scope = parseWorkspaceScope(next); return ++generation; },
    accept(token: number, raw: unknown): boolean {
      if (token !== generation) return false;
      const frame = parseWorkspaceProjection(raw);
      if (frame.graphId !== graphId) throw new Error('FOREIGN_GRAPH_REPLY');
      if (stableJson(frame.scope) !== stableJson(scope)) throw new Error('WORKSPACE_SCOPE_MISMATCH');
      if (frame.revision < publishedRevision) return false;
      if (frame.revision > publishedRevision) { options.publishSnapshot(frame.snapshot); publishedRevision = frame.revision; }
      current = frame; return true;
    },
    snapshot: () => current
  };
}
