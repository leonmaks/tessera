# OpenSpec implementation verification — composition prerequisite

Scope: active `add-project-journal-composition`, not the complete shared-journal UI. Schema spec-driven; 8/8 implementation/readiness tasks checked. Actual POST, machine POST and archive remain mandatory lifecycle guards after this report. Their tracking clarification needs independent acknowledgement; no gate is waived.

| Dimension | Evidence |
|---|---|
| Completeness | 8/8 implementation tasks, four requirements, CO01–CO10 all bound and executed; no missing implementation task |
| Correctness | Actual facts/report assertions, failed inverse retry/conflict regression, random sequence invariants, executable pinned structural projection comparison; all ten scenarios pass |
| Coherence | Public trusted boundary, isolated candidate, semantic structural reuse, single commit/operationId, exact owned history, retained system cells, no extra authority/RPC/renderer dependency |

Implementation mapping in `packages/outliner/src/index.ts`:

- Preparation/isolation: `prepareComposition`, validated cloned semantic input, staged mutation state, immutable Snapshot, no transact during preparation. CO01/CO02 cover caller mutation, cycle/UUID/bypass/retention rejection.
- Atomic commit: candidate single-use/pending guard, authoritative fact/history-generation stale check and `commitAssertions` combining exact datom changes. CO03–CO05 cover one report/revision, no-op, retry, actual DB reference validation rejection and stale candidates.
- Owned semantic history: `FactPatch`, `applyHistory`, before/after value-set validation, foreign orphan guard and stack moves after persistence. CO06–CO09 cover mixed ordering, exact removal, retained facts, UUID-preserving redo, failure and foreign conflict preservation.
- Structural compatibility: existing semantic methods and subtree/order algorithms reused, independently compared native user UUID/title/parent/page/children after move and multi-entity edit. CO10 real oracle qualifies operationId/metadata/history policy extensions; old fixture comparisons unchanged.

Executed evidence: focused37 tests; properties4 with unchanged seed20261014 and 50 new random runs; structuralBDD20 scenarios/88 steps; fullparity38; repaired-environment fullverify517 tests/121 files and all prerequisite checks; strict validation30 items; machine safe audit PASS. The first fullverify remains FAIL (property resource contention and missing POSIX shell resolution), not relabelled. The successful repeat prepends installed Git usr/bin and uses VITEST_MAX_WORKERS4; no tests/timeouts/seed/runs were changed for that repair.

No skipped applicable coverage, unresolved production requirement or intended behavior divergence identified in this implementation verification. Fresh independent POST must separately inspect correctness and the lifecycle accounting clarification before machine POST/archive. Existing baseline/predecessor/runtime-source preservation is rechecked before closure. No UI or crash-durability certification is claimed by these structural results.

## POST concurrency repair re-verification

Initial POST correctly rejected concurrent candidates despite earlier sequential suites passing. Original POST FAIL and original verification report are preserved. Fresh repair PRE and actual machinePRE passed; a service scheduling lane now encloses coherent preparation reads, authoritative stale checks, transaction and history movement across all mutation paths. Permanent regression adds concurrent candidates, candidate+ordinary edit, overlapping inverse calls, held-commit preparation and stale migration refusal. All16 composition contracts pass; actual repaired fullverify517/121 and structuralBDD20/88 pass under the documented environment. These replace earlier source-state acceptance for final repair; no earlier FAIL is relabelled. Full parity is rerun on this source before fresh final POST.
