# Tasks

## 1. Admission and tests

- [x] 1.1 Freeze approved split, predecessor hashes, exact phase02 scopes and concrete API; obtain structural RED via existing inverse failure/conflict behavior and fresh PRE. Verify: `pnpm test tests/unit/project-journal-composition.test.ts`, `pnpm exec openspec validate add-project-journal-composition --strict`, `pnpm phase:pre`.
- [x] 1.2 Bind CO01–CO10 to behavioral BDD/unit/property contracts and inspect pinned native fixture mapping before production. Verify: `pnpm test:bdd --tags '@project-journal-composition'`, `pnpm test tests/property/project-journal-composition-invariants.test.ts tests/parity/project-journal-composition.test.ts`.

## 2. Trusted composition and history

- [ ] 2.1 Implement isolated semantic preparation, validated seeds/effects, stale/history-generation guard and one retryable commit. Verify: `pnpm test tests/unit/project-journal-composition.test.ts`.
- [ ] 2.2 Implement exact owned shared history, retained system facts, UUID-preserving redo and failure/conflict stack preservation. Verify: `pnpm test tests/unit/project-journal-composition.test.ts tests/unit/outliner.test.ts tests/unit/editor-runtime.test.ts`.
- [ ] 2.3 Pass randomized structure/history invariants and retained phase02 BDD. Verify: `pnpm test tests/property/project-journal-composition-invariants.test.ts tests/property/outliner-invariants.test.ts`, `pnpm test:bdd --tags '@phase-02 or @project-journal-composition'`.
- [ ] 2.4 Execute independent pinned structural oracle; preserve old qualified fixtures and document public decision/source mapping. Verify: `pnpm test tests/parity/project-journal-composition.test.ts tests/parity/outliner.test.ts tests/parity/transaction-engine.test.ts`, `pnpm check:boundaries`.

## 3. Verification and closure

- [ ] 3.1 Complete full verification and implementation/scenario coverage evidence for this prerequisite only. Verify: `pnpm test:parity`, `pnpm verify`, `pnpm exec openspec validate add-project-journal-composition --strict`.
- [ ] 3.2 Freeze closure readiness, predecessor preservation and separately reviewed next-domain handoff criteria. Verify: `pnpm exec openspec validate --all --strict`, `pnpm check:phase-gate`.

## Mandatory lifecycle after implementation task acceptance

These guards are mandatory process transitions, not self-referential implementation checkboxes: OpenSpec Verify → independent fresh POST → actual `pnpm phase:post` PASS → sync/archive this complete prerequisite → post-state validation/audit → closed control with NEXT_PHASE_ALLOWED:false. Failure at any guard blocks closure. Only a new separately reviewed handoff/PRE can open the domain prerequisite. The umbrella remains incomplete.

Tracking correction: original 3.1/3.2 mixed POST/archive execution into the implementation task completion checked by OpenSpec Verify before those same gates, creating a circular bookkeeping dependency. Required actions are retained verbatim as lifecycle guards; product behavior, test commands/assertions and phase exit requirements are unchanged. Fresh review must acknowledge this correction before closure.
