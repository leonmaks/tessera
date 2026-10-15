import { afterEach, describe, expect, it, vi } from "vitest";
import { createEditorClient } from "../../packages/graph-client/src/editor-client.js";

// The renderer subscribes to this client through useSyncExternalStore, so every publish is a full App
// re-render. The idle poll reloads every 2 s, and the save queue reloads after failures; a reply whose
// revision did not advance carries no new state, yet publishing it rebuilt the whole page behind an
// open editing pass — measured in the live UI as flicker outside the edited block. Revisions are
// monotonic (one committed transaction = one advanced revision), so equality always means "nothing
// changed"; such a reply must be absorbed with no notification and no new object.

const pageUuid = "11111111-1111-4111-8111-111111111111";
const parentUuid = "22222222-2222-4222-8222-222222222222";
const blockUuid = "33333333-3333-4333-8333-333333333333";
const block = { uuid: blockUuid, kind: "block" as const, content: "x", parent: parentUuid, page: pageUuid, order: "a" };

function replyAt(revision: number): unknown {
  return { snapshot: { revision, pages: [{ uuid: pageUuid, kind: "page", content: "P" }], blocks: [block], canUndo: false, canRedo: false } };
}

function ok(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("editor client snapshot publishing", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("publishes every time the revision advances", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(ok(replyAt(7)))
      .mockResolvedValueOnce(ok(replyAt(8))));
    const client = createEditorClient();
    const listener = vi.fn();
    client.subscribe(listener);
    await client.reload();
    await client.reload();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(client.snapshot().revision).toBe(8);
  });

  it("absorbs a reply at the same revision silently", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(ok(replyAt(7)))
      .mockResolvedValueOnce(ok(replyAt(7))));
    const client = createEditorClient();
    const listener = vi.fn();
    client.subscribe(listener);
    await client.reload();
    const afterFirst = client.snapshot();
    await client.reload();
    expect(listener, "an unchanged revision must not notify subscribers").toHaveBeenCalledTimes(1);
    expect(client.snapshot(), "an unchanged revision must not replace the snapshot object").toBe(afterFirst);
    expect(client.snapshot().blocks[0]?.uuid).toBe(blockUuid);
  });

  it("ignores a stale reply older than the known revision", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(ok(replyAt(9)))
      .mockResolvedValueOnce(ok(replyAt(7))));
    const client = createEditorClient();
    const listener = vi.fn();
    client.subscribe(listener);
    await client.reload();
    const afterFirst = client.snapshot();
    await client.reload();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(client.snapshot()).toBe(afterFirst);
    expect(client.snapshot().revision).toBe(9);
  });
});
