## Why

The ordered-sync capability already exists and is green: `packages/sync-protocol` defines the ordered client/server message shapes (`hello`, `pull`, `tx/batch`, `presence`, checksums), `packages/sync-client` implements an ordered `createSyncServer` with stale rejection, pull/rebase/retry, bounded partial-success reporting, an immutable `snapshot()` for checksum reconciliation, and `createSyncClient` with `push`/`rebase`; `packages/sync-runtime` exposes a two-replica `createSyncConvergenceHarness` where presence/disconnect stay ephemeral and replica B converges under reordered/disconnected delivery by committing only the contiguous logical prefix. This was carried forward through the `complete-roadmap-features` carrier (tasks 8.1/8.2, tagged `@phase-12`) and is covered by BDD `@sync` (5 scenarios/17 steps), `tests/unit/sync-runtime.test.ts` (6), `tests/property/sync-convergence.test.ts`, and a `compatible: false` (`evidence: test-double`) parity fixture.

`openspec/specs/sync/spec.md` (5 requirements) and `openspec/specs/rtc-sync/spec.md` (2 requirements) already encode the Phase 12 roadmap contract: server `t` ordering, hello/pull/tx-batch, stale rejection, client pull/rebase/retry, snapshots/checksums, partial-success reporting, and ephemeral presence. Phase 12 of the implementation roadmap therefore has **no remaining behavioural delta to specify**; what is missing is the phase-control handoff checkpoint itself. This change formally opens Phase 12 as a qualification/archive carrier: it verifies the existing `@phase-12` coverage against the roadmap exit commands, records the non-executable upstream sync-adaapter boundary honestly, and archives the phase through the PRE→POST gate sequence.

## What Changes

- Open Phase 12 as an active phase-control change with the ordered-sync capability already present.
- Verify (no new product behavior expected): BDD `@sync`, sync unit/property/parity coverage, `check:boundaries`, `check:specs`, `check:phase-gate`, `openspec validate --strict`, and `typecheck` remain green against the roadmap Phase 12 exit command (convergence simulations, disconnect/reorder/duplicate tests, checksum reconciliation).
- Confirm the parity boundary: upstream sync is a closed realtime service surface, not a standalone differential harness; no runnable pinned-upstream sync adapter exists on this host. The parity fixture (`tests/parity/sync.test.ts`) stays `compatible: false` (`evidence: test-double`) and is retained unrelabelled.
- Record the Phase 12 non-executable sync-parity exit in `docs/source-map.md` alongside the existing environment blockers (this is already documented; reconfirm and keep aligned).
- Update `docs/VERIFICATION-LEDGER.md` with a Phase 12 qualification row.
- Run the Phase 12 PRE (qualification) and POST gates and archive the change.

## Capabilities

### New Capabilities

None. The ordered-sync capability is already specified by the existing `sync` and `rtc-sync` specs; this change is marked `skip_specs: true` (no spec-level delta).

### Modified Capabilities

None. No existing requirement changes; the `sync`/`rtc-sync` main specs already cover the Phase 12 contract and remain unchanged.

## Impact

- **Code**: none expected. This is a qualification/archive change over already-implemented sync packages (`sync-protocol`, `sync-client`, `sync-runtime`) and their tests. Any gap found during verification is treated as a targeted fix scoped to the sync packages.
- **Compatibility level**: ordered local sync (documented non-equivalence for upstream execution). The sync server/client operate only over ordered semantic operations; presence is ephemeral; no raw datom surface.
- **Persistence/protocol**: none. No schema, migration or protocol change.
- **Upstream evidence**: pinned baseline `be800f171172c259d4dd942346e4d247a0783738`; no runnable pinned-upstream sync adapter exists, so parity stays `compatible: false` (`evidence: test-double`) and is never relabelled as upstream execution.
- **Testing**: run the existing `@phase-12`/`@sync` suite and the full verification chain; add no new product tests unless a verification gap requires a targeted regression.

## Migration / Rollback

No migration. Qualification/archive change with no durable-schema or code change; rollback is a git revert with no user-graph impact.