# Handoff decision: begin Phase 10 plugin-compatibility and its PRE cycle

## Date

2026-10-07

## Decision

OpenSpec change `phase-10-plugin-compatibility` becomes the next phase carrier
and is handed off from the completed `complete-roadmap-features` (Phase 09,
whose own tasks are all closed, with two preserved environment blockers —
`UPSTREAM_PARSER_ORACLE_MISSING` and the `cross-shell.spec.ts` chromium
dependency — recorded in the verification ledger as active gates that must stay
unrelabelled).

This is a planning and handoff checkpoint, not an implementation authorization.
No plugin product code may be written until the active change records an
eligible PRE PASS. The decision here only:
1. commits the Phase 10 planning artifacts (proposal, delta plugin spec,
   design, tasks) and its scope in the phase control record;
2. marks `next-phase-allowed` for the handoff so Phase 10 gets its own
   independent OpenSpec PRE cycle per `docs/workflow-models.md`.

## Handoff scope (Phase 10, `phase-10-plugin-compatibility`)

- **Capability**: `plugins` (modified) — add an App facade and UI slots as a
  separate host concern, per `specs/plugins/spec.md`.
- **Implementation**: `packages/plugin-sdk`, `packages/plugin-host`
  (optionally `packages/graph-client`/`graph-worker` only if a read port is
  required), plus `tests/**`, documentation and the two control docs listed in
  `PROCESS_CONTROL_SCOPE`.
- **Exit**: BDD `@plugins`/`@phase-10`, failing-then-green unit/property tests,
  `compatible: false` parity retained, boundary/typecheck/spec/phase-gate
  PASS, and the non-executable upstream `compatibility test plugin` boundary
  recorded — no upstream-execution claim, no weakened test.

## Model assignment (single-model policy)

Implementation/test-fix/review = DeepSeek-V4-Flash-0731-262k (DeepSeek tier 3),
matching the phase matrix for Phase 10. The review is a fresh read-only context
with honest identity; it must fingerprint non-empty review artifacts before the
`phase:pre` transition gate is run.

## Required next steps (not performed here)

1. Fresh read-only PRE review of the `phase-10-plugin-compatibility` planning
   artifacts → produce `evidence/pre-implementation-gate.json` (gateStatus,
   `reviewerContext: "fresh-read-only"`, reviewedArtifacts fingerprints,
   preconditions).
2. `pnpm phase:pre` for the active change.
3. Only after PRE PASS: BDD → failing TDD/property → implementation inside the
   frozen scope → focused tests → parity → `pnpm verify`.
4. Then the POST gate and a separate handoff to Phase 11.