import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { runParity } from "../../packages/compatibility-oracle/src/index.js";
import type { CanonicalSnapshot, CompatibilityScenario, ParityProvider, ReferenceProvider } from "../../packages/compatibility-oracle/src/index.js";
import { projectGraph, type GraphEdge } from "../../packages/graph-projection/src/index.js";
import { baseline, sha } from "../support/harness.js";

const scenario = JSON.parse(readFileSync(new URL("../fixtures/parity/graph-projection/bounded-neighborhood.scenario.json", import.meta.url), "utf8")) as CompatibilityScenario;
const ROOT = "00000000-0000-4000-8000-000000000901";
const A = "00000000-0000-4000-8000-000000000902";
const B = "00000000-0000-4000-8000-000000000903";
const snapshot: CanonicalSnapshot = { graphLabel: scenario.id, nodes: [{ uuid: ROOT, kind: "projection-node", content: "root", tags: [], refs: [], properties: {} }] };

const candidate: ParityProvider = {
  name: "phase09-projection-candidate",
  async execute() {
    const edges: GraphEdge[] = [{ from: ROOT, to: A }, { from: ROOT, to: B }];
    const projection = projectGraph(ROOT, edges, { maxNodes: 2, maxEdges: 1 });
    const rootIncluded = projection.nodes.includes(ROOT);
    const boundedAtLeastOneNeighbour = projection.nodes.length <= 2 && projection.edges.length <= 1;
    return rootIncluded && boundedAtLeastOneNeighbour ? snapshot : { ...snapshot, nodes: [] };
  }
};
const reference: ReferenceProvider = { name: "phase09-fixture-test-double", baselineCommit: sha, evidence: "test-double", async execute() { return snapshot; } };

it("keeps Phase 09 bounded graph projection provenance explicit", async () => {
  await expect(runParity(baseline, scenario, candidate, reference)).resolves.toMatchObject({ equal: true, compatible: false });
});