import { normalizedChecksum } from "@tessera-ts/sync-client";

export type ConvergenceOp = "push" | "presence" | "disconnect";

interface AppliedRecord {
  readonly seq: number;
  readonly kind: ConvergenceOp;
  /** Present only for durable "push" operations; the stable logical ordering token. */
  readonly token?: string;
  readonly delay: number;
}

/**
 * A two-replica convergence harness. Replica A is the authoritative writer that
 * assigns a stable logical order (seq) to every observed operation. Replica B
 * receives the same operations over a reordered/disconnected link (arrival order
 * follows `delay`) and must converge to the same durable state by applying only
 * the contiguous logical prefix at each step — i.e. an ordered batch with stale
 * push/rebase — while treating `presence` as ephemeral and `disconnect` as a
 * transient gap that never becomes durable graph state.
 */
export function createSyncConvergenceHarness() {
  let durableSeq = 0;
  const stateA: string[] = [];
  let stateB: readonly string[] = [];

  function applyReplicaA(op: ConvergenceOp, delay: number): AppliedRecord {
    if (op !== "push") {
      // Presence and disconnect are ephemeral: they never participate in the durable
      // logical order and are delivered to the peer only as latency (delay) signals.
      return { seq: 0, kind: op, delay };
    }
    const seq = durableSeq++;
    const token = `push-${seq}`;
    stateA.push(token);
    return { seq, kind: "push", token, delay };
  }

  function replayOnReplicaB(applied: readonly AppliedRecord[]): readonly string[] {
    // Delivery arrives at B ordered by latency (lower delay first), independent of
    // the logical seq assigned on A — simulating reordered delivery and disconnects.
    const received = [...applied].sort((a, b) => a.delay - b.delay);
    const durable = received.filter((r) => r.kind === "push");
    // Converge by committing the contiguous logical prefix in seq order at each step.
    const state: string[] = [];
    let expected = 0;
    for (let pass = 0; pass < durable.length; pass++) {
      const next = durable.find((r) => r.seq === expected);
      if (next !== undefined && next.token !== undefined) {
        state.push(next.token);
        expected += 1;
      }
    }
    stateB = state;
    return stateB;
  }

  return {
    applyReplicaA,
    replayOnReplicaB,
    checksumReplicaA: () => normalizedChecksum(stateA),
    checksumReplicaB: () => normalizedChecksum(stateB),
    checksumMirrored(mirrored: readonly string[]): string {
      return normalizedChecksum(mirrored);
    },
  };
}