import { expect, it, vi } from "vitest";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createRemoteApiServer } from "../../packages/remote-api/src/index.js";

// fail-first (Phase 13 task 2.2): the versioned HTTP transport over /api/v1/graph must
// be fail-closed (raw denial, oversized, malformed) and delegate only to the semantic gate.
type Dispatch = (operation: string, payload: unknown) => Promise<unknown>;
async function start(dispatch: (operation: string, payload: unknown) => Promise<unknown>, options?: { maxBytes?: number }) {
  const { server } = createRemoteApiServer(dispatch, options);
  await new Promise<void>((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const address = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${address.port}`;
  const graph = (body: unknown) => fetch(`${base}/api/v1/graph`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const openapi = () => fetch(`${base}/api/v1/openapi.json`, { method: "GET" });
  return {
    graph,
    openapi,
    async close() { await new Promise<void>((resolve) => server.close(() => resolve())); },
  };
}

it("serves the versioned HTTP route and delegates a valid semantic operation to dispatch", async () => {
  const dispatch = vi.fn(async () => "ok");
  const s = await start(dispatch as Dispatch);
  const res = await s.graph({ operation: "block.update", payload: { uuid: "u", content: "c" }, scopes: ["graph:write"] });
  expect(res.status).toBe(200);
  await expect(res.json()).resolves.toBe("ok");
  expect(dispatch).toHaveBeenCalledWith("block.update", { uuid: "u", content: "c" });
  await s.close();
});

it("rejects a raw datom mutation over HTTP before graph authority", async () => {
  const dispatch = vi.fn();
  const s = await start(dispatch as Dispatch);
  const res = await s.graph({ operation: "raw.datom", payload: {}, scopes: ["graph:write"] });
  expect(res.status).toBe(400);
  await expect(res.json()).resolves.toMatchObject({ error: "RAW_MUTATION_FORBIDDEN" });
  expect(dispatch).not.toHaveBeenCalled();
  await s.close();
});

it("fails closed with 413 for an oversized HTTP body before dispatch", async () => {
  const dispatch = vi.fn();
  const s = await start(dispatch as Dispatch, { maxBytes: 8 });
  const res = await s.graph({ operation: "block.update", payload: { content: "this payload string is far longer than eight bytes" }, scopes: ["graph:write"] });
  expect(res.status).toBe(413);
  expect(dispatch).not.toHaveBeenCalled();
  await s.close();
});

it("serves the OpenAPI document and pins no raw datom write path", async () => {
  const dispatch = vi.fn();
  const s = await start(dispatch as Dispatch);
  const res = await s.openapi();
  expect(res.status).toBe(200);
  const doc = (await res.json()) as { paths?: Record<string, unknown>; "x-tessera"?: { remoteServer?: unknown } };
  expect(doc.paths).toBeTruthy();
  expect(JSON.stringify(doc).toLowerCase()).not.toContain("raw.datom");
  await s.close();
});