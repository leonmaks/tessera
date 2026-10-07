export type SyncBatchResult = { readonly t: number } | { readonly currentT: number } | { readonly partial: readonly string[]; readonly applied: number };

export interface SyncServer {
  batch(tBefore: number, txs: readonly string[]): Promise<SyncBatchResult>;
  pull(since: number): Promise<{ readonly t: number; readonly txs: readonly string[] }>;
  presence(userId: string, editingBlockUuid?: string): void;
  transactions(): readonly string[];
  currentPresence(): readonly { readonly userId: string; readonly editingBlockUuid?: string }[];
  /** Immutable point-in-time state used to reconcile replicas via normalized checksums. */
  snapshot(): { readonly t: number; readonly txs: readonly string[] };
}

export interface SyncServerOptions {
  /** Bounds how many transactions a single batch applies, reporting a partial result when exceeded. */
  readonly maxApplyPerBatch?: number;
}

export function createSyncServer(options: SyncServerOptions = {}) {
  const maxApplyPerBatch = options.maxApplyPerBatch ?? 2;
  let t = 0;
  const txs: string[] = [];
  const presence = new Map<string, string | undefined>();
  return {
    async batch(before: number, items: readonly string[]) {
      if (before !== t) return { currentT: t };
      const applyCount = Math.min(items.length, maxApplyPerBatch);
      txs.push(...items.slice(0, applyCount));
      t += applyCount;
      if (applyCount < items.length) return { partial: [...items.slice(0, applyCount)], applied: applyCount };
      return { t };
    },
    async pull(since: number) {
      return { t, txs: txs.slice(since) };
    },
    presence(userId: string, editingBlockUuid?: string) {
      presence.set(userId, editingBlockUuid);
    },
    transactions() {
      return [...txs];
    },
    currentPresence() {
      return [...presence].map(([userId, editingBlockUuid]) => (editingBlockUuid === undefined ? { userId } : { userId, editingBlockUuid }));
    },
    snapshot() {
      return { t, txs: [...txs] };
    },
  };
}

export interface SyncClient {
  push(txs: readonly string[]): Promise<SyncBatchResult>;
  /** Pulls current server state and returns the client's uncommitted prefix rebased onto it (retargeted to the new server position) for stale retry. */
  rebase(mine: readonly string[]): Promise<{ readonly tBefore: number; readonly txs: readonly string[] }>;
}

export function createSyncClient(server: SyncServer): SyncClient {
  let t = 0;
  return {
    async push(txs: readonly string[]) {
      let result = await server.batch(t, txs);
      if ("currentT" in result) {
        const pulled = await server.pull(t);
        t = pulled.t;
        result = await server.batch(t, txs);
      }
      if ("currentT" in result) throw new Error("stale retry failed");
      if ("partial" in result) t += result.applied;
      else t = result.t;
      return result;
    },
    async rebase(mine: readonly string[]) {
      const pulled = await server.pull(t);
      return { tBefore: pulled.t, txs: [...mine] };
    },
  };
}

export function normalizedChecksum(values: readonly string[]): string {
  return values.slice().sort().join("\u001f");
}