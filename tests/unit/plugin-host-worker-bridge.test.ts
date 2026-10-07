import { describe, expect, it } from "vitest";
import type { GraphId, OperationId, Revision, UUID } from "../../packages/domain/src/index.js";
import { createGraphWorker } from "../../packages/graph-worker/src/index.js";
// fail-first: the worker↔plugin operation-context bridge is a Phase 09 task 6.4 deliverable.
// The export below does not exist yet, which is what makes this test file red.
// eslint-disable-next-line import/no-unresolved
import { connectPluginHostToWorker } from "../../packages/plugin-host/src/index.js";
import type { PluginGraphChangeEvent } from "../../packages/plugin-sdk/src/index.js";

const OP_ID = "00000000-0000-4000-8000-000000008201" as OperationId;
const GRAPH_ID = "00000000-0000-4000-8000-000000008202" as GraphId;
const UUID_OF = "00000000-0000-4000-8000-000000008203" as UUID;
const REVISION = 11 as Revision;

function makeWorker() {
  return createGraphWorker({
    execute: async command => ({
      operationId: command.commandId,
      transactionId: 1,
      revision: REVISION,
      result: { ok: true },
      delta: {
        graphId: command.graphId,
        rev: REVISION,
        operationId: command.commandId,
        blocks: [],
        deleted: [],
        children: [],
        affectedResources: []
      }
    }),
    query: async () => ({}),
  });
}

describe("plugin host ↔ graph worker operation-context bridge (phase 09, task 6.4)", () => {
  it("routes a committed worker delta to plugin observers carrying the same operationId and monotonic revision", async () => {
    const worker = makeWorker();
    const host = connectPluginHostToWorker(worker, {});
    const metas: Readonly<{ operationId?: string; revision?: number }>[] = [];
    host.facade.DB.onChanged((event: PluginGraphChangeEvent) => { metas.push(event.txMeta ?? {}); });

    const result = await worker.execute({
      commandId: OP_ID,
      graphId: GRAPH_ID,
      actor: { kind: "user" },
      command: { kind: "block.update", uuid: UUID_OF, content: "changed" }
    });

    expect(result.operationId).toBe(OP_ID);
    expect(metas.length).toBe(1);
    expect(metas[0]).toMatchObject({ operationId: OP_ID, revision: REVISION });
  });
});