# Tasks

## 1. Admission

- [x] 1.1 Freeze exact handoff/scope, preserve originals and obtain fresh planning review; write BDD/tests and honest RED, then fresh PRE/machine PRE before production. Verify: `pnpm exec openspec validate add-project-journal-runtime --strict`, `pnpm test tests/unit/workspace-identity-runtime.test.ts tests/unit/project-journal-atomicity.test.ts`, `pnpm phase:pre`.

## 2. Portable authority and identity

- [x] 2.1 Add real-driver equivalence/rollback and adoption contracts, then extract existing EAV core into Node/OPFS ports without changing schema/transaction semantics. Verify: `pnpm test tests/unit/browser-graph-adapter.test.ts tests/unit/transaction-engine.test.ts tests/unit/graph-db-recovery.test.ts tests/unit/graph-db-migrations.test.ts tests/unit/graph-db-foundation.test.ts`, `pnpm test:parity`.
- [x] 2.2 Add identity/reopen/copy/conflict RED, implement real readiness initialization and only frozen old readiness setup exceptions. Verify: `pnpm test tests/unit/workspace-identity-runtime.test.ts tests/unit/editor-runtime.test.ts tests/unit/journal-runtime.test.ts tests/unit/editor-worker.test.ts tests/unit/desktop-host.test.ts`.

## 3. Operations and queries

- [x] 3.1 Restore capture assertions with approved wire; add atomic/replay/reversal/restart/inline-topic/task and failure contracts before integrating closed domain/composition on sole queue. Verify: `pnpm test tests/unit/project-journal-runtime.test.ts tests/unit/project-journal-atomicity.test.ts`, `pnpm test tests/parity/project-journal-runtime.test.ts`.
- [x] 3.2 Add protected-root/generic-bypass/global-inverse-conflict RED and feature candidate validation without changing closed composition/domain. Verify: `pnpm test tests/unit/project-journal-atomicity.test.ts tests/unit/project-journal-runtime.test.ts`.
- [x] 3.3 Add coherent bounded Datalog projections, direct/rollup/date-role/legacy contracts and invariants. Verify: `pnpm test tests/unit/project-journal-query.test.ts tests/property/workspace-journal-invariants.test.ts tests/unit/editor-query.test.ts`, `pnpm test tests/parity/query-engine.test.ts`.

## 4. Transport and recovery

- [ ] 4.1 Add strict portable protocol and Node/browser/HTTP/desktop adapters on existing trust boundaries; validate equal-revision tuples and publish once. Verify: `pnpm test tests/unit/workspace-protocol.test.ts tests/unit/workspace-client-context.test.ts tests/unit/desktop-host.test.ts`, `pnpm test:e2e tests/e2e/browser-worker.spec.ts tests/e2e/project-journal-worker.spec.ts`, `pnpm build:desktop`.
- [x] 4.2 Add bounded pending-intent/ACK/foreign/reversed/storage RED and codecs/ports; preserve latest rich draft once and old session roundtrips. Verify: `pnpm test tests/unit/capture-intent-codec.test.ts tests/property/capture-intent-invariants.test.ts tests/unit/session-codec.test.ts`.

## 5. Integration readiness

- [x] 5.1 Bind and run own PR01–PR13 runtime-carrier contracts without undefined/zero-test substitutions, preserving all original60/71 examples as pending full UI acceptance. Verify: `pnpm test:bdd --tags '@project-journals and @runtime-carrier'`.
- [ ] 5.2 Verify real-file/browser ownership/reopen, retained desktop behavior, full native parity, serial full verify and own OpenSpec Verify readiness for independent POST; update the admitted architecture decision only when implemented and verified. Verify: `pnpm test:parity`, `pnpm verify`, `pnpm test:desktop tests/desktop/client.spec.ts tests/desktop/cross-shell.spec.ts`, `pnpm exec openspec validate --all --strict`, `pnpm check:phase-gate`.

Fresh independent POST, actual machine POST, exact spec sync/archive/strict audit and separately reviewed UI handoff remain mandatory lifecycle guards after these implementation/readiness tasks. No circular archive checkbox and no next phase automatically.
