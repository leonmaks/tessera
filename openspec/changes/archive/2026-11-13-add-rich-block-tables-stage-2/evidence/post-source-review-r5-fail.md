SOURCE REVIEW R5: **FAIL — complete broad source review; POST withheld.**

Reviewer: GPT-6 Astra / `gpt-6-astra`, fresh independent read-only context `/root/stage2_post_review_r5`. No edits, tests, gates, browser operations or delegation. All 28 live sources and immutable copies matched their input hashes; the frozen map matched with zero discrepancies.

1. **[P2] Zero-visible-row navigation leaves selection inside hidden content.**
   rich-table-view-extension.ts:91 returns without correcting selection when visible.rows is empty. For a headerless root table followed by a paragraph, hide all rows, focus the following paragraph and press Ctrl+Home: TextSelection.atStart enters the first hidden cell and this guard leaves it there. The caret disappears and attempted typing is rejected by hidden-content protection. This violates the navigation/focus contract and design D4’s explicit external paragraph/control fallback. Move selection to reachable content or an accessible control without manufacturing a document edit. Add native and browser regressions for manually hidden and filtered-out headerless tables, including modifier navigation and unchanged graph/history.

2. **[P2] Preference lineage retains every complete historical table indefinitely.**
   rich-table-view-preferences.ts:92 appends an edge for every cell edit, including default-view typing. Edges are never pruned after acknowledgement; their table references also retain the full serialized strings cached by tableJson. Consequently, a long-lived block accumulates memory proportional to keystrokes × complete table size, despite immutable row sharing. Saved-history lookup additionally scans all edges for each visited state at line102. Bound or compact this derived lineage while retaining required pending acknowledgements and supported Undo mappings; expired ambiguity must reveal data safely. Add a long-edit-sequence regression establishing bounded retention and correct recent saved Undo.

R1–R4 fixes are present on source inspection, including saved reconciliation, default-view tracking and incremental canonical-row conversion. The row cache uses the existing row-local canonical adapter consistently; no additional cache-equivalence defect was identified. Semantic graph authority remains with the existing command path.

ResizeObserver warnings alone do not establish a geometry failure. Status-height measurement creates feedback, but the supplied passing functional result does not prove persistent oscillation; no additional blocker is asserted for that warning.

Preserve prior failures and this report unchanged. Final acceptance, inherited-inventory verification and immutable POST command evidence remain unapproved.
