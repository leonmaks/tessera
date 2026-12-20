# CEM07 repair — accepted and archived

**Acceptance completed on2026-11-14. All7/7 tasks complete.** A new fresh independent POST from/root/cem07_post_resumed passed; actual `pnpm phase:post` then returned `GATE_STATUS: PASS`. The owned change was physically archived, post-archive checks passed, and a distinct fresh read-only closure audit from/root/cem07_archive_closeout passed without a blocker. The earlier service-limit-interrupted POST session issued no review and was never counted.

## Repair and regression

The reproduced defect is a test-driver race: Alt+F10 defers Table opening through requestAnimationFrame, while groupedControl can independently read aria-expanded=false and issue a competing pointer toggle. The parent can close before the nested Columns click, leaving that click waiting until the original30000ms timeout.

The repair adds only two stronger readiness assertions after Alt+F10: Table aria-expanded=true and the actual Table dialog visible, before the existing real pointer helper. The original CEM07 title, coordinate fixture, assertions, semantic/navigation intentions and30000ms limit remain. CEM10 reuses the complete original scenario and adds a permanent bounded scheduler fixture with capture/execution/cancellation, release reason, trusted-click and exact-order assertions. Its expected RED reproduced the hidden-Columns timeout at revision-six sorted3×2; normal GREEN passed both cases. AST comparison confirms all four old matcher sites and16 navigation/semantic-intent sites remain. No application, general-helper, graph-authority, persistence or protocol change was made.

## Completed checks

| Check | Actual accepted result |
|---|---|
|Focused CEM07/CEM10 |Both exact named cases PASS normally;30000ms limits retained |
|BDD |2 scenarios,6 visible steps/8 records including Before; both linked raw named-test reports preserved |
|Browser |88/88 exact identities across all three full files; one passed result each, workers1/retries0; no skipped/flaky/global errors |
|Original browser performance cases |100×20 views/pinned-scroll and100×50 sort PASS with unchanged thresholds |
|Parity |29 files /49 tests PASS |
|Normal non-DEBUG `pnpm verify` |216 files /1003 tests PASS; boundaries, specs, phase audit and strict TypeScript PASS |
|Pre-archive strict OpenSpec/audit |29 items PASS; safe phase gate PASS |
|Independent POST /actual hard POST |PASS /PASS, completed before archive |
|Archive integrity |177 pre-move files /20,419,036 bytes accounted for;176 immutable; only existing-file change is task3.2 checkbox |
|Inherited/source preservation |47,014 immutable entries from47,018 baseline entries,38 prior frozen sources,5 repaired source/snapshot pairs and76 POST artifacts verified; no outside-scope drift |
|Post-archive checks |Safe gate PASS with IMPLEMENTATION_LOCKED:true; strict28 items PASS; specs26 capabilities PASS; change absent from active list |
|Independent archive closure |Fresh read-only gpt-6-astra audit PASS;7/7 tasks verified |

The original86-case planning estimate was corrected to the actual88 identities without changing file selection or excluding cases. The complete accepted browser result is not assembled from partial failed results. Unrelated earlier100×20 input/paste performance evidence is retained only under the PRE-approved unchanged production/performance-source hashes; it is not represented as a fresh execution in this repair.

`skip_specs:true` is intentional for this test-harness-only repair. No delta or main-spec synchronization was applicable; main specs remain byte-preserved. No Git commit was created. HEAD remains14bb4077f89d4c43be28e6ad2ed57914a8799fed and upstream remains pinned to be800f171172c259d4dd942346e4d247a0783738. Workspace hashes are not represented as Git commits.

## Preserved caveats

The reproduced CEM07 race is established and repaired, but exact original archived event ordering remains **UNPROVEN** because that execution lacks an action trace. Matching the persisted graph stage does not exclude every historical alternative. No original log or earlier FAIL/BLOCKED report was rewritten.

The separate first CEM01 initial page.goto30000ms failure remains **UNRESOLVED**, not repaired or environmentally explained. Its failed report with87 unrun cases is preserved. The zero-test diagnostic selector mistake, separately approved DEBUG diagnostic, ordinary cache/runtime effects, fresh bounded acceptance recovery and subsequent complete NORMAL88/verify results remain distinct evidence. Independent POST expressly accepted the current complete result with these limitations. Current acceptance does not turn the historical failure into PASS or establish absence of intermittent risk; recurrence requires preserving the trace and obtaining a fresh specific decision. Missing script bodies were normal Playwright omitScripts behavior, not proof of network/disk causation. Sandbox/storage failures and analyzer corrections also remain preserved.

## Evidence and handoff

Canonical review and gate records: `pre-implementation-gate.json`, `phase-pre-receipt.json`, `post-implementation-gate.json`, `phase-post-receipt.json`, `archive-closeout-review.json`. Current complete checks: `current-acceptance.json`, `acceptance-current-command-receipts.json`, `repair-verification.json`. Archive mapping/integrity: `archive-relocation.json`, `archive-action.json`, `archive-integrity.json`, `archive-closeout-inputs.json` and `archive-command-receipts.json`. All are in this evidence directory. Historical embedded paths remain verbatim and resolve through the relocation mapping.

Current control is `HANDOFF_REQUIRED` for `archive/2026-11-14-fix-cem07-coordinate-timeout`, with `NEXT_PHASE_ALLOWED:false` and `ARCHIVE_ALLOWED:false`. No next phase or inherited cleanup was started.
