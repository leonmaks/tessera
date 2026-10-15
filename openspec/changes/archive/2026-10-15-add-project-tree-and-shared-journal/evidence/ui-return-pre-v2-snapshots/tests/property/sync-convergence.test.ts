import { expect, it } from "vitest";
import fc from "fast-check";
// fail-first: the sync convergence harness is a Phase 09 task 8.1 deliverable.
// It does not exist yet, which is what makes this property file red (module not found,
// and the typecheck fails on the same unresolved import). Task 8.2 must provide it in
// the sync runtime package so this property converges over reordered/disconnected/
// duplicated ordered delivery.
// eslint-disable-next-line import/no-unresolved
import { createSyncConvergenceHarness } from "../../packages/sync-runtime/src/index.js";

const operations = fc.array(fc.oneof(fc.constant("push"), fc.constant("presence"), fc.constant("disconnect")), { maxLength: 20 });
const ordering = fc.array(fc.integer({ min: 0, max: 100000 }), { maxLength: 20 });

it("converges two replicas under reordered, disconnected and duplicated ordered delivery", () => {
  fc.assert(
    fc.property(operations, ordering, (ops, seq) => {
      const harness = createSyncConvergenceHarness();
      const applied = ops.map((op, index) => harness.applyReplicaA(op, delayed(seq, index)));
      const mirrored = harness.replayOnReplicaB(applied);
      // Ordered batches, stale rebase and duplicate/disconnect must not diverge the replicas.
      expect(harness.checksumReplicaA()).toBe(harness.checksumReplicaB());
      expect(harness.checksumMirrored(mirrored)).toBe(harness.checksumReplicaA());
    }),
    { numRuns: 50 }
  );
});

function delayed(sequence: readonly number[], index: number): number { return sequence[index] ?? 0; }