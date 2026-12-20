SOURCE REVIEW R4: FAIL — source clearance and POST withheld.

Reviewer: GPT-6 Astra / `gpt-6-astra`, fresh read-only context. No edits, execution of tests/gates, browser use or delegation.

**[P2] Saved Undo bypasses repaired visibility reconciliation.** In `apps/web/src/rich-table-view-preferences.ts`, `acknowledge(..., false)` traverses historical coordinate maps, then validates the resulting view directly. Unlike `local()`, it does not reveal restored protected headers or handle removal of the only visible column.

Concrete sequence: disable the top header, save, hide row 0 while retaining valid left pinning or other hiding, then perform saved Undo. The inverse map retains hidden row 0 against the restored header; validation throws. The registered acknowledgement wrapper catches this and calls `foreign()`, losing all otherwise valid preferences. The destination branch also mutates `entry.table` and `accepted` before validation fails.

Reconcile the destination view before mutation, preserving valid settings and announcing necessary reveals. Add saved-Undo regressions for both header axes and removal of the only visible inserted column; current native-history regressions do not cover this path.

This checkpoint inspected the design, retained failure/repair reports and relevant preference/native/UI integration. The requested complete broad source review remains unfinished. Final command evidence and POST manifest remain unreviewed; no archive eligibility is granted.
