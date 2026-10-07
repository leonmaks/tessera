# Handoff decision: begin Phase 13 remote-api and its PRE cycle

## Date

2026-10-07

## Decision

OpenSpec change `phase-13-remote-api` becomes the next phase carrier and is handed
off from the archived `phase-12-rtc-sync` (Phase 12, archived on 2026-10-07 after a
green machine POST gate with `archiveAllowed: true` under the single-model policy).

Phase 13 (Remote semantic API and hardening) is an **implementation** carrier, not
a pure qualification/archive. The transport-neutral fail-closed semantic gate is
already implemented and green, carried forward through the
`complete-roadmap-features` carrier (tasks 8.3/8.4/8.5, tagged `@phase-13`):
`packages/remote-api` (`createRemoteApi`) covers raw-datom denial, per-operation
payload schemas, `graph:read`/`graph:write` scope checks, authorization hooks,
E2EE fail-closed, bounded observability, size limits, and delegation only to the
injected graph-worker dispatch port. BDD `@remote-api` (6 scenarios/18 steps),
`tests/unit/remote-api.test.ts` (7), `tests/property/remote-api.test.ts` (1) and a
`compatible: false` (`evidence: test-double`) parity fixture all exist and are
green.

What remains for the Phase 13 roadmap exit ("OpenAPI/contract tests") is the
**versioned HTTP packaging surface**: `POST /api/v1/graph` over `node:http`, a
served OpenAPI contract, and OpenAPI/contract + security-failure tests. No HTTP
transport exists today — `createRemoteApi` is transport-neutral. The `remote-semantic-api`
main spec gains an ADDED "Versioned HTTP transport" requirement via this change's
delta. Per the operator decision on 2026-10-07, the phase is scoped to FULL
implementation (ships the missing transport + contract + security tests) rather
than a `skip_specs` archive, so the roadmap exit is closed honestly and not
recorded as a preserved blocker.

This is a planning and handoff checkpoint, not an implementation authorization.
No remote-api product code may be written beyond the fail-first contract tests
until the active change records an eligible PRE PASS. The decision here only:
1. commits the Phase 13 planning artifacts (proposal, delta remote-semantic-api
   spec, design, tasks) and its scope in the phase control record;
2. marks `next-phase-allowed` for the handoff so Phase 13 gets its own
   independent OpenSpec PRE cycle per `docs/workflow-models.md`.

## Handoff scope (Phase 13, `phase-13-remote-api`)

- **Capability**: `remote-semantic-api` (ADDED delta requirement — Versioned HTTP
  transport; the two existing requirements are unchanged).
- **Implementation**: `packages/remote-api` (`src/http.ts` + `src/openapi.ts`,
  exported), `tests/**` (bdd/unit/contract/property), plus the control docs in
  `PROCESS_CONTROL_SCOPE`. Uses the standard-library `node:http` only (no new
  dependency, corporate-proxy constraint).
- **Exit**: OpenAPI/contract tests green; HTTP security-failure tests green
  (raw-denial, 413 oversized, 400 fail-closed before graph authority); BDD
  `@remote-api` extends the HTTP transport scenarios; `compatible: false` parity
  retained; boundary/typecheck/spec/phase-gate PASS; the non-executable upstream
  remote-semantic-HTTP exit recorded in `docs/source-map.md`; a Phase 13 row in
  `docs/VERIFICATION-LEDGER.md`; and the PRE→POST gate cycle completed before
  archive.

## Model assignment (single-model policy)

Implementation/test-fix/review = DeepSeek-V4-Flash-0731-262k (DeepSeek tier 3),
matching the phase matrix for Phase 13 (implementation DEEPSEEK, test QWEN, review
DEEPSEEK; DeepSeek tier 3 satisfies every bound). The review is a fresh read-only
context with honest identity; it must fingerprint non-empty review artifacts before
the `phase:pre` transition gate is run.

## Required next steps (not performed here)

1. Fresh read-only PRE review of the `phase-13-remote-api` planning artifacts →
   produce `evidence/pre-implementation-gate.json` (gateStatus,
   `reviewerContext: "fresh-read-only"`, reviewedArtifacts fingerprints,
   preconditions).
2. `pnpm phase:pre` for the active change (this makes `next-phase-allowed` for
   the handoff).
3. Only after PRE PASS: fail-first BDD + contract + security-failure tests for the
   HTTP transport, then implement `createRemoteApiServer` + OpenAPI document, then
   the full verification chain.
4. Then the POST gate (fresh read-only POST review + `pnpm phase:post`) and a
   separate handoff to the next phase.