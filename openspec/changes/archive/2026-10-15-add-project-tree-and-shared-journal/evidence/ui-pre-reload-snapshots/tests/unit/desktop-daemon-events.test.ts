import { describe, expect, it, vi } from "vitest";
import { createRuntimeRegistry } from "../../packages/desktop-cli-runtime/src/index.js";
import type { GraphDaemon } from "../../packages/desktop-cli-runtime/src/index.js";

// fail-first: Phase 09 task 7.1 requires the daemon to deliver graph events and restore
// from a backup snapshot. `GraphDaemon` today only exposes invoke/backup/shutdown; the
// `subscribe`/`restore` surfaces below do not exist yet, so these tests are red until the
// 7.2 production surfaces land. The contract is pinned here so 7.2 implements exactly this.

type DaemonEvent = Readonly<{ kind: "render-delta"; revision: number; operationId: string }>;
interface DaemonEventSource extends GraphDaemon {
  subscribe(listener: (event: DaemonEvent) => void): () => void;
  restore(fromPath: string): Promise<void>;
}

function runtimeWith(overrides: Partial<Parameters<typeof createRuntimeRegistry>[0]> = {}) {
  return createRuntimeRegistry({
    acquire: async () => true,
    release: async () => undefined,
    healthy: async () => false,
    ...overrides
  } as Parameters<typeof createRuntimeRegistry>[0]);
}

describe("desktop daemon routes (phase 09, task 7.1)", () => {
  it("delivers committed graph events to subscribed clients via the daemon", async () => {
    const invoke = vi.fn(async () => ({ revision: 2 }));
    const daemon = await runtimeWith({ invoke }).start("g", "one") as unknown as DaemonEventSource;
    expect(typeof daemon.subscribe).toBe("function");
    const events: DaemonEvent[] = [];
    const unsubscribe = daemon.subscribe(event => { events.push(event); });
    await daemon.invoke({ kind: "block.update", uuid: "u", content: "next" });
    expect(events).toHaveLength(1);
    expect(events[0]?.revision).toBe(2);
    expect(events[0]?.kind).toBe("render-delta");
    unsubscribe();
    await daemon.invoke({ kind: "block.update", uuid: "u", content: "again" });
    expect(events).toHaveLength(1);
  });

  it("restores a daemon graph from a backup snapshot", async () => {
    const restore = vi.fn(async () => undefined);
    const daemon = await runtimeWith({ restore } as unknown as Partial<Parameters<typeof createRuntimeRegistry>[0]>).start("g", "one") as unknown as DaemonEventSource;
    expect(typeof daemon.restore).toBe("function");
    await daemon.restore("/tmp/snapshot.sqlite");
    expect(restore).toHaveBeenCalledWith("/tmp/snapshot.sqlite");
  });
});