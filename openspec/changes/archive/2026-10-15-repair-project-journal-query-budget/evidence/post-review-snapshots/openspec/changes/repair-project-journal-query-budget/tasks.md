# Tasks

## 1. Admission

- [x] 1.1 Freeze UI/current prerequisites and explicit one-file previous-phase repair decision; add QB01–QB03 BDD and real-file volume RED before production. Verify `pnpm test tests/unit/project-journal-query-budget.test.ts`, `pnpm test:bdd --tags '@project-journal-query-budget'`, `pnpm check:phase-gate`, `pnpm exec openspec validate repair-project-journal-query-budget --strict`.
- [x] 1.2 Obtain fresh read-only PRE and actual machine PRE. Verify finalized report fingerprints and `pnpm phase:pre`.

## 2. Private query fact projection

- [x] 2.1 Project only fixed-query fact columns while retaining full metadata/snapshot, unchanged engine/clauses/limits, single authority and no writes. Verify `pnpm test tests/unit/project-journal-query-budget.test.ts tests/unit/project-journal-query.test.ts tests/unit/editor-query.test.ts tests/property/workspace-journal-invariants.test.ts` and `pnpm test:bdd --tags '@project-journal-query-budget'`.
- [x] 2.2 Run unchanged native/runtime/worker/parity integration and full verification; document exact evidence qualifications, no new architecture/protocol decision. Verify `pnpm test:parity`, `pnpm test:e2e tests/e2e/browser-worker.spec.ts tests/e2e/project-journal-worker.spec.ts`, `pnpm verify`, `pnpm exec openspec validate --all --strict`.

## 3. Lifecycle readiness

- [ ] 3.1 Own verification plus frozen dependency/UI integrity and fresh independent POST; actual machine POST before archive. Verify `pnpm check:phase-gate`, `pnpm phase:post`; archive only after full exit criteria, no specs sync for intentional implementation-only skip.

Separate UI handoff is mandatory after closure. Original71 examples, including PJ40 unchanged, remain pending full umbrella acceptance. A report does not authorize automatically continuing UI.
