import { describe, expect, it, vi } from "vitest";
import type { UUID } from "../../packages/domain/src/index.js";
import { createAuthoritativeQueryService } from "../../packages/graph-worker/src/index.js";

const node = (uuid: string, links: string[]) => ({ uuid: uuid as UUID, attributes: { ":block/link": links.map(to => ({ type: "entity" as const, uuid: to as UUID })) } });
const R = "00000000-0000-4000-8000-000000000801";
const A = "00000000-0000-4000-8000-000000000811";
const B = "00000000-0000-4000-8000-000000000812";
const C = "00000000-0000-4000-8000-000000000813";

describe("worker-backed bounded graph projection (phase 09)", () => {
  it("projects a deterministic neighborhood constrained by node and edge caps", async () => {
    const scan = vi.fn(async () => [
      node(R, [A, B, C]),
      node(A, [B]),
      node(B, []),
      node(C, []),
    ]);
    const queries = createAuthoritativeQueryService({ scan });
    await expect(queries.query("graph.projection", { root: R as UUID, maxNodes: 2, maxEdges: 1 })).resolves.toEqual({
      nodes: [R, A],
      edges: [{ from: R, to: A }],
    });
  });

  it("rejects invalid projection limits deterministically", async () => {
    const scan = vi.fn(async () => [node(R, [A])]);
    const queries = createAuthoritativeQueryService({ scan });
    await expect(queries.query("graph.projection", { root: R as UUID, maxNodes: 2, maxEdges: 1 })).resolves.toEqual({
      nodes: [R, A],
      edges: [{ from: R, to: A }],
    });
    await expect(queries.query("graph.projection", { root: R as UUID, maxNodes: 0, maxEdges: 1 })).rejects.toThrow();
  });
});