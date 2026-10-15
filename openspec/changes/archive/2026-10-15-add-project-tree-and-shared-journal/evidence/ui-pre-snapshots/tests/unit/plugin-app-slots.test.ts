import { describe, expect, it, vi } from "vitest";
import { createPluginHost, type PluginCapabilityGateway, type PluginGraphChangeEvent } from "../../packages/plugin-host/src/index.js";

function gateway() {
  const listeners = new Set<(change: PluginGraphChangeEvent) => void | Promise<void>>();
  const q = vi.fn(async (query: string) => ({ query }));
  const customQuery = vi.fn(async (query: string) => ({ query }));
  const datascriptQuery = vi.fn(async (query: string, ...inputs: readonly unknown[]) => ({ query, inputs }));
  const capabilities: PluginCapabilityGateway = {
    q: <T>(query: string) => q(query) as Promise<T>,
    customQuery: <T>(query: string) => customQuery(query) as Promise<T>,
    datascriptQuery: <T>(query: string, ...inputs: readonly unknown[]) => datascriptQuery(query, ...inputs) as Promise<T>,
    getCurrentBlock: vi.fn(async () => null),
    getBlock: vi.fn(async () => null),
    insertBlock: vi.fn(async () => null),
    updateBlock: vi.fn(async () => undefined),
    removeBlock: vi.fn(async () => undefined),
    moveBlock: vi.fn(async () => undefined),
    subscribeChanges(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
  return {
    capabilities,
    q,
    customQuery,
    datascriptQuery,
    async emit(change: PluginGraphChangeEvent) { await Promise.all([...listeners].map(listener => listener(change))); }
  };
}

describe("phase-10 fail-first: PluginApp and UI slots", () => {
  it("exposes a PluginApp surface with query, reaction and no raw handle", async () => {
    const capabilities = gateway();
    const facade = createPluginHost({ capabilities: capabilities.capabilities }).facade;
    const app = facade as unknown as {
      App?: Record<string, unknown>;
    };
    // fail-first: App facade is required and must exist here (red until task 2.1 lands).
    expect(app.App).toBeDefined();
    expect(typeof app.App!.q).toBe("function");
    expect(typeof app.App!.customQuery).toBe("function");
    expect(typeof app.App!.datascriptQuery).toBe("function");
    expect(typeof app.App!.onStateChanged).toBe("function");

    const served = await (app.App!.q as (dsl: string) => Promise<unknown>)("[:find ?graph]");
    expect(served).toEqual({ query: "[:find ?graph]" });
    expect(capabilities.q).toHaveBeenCalledWith("[:find ?graph]");
  });

  it("exposes a UI-slot registry with mount/unmount and deterministic collision", () => {
    const capabilities = gateway();
    const host = createPluginHost({ capabilities: capabilities.capabilities }) as unknown as {
      ui?: Record<string, unknown>;
    };
    // fail-first: UI-slot registry is required and must exist here (red until task 3.1 lands).
    expect(host.ui).toBeDefined();
    expect(typeof host.ui!.mount).toBe("function");
    expect(typeof host.ui!.unmount).toBe("function");
  });

  it("keeps App and UI slots free of a raw graph/sqlite write surface", async () => {
    const capabilities = gateway();
    const host = createPluginHost({ capabilities: capabilities.capabilities });
    const facade = host.facade as unknown as Record<string, unknown>;
    const app = (facade.App ?? {}) as unknown as Record<string, unknown>;
    const ui = (host as unknown as Record<string, unknown>).ui ?? {};
    expect(facade).not.toHaveProperty("graphDb");
    expect(app).not.toHaveProperty("transact");
    expect(ui).not.toHaveProperty("transact");
  });
});