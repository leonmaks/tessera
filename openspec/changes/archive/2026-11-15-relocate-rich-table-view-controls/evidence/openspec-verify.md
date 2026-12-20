# OpenSpec Verify — relocate-rich-table-view-controls

Implementation verification: **PASS**. This verifies the application change and its evidence, not permission to bypass independent POST or archive. After recording this assessment, tasks1.1–6.3 are complete (16/18). The two remaining tasks are ordered lifecycle prerequisites6.4 (independent and actual machine POST) and6.5 (sync/archive/fresh closure review); they remain unchecked until their actions actually pass. Archive is currently blocked by these two process prerequisites, not by a missing implementation behavior. This distinction follows the mandatory order OpenSpec Verify → independent POST → actual POST → archive.

| Dimension | Result |
| --- | --- |
| Completeness | All5 added requirements and15 scenarios have implementation and executed coverage.16/18 tasks complete; both remaining administrative exits explicitly pending. No applicable implementation check skipped. |
| Correctness | All15 TVP IDs map to actual passing native-browser identities and passing BDD scenarios in final-acceptance.json. Graph/history/DOM identity, stale-action guards, geometry and lifecycle are independently asserted. |
| Coherence | Pane-scoped portal and pure placement match the design; no spacer/reflow, graph authority, RPC/schema or preference-format change. The two exact desktop test adaptations and bounded execution qualification retain their independent PRE provenance. |

## Requirement and scenario mapping

| Added requirement | Implementation | Executed evidence |
| --- | --- | --- |
| Contextual table trigger | rich-table-view-overlay.tsx trigger ownership/hover/selection/focus/touch; main.tsx named current-table action | TVP01–02, keyboard-grace regression, real touch44CSS target; focused authority/cleanup contracts |
| Attached overlays without layout change | rich-table-view-placement.ts formula/intersections; overlay pane portal and scroll/resize/VisualViewport/clipping observers | TVP03–05, complete block/neighbor rectangles and offsets, exact scrolling formula, nested/horizontal scrolling,36 real surface/reader/editor/width/zoom combinations and journal height modes |
| Accessible short-table placement | above/right/left/free-area/separate placement; body scrolling, pane-local inert background and return action | TVP06–08,1000 generated cases at seed20261115, short-table non-overlap, ten conditions,190px pane and simulated keyboard-area reduction |
| Ownership, focus and drafts | explicit pane opening target, captured bookmark/native mapped selection, post-commit focus restoration, composition deferral/cancellation and current-session checks before/after awaited preparation | TVP09–12; two controller panes; stale still-mounted action spy0; pending sort/replacement; explicit cancellation vs Escape; real native select-popup Escape; gap/hover and return/clicked-caret regressions |
| Recovery and existing semantics | external empty-result recovery, live counts, labelled sections, independent pin viewport, existing sort/save/Undo path | TVP13–15; headerless/all-hidden recovery; retained RTS/RBT scenarios; unsupported content;9 isolated desktop cases across all three surfaces including empty1x1 and restart |

Concrete identity lists and each TVP's selected tests are in final-acceptance.json. Pure placement has10 unit cases plus the1000-case property test. Focused acceptance has20 tests including4 new contracts and5 retained browser-backed regressions. Native browser acceptance has80 new UI identities and the complete254 retained identities (55 views,88 table editing,108 editor regressions,3 performance cases); retained desktop6 identities are preserved within9 total. No selected UI/desktop identity is skipped, flaky or retried. BDD passed15+43+33=91 scenarios.

## Required command results

- acceptance-r8/ledger.json: desktop build,9 Electron, all3 original unpartitioned performance invocations, all3 BDD groups, unfiltered verify entrypoint and explicit parity all exit0.
- The exact package entrypoint of pnpm verify (`node scripts/verify.mjs`) passed boundaries,26 capability specs, phase audit, strict TypeScript and226 files/1037 tests. See acceptance-r8/verify.txt. Normal Windows shell preparation and one-worker configuration are recorded, not presented as a new bootstrap guarantee.
- Explicit tests/parity:49 passed,0 failed/pending. Rich-table graph/identity/atomicity/Undo tests execute the pinned native worker and verify provenance hashes. The suite also retains honest provenance/unavailable-oracle contracts;49 is not a claim of49 upstream UI scenarios. New overlay behavior is candidate-only.
- Strict all-OpenSpec validation:30 items passed,0 failed, including a fresh run after acceptance-status documentation changed. See final-openspec-validation.txt and final-openspec-validation-after-status.txt.
- Current fail-closed r2 audit:70225 unowned initial entries unchanged,25 exact implementation paths, frozen HEAD and four Git layers with64MiB buffer; five promoted originals verified. See final-scope-audit.json. The unchanged inherited gate's buffer fallback is not relied on for this proof.
- Safe actual phase audit: final-phase-audit.txt contains GATE_STATUS: PASS. Actual machine POST is still a separate pending transition.

## Evidence repairs and limitations

The production implementation is identical to acceptance-r5. Two desktop test files changed only through exact independently reviewed adapters; the other23 scoped sources remain identical. Historical receipt qualification checks every current source hash, original native report/log hash and the exact108-case editor union. The incomplete editor71 and incomplete desktop runs are preserved failures, never accepted subsets.108 editor cases passed once in six sequential fresh-process batches. This proves the exact functional corpus in that execution mode; it does not establish uninterrupted long-running browser stability or the precise exhausted Windows resource behind the preserved ERR_NO_BUFFER_SPACE failure.

The final index assembler initially misread the stage1 persisted raw-sample schema. final-assembly-r1.txt and final-assembly-rca.md retain that failure: the original test writes100 measured key samples after20 warmups, whereas sort/view retain120-value arrays. The corrected audit passed in final-assembly-r2.txt without changing tests, measurements or budgets.

Performance passes with a material warning: maximum sort local paint is299.6ms against300ms, only0.4ms headroom on this host. Other observed metrics and complete raw provenance are in performance-acceptance.md. No threshold or tolerance changed, and no failing performance run was replaced by a selected repeat.

The application currently disables its second sidebar; two-pane independence uses actual controllers mounted into two isolated DOM main panes. VisualViewport keyboard-area reduction is simulated; no real OS software-keyboard or human CX study is claimed. Manual screenshots of actual wide/narrow matrix output were reviewed in visual-qa-r5.md. Native graph parity does not claim upstream overlay geometry or native UI-key equivalence.

No unresolved implementation CRITICAL or coverage WARNING remains. The tight sort budget is a recorded performance warning. **Process blockers remain:** complete6.4 and6.5 in order, without code changes, before claiming the change closed. Fresh independent POST must assess these facts and the exact freeze; the implementer does not approve its own POST.
