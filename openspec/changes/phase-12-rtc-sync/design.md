## Context

The graph worker remains the only graph authority. Ordered sync (`sync-protocol`, `sync-client`, `sync-runtime`) and its BDD/property/parity coverage already exist as an implemented, green capability carried forward through `complete-roadmap-features` tasks 8.1/8.2 (tagged `@phase-12`). Phase 12 as a phase-control carrier is not yet formally opened; this change qualifies and archives it without re-deriving behavior already specified.

## Goals / Non-Goals

**Goals:** open Phase 12 as an active carrier; verify the already-implemented `@phase-12` coverage against the roadmap exit command; confirm green gates; record the non-executable upstream sync-parity boundary; run PRE→POST and archive.

**Non-Goals:** new sync behavior, protocol changes, SQL APIs, or any surface that gives the sync client/server graph authority or a raw database handle.

## Decisions

- **Ordered server**: `createSyncServer` assigns a monotonic `t` position per applied transaction, rejects a `tx/batch` whose `before` differs from the current position with the current position, applies a bounded contiguous prefix with explicit `{ partial, applied }` reporting, and exposes an immutable `snapshot()` (`{ t, txs }`) for checksum reconciliation. (`@tessera-ts/sync-client`)
- **Client pull/rebase/retry**: `createSyncClient.push` pulls and retargets onto the current server position on a stale-reject or partial result; `rebase(mine)` retargets an uncommitted prefix for retry. Presence (`userId`, optional `editingBlockUuid`) is delivered as an ephemeral `presence` message and never becomes a durable graph transaction.
- **Convergence**: `createSyncConvergenceHarness` models two replicas where presence/disconnect are ephemeral; replica B converges across reordered/disconnected/duplicated delivery by committing only the contiguous logical seq prefix, and its normalized checksum must equal replica A's. (`@tessera-ts/sync-runtime`)
- **Parity boundary**: upstream sync is a closed realtime service surface with no runnable pinned-upstream harness; `tests/parity/sync.test.ts` reports `compatible: false` (`evidence: test-double`) and is retained unrelabelled. This is already documented in `docs/source-map.md` and reconfirmed here.
- **Phase carrier**: `skip_specs: true` — the `sync`/`rtc-sync` main specs already encode the Phase 12 contract, so no delta is authored; the change formalizes the phase handoff.

## Risks / Trade-offs

- [Verification finds a gap in existing coverage] → treat as a targeted fix scoped to the sync packages with a fail-first regression, then reconcile scope before the POST gate.
- [Upstream parity permanently non-executable] → retain the `compatible: false` test-double and the non-executable record in `docs/source-map.md`; never relabel as upstream execution.

## Migration Plan

No graph schema migration; a sync server's ordered `t`/tx list and presence map are in-memory and reconstructed on restart; stale-rejection/rebase semantics cover interleaved clients.