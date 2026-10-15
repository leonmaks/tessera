import fc from "fast-check";
import { expect, it } from "vitest";
import { createPluginHost, type PluginCapabilityGateway, type PluginGraphChangeEvent } from "../../packages/plugin-host/src/index.js";

interface SafetyGateway {
  capabilities: PluginCapabilityGateway;
  writes: string[];
}

function safetyGateway(): SafetyGateway {
  const listeners = new Set<(event: PluginGraphChangeEvent) => void | Promise<void>>();
  const writes: string[] = [];
  const writePort = (name: string, result: unknown = undefined) => async () => { writes.push(name); return result; };
  const capabilities: PluginCapabilityGateway = {
    q: async <T,>(dsl: string) => ({ dsl }) as unknown as T,
    customQuery: async <T,>(query: string) => ({ query }) as unknown as T,
    datascriptQuery: async <T,>(query: string, ...inputs: readonly unknown[]) => ({ query, inputs }) as unknown as T,
    getCurrentBlock: async () => null,
    getBlock: async () => null,
    insertBlock: writePort("insertBlock") as unknown as PluginCapabilityGateway["insertBlock"],
    updateBlock: writePort("updateBlock") as unknown as PluginCapabilityGateway["updateBlock"],
    removeBlock: writePort("removeBlock") as unknown as PluginCapabilityGateway["removeBlock"],
    moveBlock: writePort("moveBlock") as unknown as PluginCapabilityGateway["moveBlock"],
    subscribeChanges(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; }
  };
  return { capabilities, writes };
}

type PluginOp =
  | { readonly kind: "app.q"; readonly dsl: string }
  | { readonly kind: "app.customQuery"; readonly query: string }
  | { readonly kind: "app.datascriptQuery"; readonly query: string; readonly inputs: readonly number[] }
  | { readonly kind: "ui.mount"; readonly slot: string; readonly component: string }
  | { readonly kind: "ui.unmount"; readonly slot: string };

const slotArb: fc.Arbitrary<string> = fc.stringMatching(/^[a-z]{1,12}$/);

const opArb: fc.Arbitrary<PluginOp> = fc.oneof(
  fc.record({ kind: fc.constant("app.q" as const), dsl: fc.stringMatching(/^\[:find .+\]$/) }),
  fc.record({ kind: fc.constant("app.customQuery" as const), query: fc.stringMatching(/^\S.*$/) }),
  fc.record({ kind: fc.constant("app.datascriptQuery" as const), query: fc.stringMatching(/^\S.*$/), inputs: fc.array(fc.integer(), { maxLength: 3 }) }),
  fc.record({ kind: fc.constant("ui.mount" as const), slot: slotArb, component: fc.string() }),
  fc.record({ kind: fc.constant("ui.unmount" as const), slot: slotArb })
);

it("App reads and UI mounts/unmounts never mutate the graph or expose a raw database handle", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.array(opArb, { minLength: 0, maxLength: 100 }),
      async (ops) => {
        const gateway = safetyGateway();
        const host = createPluginHost({ capabilities: gateway.capabilities });
        const facade = host.facade as unknown as {
          App?: { q(dsl: string): Promise<unknown>; customQuery(q: string): Promise<unknown>; datascriptQuery(q: string, ...inputs: readonly unknown[]): Promise<unknown> };
        };
        const app = facade.App!;
        const ui = host.ui as unknown as { mount(slot: string, component: unknown): void; unmount(slot: string): void };

        for (const op of ops) {
          if (op.kind === "app.q") await app.q(op.dsl);
          else if (op.kind === "app.customQuery") await app.customQuery(op.query);
          else if (op.kind === "app.datascriptQuery") await app.datascriptQuery(op.query, ...op.inputs);
          else if (op.kind === "ui.mount") { try { ui.mount(op.slot, op.component); } catch { /* deterministic collision is not a write */ } }
          else ui.unmount(op.slot);
        }

        expect(gateway.writes).toEqual([]);
        const raw = host as unknown as Record<string, unknown>;
        const appRaw = (app as unknown as Record<string, unknown>);
        const uiRaw = (ui as unknown as Record<string, unknown>);
        expect(raw).not.toHaveProperty("graphDb");
        expect(appRaw).not.toHaveProperty("transact");
        expect(uiRaw).not.toHaveProperty("transact");
      }
    ),
    { numRuns: 100 }
  );
});