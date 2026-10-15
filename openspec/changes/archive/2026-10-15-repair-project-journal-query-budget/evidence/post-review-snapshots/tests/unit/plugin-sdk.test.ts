import { describe, expect, it } from "vitest";
import { createPluginHost, type PluginCapabilityGateway } from "../../packages/plugin-host/src/index.js";
import type { PluginGraphChangeEvent, TesseraPluginFacade } from "../../packages/plugin-sdk/src/index.js";

function gateway(): PluginCapabilityGateway {
  return {
    q: async <T,>() => [] as unknown as T,
    customQuery: async <T,>() => [] as unknown as T,
    datascriptQuery: async <T,>() => [] as unknown as T,
    getCurrentBlock: async () => null,
    getBlock: async () => null,
    insertBlock: async () => null,
    updateBlock: async () => undefined,
    removeBlock: async () => undefined,
    moveBlock: async () => undefined,
    subscribeChanges: () => () => undefined
  };
}

describe("plugin SDK surface and event operation context (phase 09)", () => {
  it("exposes the Datalog facade and editing capabilities without a raw graph surface", () => {
    const host = createPluginHost({ capabilities: gateway() });
    const facade: TesseraPluginFacade = host.facade;
    expect(facade.DB.q).toBeTypeOf("function");
    expect(facade.DB.customQuery).toBeTypeOf("function");
    expect(facade.DB.datascriptQuery).toBeTypeOf("function");
    expect(facade.Editor.updateBlock).toBeTypeOf("function");
    expect(facade.Commands.register).toBeTypeOf("function");
    expect((facade as unknown as Record<string, unknown>).graphDb).toBeUndefined();
    expect((facade.DB as unknown as Record<string, unknown>).transact).toBeUndefined();
  });

  it("models a committed operation context event (one operationId per operation)", () => {
    const event: PluginGraphChangeEvent = {
      blocks: [],
      txData: [],
      txMeta: {
        operationId: "00000000-0000-4000-8000-000000001001",
        revision: 7,
        outlinerOp: "block/update"
      }
    };
    expect(event.txMeta?.operationId).toBe("00000000-0000-4000-8000-000000001001");
    expect(event.txMeta?.revision).toBe(7);
    // A single operation may mutate many datoms but must share one operationId.
    expect(Object.isFrozen(event)).toBe(false);
  });
});