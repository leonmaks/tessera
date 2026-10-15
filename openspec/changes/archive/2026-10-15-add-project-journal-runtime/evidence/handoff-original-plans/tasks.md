# Tasks

## 1. Independent handoff

- [ ] 1.1 Freeze exact wire/DTO/identity/receipt/recovery contracts and scope; restore preserved runtime admission assertions with updated validated wire schema, retain original assertions/logs and obtain fresh PRE. Verify: `pnpm test tests/unit/project-journal-atomicity.test.ts`, `pnpm exec openspec validate add-project-journal-runtime --strict`, `pnpm phase:pre`.

## 2. Single-authority runtime

- [ ] 2.1 Add real-file identity/conflict/reopen RED and implement additive identity before ready. Verify: `pnpm test tests/unit/workspace-identity-runtime.test.ts tests/unit/journal-runtime.test.ts`.
- [ ] 2.2 Add atomic/replay/undo-conflict RED; integrate domain/composition through sole worker queue and durable semantic receipts. Verify: `pnpm test tests/unit/project-journal-runtime.test.ts tests/unit/project-journal-atomicity.test.ts tests/unit/editor-runtime.test.ts`.
- [ ] 2.3 Implement bounded Datalog projections and validated portable DTO/command transport; one coherent revision and no duplicated publication. Verify: `pnpm test tests/unit/project-journal-query.test.ts tests/unit/editor-query.test.ts tests/parity/query-engine.test.ts`.
- [ ] 2.4 Add recovery/storage/stale RED and same-carrier bounded intents with existing rich drafts, graph binding and recovery-only invalid/foreign/reversed intents. Verify: `pnpm test tests/unit/capture-intent-codec.test.ts tests/property/capture-intent-invariants.test.ts tests/unit/session-codec.test.ts`.

## 3. Verification and closure

- [ ] 3.1 Runtime BDD/restart/browser authority, full verification and independent POST for this complete prerequisite. Verify: `pnpm test:bdd --tags '@project-journals and (@runtime or @admission)'`, `pnpm test:e2e tests/e2e/browser-worker.spec.ts`, `pnpm test:parity`, `pnpm verify`, `pnpm phase:post`.
- [ ] 3.2 Sync/archive with preserved reports and separately reviewed UI/umbrella handoff. Verify: `pnpm exec openspec validate --all --strict`, `pnpm check:phase-gate`.
