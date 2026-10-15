# Fresh independent POST review after concurrency repair — PASS

Reviewer: GPT-6 (Codex, fresh read-only frontier model family; precise serving identifier unavailable), session `/root/composition_repair_post`, 2026-10-14. Only this report, the new primary POST JSON and immutable reviewer snapshots were written. No source, tests, planning, control, baseline, gates or prior evidence was edited. The OpenSpec verify skill was applied to the named composition change.

The previously blocking concurrent-candidate defect is repaired inside the admitted production scope, `packages/outliner/src/index.ts`. One per-service promise lane encloses authoritative checks, persistence completion and history registration/movement. Preparation captures base facts, structural state and history generation while holding that lane; its staged semantic operations do not recursively acquire the authoritative lane. Separate candidates recheck after earlier work completes, while duplicate callers on one candidate share a pending promise. Rejection releases the lane and clears pending state without consuming the candidate or history. Ordinary edits, undo and redo use the same scheduling boundary. Migration writes reread authority in the lane and reject stale structural inputs.

Exact cell patches remain intact: there is no whole-graph restore, whole-cell overwrite to conceal stale facts, or inverse stack movement before persistence. Retained cells are excluded from inverses, restricted to system namespaces, disjoint from reversible cells, and protected from user-structure bypass. Creation redo reuses durable UUIDs. Unowned conflicting cells and references block inverses rather than being overwritten or orphaned. The graph port remains scan/transact; no new mutable authority, DB dependency, runtime/domain/UI production or public RPC contract was introduced.

## OpenSpec verification

| Dimension | Result |
|---|---|
| Completeness | PASS: CLI status/apply identify spec-driven artifacts and 8/8 implementation/readiness tasks; four added requirements and CO01–CO10 have executable coverage. No applicable check was skipped. |
| Correctness | PASS: isolation and runtime validation map to preparation; one-operation commit, no-op, retry and stale checks map to commitAssertions/candidate commit; ownership, retention, UUID replay and inverse failure map to applyHistory; native structural observables map to the independent oracle. Permanent overlap cases cover candidate/candidate, candidate/ordinary, inverse/inverse, held-commit preparation and stale migration. |
| Coherence | PASS: semantic structural methods, exact history patches and the repaired scheduling boundary follow the amended design and existing worker-owned architecture. |

The last two task checkboxes account for implementation/readiness. The independently accepted bookkeeping amendment retains OpenSpec Verify, fresh independent POST, actual machine POST, sync/archive, final validation/audit and a disabled next phase as mandatory lifecycle guards. This review accepts that accounting correction and waives none of those guards. The original umbrella feature remains incomplete; only this composition prerequisite is eligible for closure.

## Independently executed verification

- `pnpm verify`: exit0, 517 tests across121 files; boundaries, specs, safe phase audit and typecheck PASS. This includes real native composition parity and all property suites.
- `pnpm test:parity`: exit0, 38 tests across19 files, including the pinned native oracle.
- `pnpm exec openspec validate --all --strict`: exit0, 30/30 items.
- `pnpm check:phase-gate`: exit0, GATE_STATUS:PASS. This is a safe audit, not the machine POST transition.
- Read-only real SQLite probe: same-candidate callers share one pending promise; shared rejection leaves revision unchanged; retry succeeds; subsequent ordinary edit and ordered undo/redo succeed; thrown post-commit listener failures are recorded without undoing the commit or poisoning the lane.
- Hash/equality audit: predecessor190, current repair PRE66, original PRE51 and runtime admission source3 all match. Original11 and pre-repair13 unit contracts remain unchanged prefixes. All six other scoped test/fixture files equal their PRE snapshots. Initial POST FAIL JSON/Markdown still exactly matched their preserved copies before replacing only the primary JSON.

The native/full commands used installed Git `D:/Program Files/Git/usr/bin` prepended to PATH, `VITEST_MAX_WORKERS=4`, and approved read-only escalation for the existing pnpm store lock. No seed, assertion, timeout, fixture, tolerance or global repository environment was changed. The implementer's actual post-repair contracts16, focused39, structuralBDD20/88, fullverify517/121 and fullparity38 logs were inspected and match their claims. Older sequential passes are historical evidence; original failures and genuine concurrency RED remain preserved.

## Qualified limits

An additional direct-factory probe registered a DB post-commit callback which awaited a mutation on the same outliner. That callback creates a circular wait: the lane awaits transact, transact awaits the callback, and the callback awaits the lane. The outer facts had committed at revision3; after250ms neither mutation promise completed. This does not certify arbitrary reentrant callback use. The admitted boundary is a trusted worker/domain facade with one command owner; OutlinerGraph exposes no callback registration, and the existing editor runtime already serializes that owner. The specified effect listeners perform indexing/mirror/checksum/enqueue work and isolate thrown failures, which was verified. Awaiting a command behind the same held owner is outside this admitted caller/effect contract; supporting it requires a separate explicit design and scope decision. No queue bypass or graph-db/listener-timing change is approved here.

One initial direct probe invocation without the repository Windows shim failed during tsx initialization with uv_os_get_passwd ENOMEM; it executed no candidate behavior. The corrected invocation used the existing shim and produced the stated observation. This failed invocation is preserved accurately in the JSON, not counted as acceptance.

Native parity certifies user UUID/text/tree/page/relative-order projections and move/edit report counts. Product metadata, system retention, exact ownership and candidate operationId policies remain qualified product extensions. Historical test-double evidence remains compatible:false. UI, crash durability, domain schema, runtime receipts and whole shared-journal UX are not certified by this prerequisite.

HEAD remains `ff007f57ceb98d8781077014dafb220474541412`; upstream remains `be800f171172c259d4dd942346e4d247a0783738`. Current control is VERIFICATION, phase02, archive:false and next-phase:false. Review fingerprints live production/tests and immutable current planning/control snapshots whose equality was checked at issuance. Any later production change invalidates this POST and requires a fresh review.

OpenSpec Verify: PASS. Safe machine audit: PASS. Independent POST: PASS. Archive eligibility: true for this prerequisite only, conditional on actual machine POST and remaining mandatory lifecycle checks. Actual machine POST was not run by this reviewer. Next phase remains disabled. No archive or next-phase implementation was performed.
