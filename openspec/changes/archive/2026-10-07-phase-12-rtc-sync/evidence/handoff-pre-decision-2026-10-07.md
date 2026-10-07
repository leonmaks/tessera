# Handoff decision: begin Phase 12 rtc-sync and its PRE cycle

## Date

2026-10-07

## Decision

OpenSpec change `phase-12-rtc-sync` becomes the next phase carrier and is handed
off from the archived `phase-11-desktop-cli-runtime` (Phase 11, archived on
2026-10-07 after a green machine POST gate with `archiveAllowed: true` under the
single-model policy).

Phase 12 is a **qualification/archive** carrier, not a greenfield
implementation. The ordered-sync capability is already implemented and green,
carried forward through the `complete-roadmap-features` carrier (tasks 8.1/8.2,
tagged `@phase-12`): `packages/sync-protocol`, `packages/sync-client`,
`packages/sync-runtime` (ordered server `t` positions, hello/pull/tx-batch,
stale push/rebase/retry, ephemeral presence, snapshots/checksums,
partial-success reporting, and a two-replica convergence harness). The `sync`
and `rtc-sync` main specs already encode the Phase 12 roadmap contract, so this
change is declared `skip_specs: true` (no spec-level delta).

This is a planning and handoff checkpoint, not an implementation
authorization. No sync product code may be written beyond targeted gap fixes
until the active change records an eligible PRE PASS. The decision here only:
1. commits the Phase 12 qualification artifacts (proposal, design, tasks) and
   its scope in the phase control record;
2. marks `next-phase-allowed` for the handoff so Phase 12 gets its own
   independent OpenSpec PRE cycle per `docs/workflow-models.md`.

## Handoff scope (Phase 12, `phase-12-rtc-sync`)

- **Capability**: `sync`/`rtc-sync` (unchanged, `skip_specs: true`) — the
  ordered-sync contract is already in the main specs; no ADDED/MODIFIED/REMOVED
  requirement is authored.
- **Implementation**: none expected; `packages/sync-protocol`,
  `packages/sync-client`, `packages/sync-runtime`, plus `tests/**` and the
  control docs in `PROCESS_CONTROL_SCOPE`. Any gap found during verification is
  a targeted fix scoped to these packages with a fail-first regression.
- **Exit**: BDD `@sync` (5 scenarios/17 steps), sync unit/property (already
  green), `compatible: false` parity retained, boundary/typecheck/spec/phase-gate
  PASS, the non-executable upstream sync-adaapter exit recorded in
  `docs/source-map.md`, a Phase 12 row in `docs/VERIFICATION-LEDGER.md`, and the
  PRE→POST gate cycle completed before archive.

## Model assignment (single-model policy)

Implementation/test-fix/review = DeepSeek-V4-Flash-0731-262k (DeepSeek tier 3),
matching the phase matrix for Phase 12. The review is a fresh read-only context
with honest identity; it must fingerprint non-empty review artifacts before the
`phase:pre` transition gate is run.

## Required next steps (not performed here)

1. Fresh read-only PRE review of the `phase-12-rtc-sync` planning artifacts →
   produce `evidence/pre-implementation-gate.json` (gateStatus,
   `reviewerContext: "fresh-read-only"`, reviewedArtifacts fingerprints,
   preconditions).
2. `pnpm phase:pre` for the active change (this makes `next-phase-allowed` for
   the handoff).
3. Only after PRE PASS: run the scoped verification chain (BDD `@sync`, sync
   unit/property/parity, boundary/typecheck/spec/phase-gate), confirm no
   behavioural gap, reconcile any gap with a fail-first regression.
4. Then the POST gate (fresh read-only POST review + `pnpm phase:post`) and a
   separate handoff to Phase 13.