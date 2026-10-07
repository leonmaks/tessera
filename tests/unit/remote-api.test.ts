import { expect, it, vi } from "vitest";
import { createRemoteApi } from "../../packages/remote-api/src/index.js";

// Future createRemoteApi options object (authz / requireE2EE / observe / schemas). None of
// these surfaces exist yet in 8.3, so the calls below are cast and the tests are red until
// the 8.4 implementation lands.
type RemoteOptions = NonNullable<Parameters<typeof createRemoteApi>[1]>;
const future = (opts: Record<string, unknown>): RemoteOptions => opts as unknown as RemoteOptions;

it("fails closed before semantic dispatch", async () => {
  const dispatch = vi.fn();
  const api = createRemoteApi(dispatch, 8);
  await expect(api.invoke({ operation: "raw.datom", payload: {}, scopes: ["graph:write"] })).rejects.toThrow();
  await expect(api.invoke({ operation: "block.update", payload: { x: "long" }, scopes: ["graph:write"] })).rejects.toThrow();
  await expect(api.invoke({ operation: "block.update", payload: {}, scopes: [] })).rejects.toThrow();
  expect(dispatch).not.toHaveBeenCalled();
});
it("delegates Phase 04 operations only by semantic name", async () => {
  const dispatch = vi.fn(async () => "ok");
  const api = createRemoteApi(dispatch);
  await expect(api.invoke({ operation: "task.complete", payload: { task: "id" }, scopes: ["graph:write"] })).resolves.toBe("ok");
  await expect(api.invoke({ operation: "task.cycle", payload: { task: "id" }, scopes: ["graph:write"] })).resolves.toBe("ok");
  expect(dispatch).toHaveBeenLastCalledWith("task.cycle", { task: "id" });
});

it("validates and delegates read-scoped queries by worker query name", async () => {
  const dispatch = vi.fn(async () => [["result"]]);
  const api = createRemoteApi(dispatch);
  const payload = { name: "query.datalog" as const, input: { query: "{}", inputs: [] } };
  await expect(api.invoke({ operation: "query", payload, scopes: ["graph:read"] })).resolves.toEqual([["result"]]);
  expect(dispatch).toHaveBeenCalledWith("query.datalog", payload.input);
  await expect(api.invoke({ operation: "query", payload: { name: "raw.javascript", input: {} }, scopes: ["graph:read"] })).rejects.toThrow();
  await expect(api.invoke({ operation: "query", payload, scopes: ["graph:write"] })).rejects.toThrow("FORBIDDEN");
});

// fail-first (Phase 09 task 8.3): authorization hooks, E2EE fail-closed, per-operation
// schema validation and bounded observability must be enforced before dispatch. None of
// these surfaces exist yet in the remote-api package, so these tests are red until 8.4.
it("consults an authorization hook before dispatching a write", async () => {
  const dispatch = vi.fn(async () => "ok");
  const authorize = vi.fn(async () => false);
  const api = createRemoteApi(dispatch, future({ authz: authorize }));
  await expect(api.invoke({ operation: "block.update", payload: { uuid: "u", content: "c" }, scopes: ["graph:write"] })).rejects.toThrow();
  expect(authorize).toHaveBeenCalled();
  expect(dispatch).not.toHaveBeenCalled();
});
it("fails closed for writes when end-to-end encryption is required but no verified key is present", async () => {
  const dispatch = vi.fn();
  const api = createRemoteApi(dispatch, future({ requireE2EE: true, verifiedKeys: new Set() }));
  await expect(api.invoke({ operation: "block.update", payload: { uuid: "u", content: "c" }, scopes: ["graph:write"] })).rejects.toThrow();
  expect(dispatch).not.toHaveBeenCalled();
});
it("rejects a known write operation whose payload fails its schema", async () => {
  const dispatch = vi.fn();
  const api = createRemoteApi(dispatch);
  await expect(api.invoke({ operation: "block.update", payload: { bogus: true }, scopes: ["graph:write"] })).rejects.toThrow();
  expect(dispatch).not.toHaveBeenCalled();
});
it("reports bounded observability metadata without secret values", async () => {
  const dispatch = vi.fn(async () => "ok");
  const observe = vi.fn();
  const api = createRemoteApi(dispatch, future({ observe }));
  await api.invoke({ operation: "block.update", payload: { uuid: "u", content: "c", password: "hunter2" }, scopes: ["graph:write"] });
  expect(observe).toHaveBeenCalled();
  const meta = (observe.mock.calls[0] ?? [])[0] as { secret?: unknown };
  expect(meta.secret).toBeUndefined();
});