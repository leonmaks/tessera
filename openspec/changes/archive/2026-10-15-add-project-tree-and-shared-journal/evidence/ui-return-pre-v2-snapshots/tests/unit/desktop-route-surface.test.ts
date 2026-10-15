import { describe, expect, it, vi } from "vitest";
import { createRuntimeRegistry, type GraphDaemon } from "../../packages/desktop-cli-runtime/src/index.js";
import { createCliClient } from "../../apps/cli/src/index.js";

function registryWith(overrides: Partial<Parameters<typeof createRuntimeRegistry>[0]> = {}) {
  const owners = new Map<string, string>();
  const health = new Map<string, boolean>();
  return createRuntimeRegistry({
    acquire: async (graph, id) => { if (owners.has(graph)) return false; owners.set(graph, id); return true; },
    release: async (graph, id) => { if (owners.get(graph) === id) owners.delete(graph); },
    healthy: async id => health.get(id) === true,
    invoke: async command => ({ command }),
    backup: async () => "snapshot.sqlite",
    ...overrides
  });
}

describe("phase-11 fail-first: server list, control routes and CLI surface", () => {
  it("exposes a bounded server list via the runtime with no raw handle", async () => {
    const runtime = registryWith();
    // fail-first: listServers is required and must exist here (red until task 2.1 lands).
    const surface = runtime as unknown as { listServers?: () => Promise<unknown> };
    expect(typeof surface.listServers).toBe("function");

    await runtime.start("graph-a", "one");
    await runtime.start("graph-b", "two");
    const list = await surface.listServers!();
    expect(list).toEqual([
      { graph: "graph-a", owner: "one" },
      { graph: "graph-b", owner: "two" }
    ]);
    expect(runtime).not.toHaveProperty("graphDb");
    expect(runtime).not.toHaveProperty("transact");
  });

  it("exposes health as a daemon control surface and rejects raw mutation", async () => {
    const health = new Map<string, boolean>();
    const runtime = registryWith({ healthy: async id => health.get(id) === true });
    const daemon = await runtime.start("graph", "one") as unknown as { health?: () => Promise<boolean> };
    // fail-first: daemon.health is required and must exist here (red until task 2.1 lands).
    expect(typeof daemon.health).toBe("function");

    health.set("one", true);
    await expect(daemon.health!()).resolves.toBe(true);
    health.set("one", false);
    await expect(daemon.health!()).resolves.toBe(false);

    const rawSurface = daemon as unknown as Record<string, unknown>;
    expect(rawSurface).not.toHaveProperty("transact");
  });

  it("exposes health and restore through the CLI client with no raw database handle", async () => {
    const runtime = registryWith();
    const daemon = await runtime.start("graph", "one") as unknown as GraphDaemon;
    // fail-first: createCliClient must expose health/restore (red until task 3.1 lands) and no raw handle.
    const cli = createCliClient(daemon as unknown as Parameters<typeof createCliClient>[0]) as unknown as {
      health?: () => Promise<unknown>; restore?: (fromPath: string) => Promise<void>;
    };
    expect(typeof cli.health).toBe("function");
    expect(typeof cli.restore).toBe("function");

    const cliRaw = cli as unknown as Record<string, unknown>;
    expect(cliRaw).not.toHaveProperty("transact");
    expect(cliRaw).not.toHaveProperty("graphDb");
    expect(cliRaw).not.toHaveProperty("raw.datom");
  });

  it("restores a previously produced backup through the CLI round-trip", async () => {
    const restored: string[] = [];
    const runtime = registryWith({ restore: async fromPath => { restored.push(fromPath); } });
    const daemon = await runtime.start("graph", "one") as unknown as GraphDaemon;
    const snapshot = await daemon.backup();
    const cli = createCliClient(daemon as unknown as Parameters<typeof createCliClient>[0]) as unknown as {
      restore?: (fromPath: string) => Promise<void>;
    };
    // fail-first: restore must be surfaced on the CLI to complete the round-trip (red until task 3.1).
    expect(typeof cli.restore).toBe("function");
    await cli.restore!(snapshot);
    expect(restored).toEqual([snapshot]);
  });
});

describe("phase-11: existing runtime behavior still works", () => {
  it("still rejects raw datom mutations and reuses healthy owners", async () => {
    const health = new Map<string, boolean>();
    const runtime = registryWith({ healthy: async id => health.get(id) === true });
    const daemon = await runtime.start("graph", "one");
    health.set("one", true);
    await expect(daemon.invoke({ kind: "raw.datom" })).rejects.toThrow();
    expect((await runtime.start("graph", "two")).owner).toBe("one");
  });
});