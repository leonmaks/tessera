import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { UUID } from "../../../packages/domain/src/index.js";
import { createAuthoritativeQueryService } from "../../../packages/graph-worker/src/index.js";

interface World {
  service?: ReturnType<typeof createAuthoritativeQueryService>;
  projection?: { nodes: readonly string[]; edges: readonly { from: string; to: string }[] };
}

const ROOT = "00000000-0000-4000-8000-000000000801";
const A = "00000000-0000-4000-8000-000000000811";
const B = "00000000-0000-4000-8000-000000000812";
const C = "00000000-0000-4000-8000-000000000813";

Given("a root block with three linked blocks", function (this: World) {
  this.service = createAuthoritativeQueryService({
    scan: async () => [
      { uuid: ROOT as UUID, attributes: { ":block/link": [{ type: "entity" as const, uuid: A as UUID }, { type: "entity" as const, uuid: B as UUID }, { type: "entity" as const, uuid: C as UUID }] } },
      { uuid: A as UUID, attributes: {} },
      { uuid: B as UUID, attributes: {} },
      { uuid: C as UUID, attributes: {} },
    ],
  });
});

When("I project the neighborhood with {int} nodes and {int} edge", async function (this: World, maxNodes: number, maxEdges: number) {
  this.projection = await this.service!.query("graph.projection", { root: ROOT as UUID, maxNodes, maxEdges });
});

Then("the projection contains no more than {int} nodes and {int} edge", function (this: World, nodes: number, edges: number) {
  assert.ok(this.projection!.nodes.length <= nodes);
  assert.ok(this.projection!.edges.length <= edges);
  assert.ok(this.projection!.nodes.includes(ROOT));
});