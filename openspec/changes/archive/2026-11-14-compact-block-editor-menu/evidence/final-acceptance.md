# Phase07 compact editor menu — accepted and archived

**Accepted on2026-11-14. All16/16 tasks complete.** Actual independent PRE/POST, hard phase:pre/phase:post, exact specification synchronization, physical archive, post-archive machine audit and fresh independent read-only closure review passed. This report records the final state; earlier FAIL/BLOCKED and pre-POST reports retain their historical meaning and bytes.

The menu groups all existing commands into compact dropdowns with uniform16px SVG icons, explanations and viewport-aware placement. Narrow360/640/799px cases, nested dismissal, focus, selection, save/revision behavior and all32 main plus21 table labelled handlers are covered. Graph-worker authority and semantic mutation paths remain unchanged.

## Performance cause and repair

Profiles identified repeated whole-document canonicalization on text changes, unnecessary read-only table rendering, rebuilding dimension-only coordinate choices, and comparing thousands of separately allocated equal default cell attributes during native view reconciliation. The repair removes this redundant work through immutable canonical drafts, derived-render memoization, dimension-scoped choices and narrowly normalized default-only mount attributes. Full transaction validation, strict worker validation, nondefault/unknown attributes and save/recovery semantics remain enforced. Regression coverage includes native/canonical equivalence, frozen input, row sharing/invalidation, dimension changes, empty paragraphs and rejected queued saves.

Original benchmark callbacks, seeds, fixtures, warmups, sample counts, thresholds and tolerances were retained. No skips or retries were used in the accepted UI identity union.

| Original benchmark | Accepted result | Unchanged limit |
|---|---:|---:|
|100×50 sort,20warmups +100measured samples | maximum208.7ms |300ms |
|100×20 mount |967ms |1500ms |
|100×20 keyboard input | p9553.2ms |100ms |
|100×20 paste |280.9ms |1000ms |

## Acceptance evidence

| Check | Result |
|---|---|
|`pnpm verify` |216 files /1002 tests PASS; specs, boundaries, audit and strict typecheck PASS |
|`pnpm test:parity` |29 files /49 tests PASS, retained under identical production |
|Complete browser identity union |309/309 =306 functional +3 original isolated benchmarks; zero missing, duplicate, skipped, retried or flaky cases |
|Executable BDD |30 scenarios /130 steps PASS |
|Desktop |Fresh build and16 tests across seven suites PASS |
|Actual independent POST +`pnpm phase:post` |PASS before synchronization/archive |
|Specification sync |Exactly five ADDED requirements /nine scenarios; complete original main-spec prefix preserved |
|Archive integrity |32,777 pre-move files accounted for;32,776 immutable file hashes preserved; sole task update is checkbox3.2 |
|Source/inherited integrity |41 source/snapshot pairs,179 POST artifacts and14,217 inherited entries verified, including23 anchored long paths; no outside-scope drift |
|Post-archive checks |Machine audit PASS /IMPLEMENTATION_LOCKEDtrue; strict OpenSpec28 items PASS; specs26 capabilities PASS; owned change absent from active list |
|Fresh archive closure review |gpt-6-astra, session/root/archive_closeout_r12: PASS, no findings |

Current archive: `openspec/changes/archive/2026-11-14-compact-block-editor-menu`. Historical embedded paths resolve through `evidence/archive-relocation-r12.json`; historical reports are not rewritten. Both archive-verifier tooling failures and their bounded corrections are preserved. The distinct fresh closure reviewer inspected the corrected verifier, recomputed the full integrity checks and independently proved the one-checkbox task delta.

Actual review/gate receipts: `pre-implementation-gate.json`, `r12c-phase-pre.log`, `post-implementation-gate.json`, `r12-phase-post-receipt.json`, `archive-phase-audit-r12.log`, `archive-closeout-review-r12.json`. Detailed command/identity coverage: `accepted-command-index-r12.json`, `r12-ui-identity-union.json`, `r12-bdd-linked-evidence.json`, `archive-commands-r12.json`.

## Preserved limitation and handoff

The initial R12 CEM07 real-browser30000ms timeout remains **UNRESOLVED and is not claimed repaired**. The separately authorized full instrumented verification and later ordinary BDD passed on unchanged frozen source; independent recovery disposition and actual POST expressly accepted current evidence with that limitation. Instrumentation does not establish environmental causation or eliminate intermittent risk. Recurrence requires root-cause analysis and a fresh specific recovery decision. Original failure and diagnostic evidence remain intact.

`CURRENT_PHASE.md` is `HANDOFF_REQUIRED`, with `NEXT_PHASE_ALLOWED:false` and `ARCHIVE_ALLOWED:false`. No next phase started. Frozen HEAD14bb4077f89d4c43be28e6ad2ed57914a8799fed and pinned upstream be800f171172c259d4dd942346e4d247a0783738 remain unchanged. No Git commit was created; verified workspace evidence is not represented as committed evidence.
