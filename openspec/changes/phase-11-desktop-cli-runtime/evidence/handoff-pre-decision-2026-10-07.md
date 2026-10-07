# Handoff decision: begin Phase 11 desktop-cli-runtime and its PRE cycle

## Date

2026-10-07

## Decision

OpenSpec change `phase-11-desktop-cli-runtime` becomes the next phase carrier
and is handed off from the archived `phase-10-plugin-compatibility` (Phase 10,
archived on 2026-10-07 after a green machine POST gate with `archiveAllowed:
true` under the single-model policy).

This is a planning and handoff checkpoint, not an implementation authorization.
No desktop/CLI product code may be written until the active change records an
eligible PRE PASS. The decision here only:
1. commits the Phase 11 planning artifacts (proposal, delta desktop-cli-runtime
   spec, design, tasks) and its scope in the phase control record;
2. marks `next-phase-allowed` for the handoff so Phase 11 gets its own
   independent OpenSpec PRE cycle per `docs/workflow-models.md`.

## Handoff scope (Phase 11, `phase-11-desktop-cli-runtime`)

- **Capability**: `desktop-cli-runtime` (modified) — add a bounded server-list
  surface, health/events/shutdown control routes, a real CLI client in
  `apps/cli` that talks only to semantic/control routes, and an end-to-end
  backup/restore path, per `specs/desktop-cli-runtime/spec.md`. The three
  existing requirements (exclusive/recoverable daemon lifecycle, semantic
  routes, SQLite-consistent backup) are unchanged.
- **Implementation**: `packages/desktop-cli-runtime`, `apps/cli`
  (optionally `packages/domain`/`graph-db` only if an additional route/restore
  helper is required), plus `tests/**`, documentation and the two control docs
  listed in `PROCESS_CONTROL_SCOPE`.
- **Exit**: BDD `@desktop-cli-runtime`/`@phase-11`, failing-then-green
  unit/property tests, `compatible: false` parity retained, boundary/
  typecheck/spec/phase-gate PASS, and the non-executable upstream
  desktop/CLI-control-plane exit recorded — no upstream-execution claim, no
  weakened test.

## Model assignment (single-model policy)

Implementation/test-fix/review = DeepSeek-V4-Flash-0731-262k (DeepSeek tier 3),
matching the phase matrix for Phase 11. The review is a fresh read-only context
with honest identity; it must fingerprint non-empty review artifacts before the
`phase:pre` transition gate is run.

## Required next steps (not performed here)

1. Fresh read-only PRE review of the `phase-11-desktop-cli-runtime` planning
   artifacts → produce `evidence/pre-implementation-gate.json` (gateStatus,
   `reviewerContext: "fresh-read-only"`, reviewedArtifacts fingerprints,
   preconditions).
2. `pnpm phase:pre` for the active change (this makes `next-phase-allowed`
   for the handoff).
3. Only after PRE PASS: BDD → failing TDD/property → implementation inside the
   frozen scope → focused tests → parity → `pnpm verify`.
4. Then the POST gate and a separate handoff to Phase 12.