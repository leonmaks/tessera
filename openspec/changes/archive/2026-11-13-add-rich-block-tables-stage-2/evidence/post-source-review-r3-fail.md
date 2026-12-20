SOURCE REVIEW R3: FAIL — source clearance and POST approval withheld.

Reviewer: GPT-6 Astra / `gpt-6-astra`, independent fresh read-only context `/root/stage2_post_review_r3`. No hidden variant or numeric tier asserted. No files edited; no tests, gates, applications or browsers run; no delegation.

Reviewed freeze SHA-256: `e00e768b82d4480115be12bdf29e4d1d43fb6d2d59946389ec73f43d011d2b4c`. All 28 current files and their immutable R3 copies independently match recorded hashes. `source-review-r3-frozen.json` matches the freeze byte-for-byte.

1. **[P2] Reconcile restored visibility invariants before validating a history remap.**  
   [rich-table-view-preferences.ts:74](E:/dev/codex/tessera_2/apps/web/src/rich-table-view-preferences.ts:74) sanitizes pin flags but directly validates remapped hiding. Two valid user sequences produce invalid remapped views:

   - Disable top or left headers, hide former row/column 0, then Undo the header change. The restored protected band remains hidden.
   - Without left headers, insert a column, hide every older column while leaving the inserted column visible, then Undo insertion. Every remaining column becomes hidden.

   `validateRichTableView` rejects these states before updating the entry. The adapter discards the rejected `local()` promise, leaving stale preferences; subsequent visibility calculation can also throw during native transaction processing. Reconcile protected bands and the last-visible-column invariant before publication, preserving other valid settings and announcing any necessary reveal. Cover both header axes and insertion Undo/Redo with actual preferences/native integration, including absence of rejected promises.

   File SHA-256: `572f656d85909ac04e676dba764f8b17fa2680a6a37bd8d2d299368e0e473e64`.

2. **[P2] RTS210 does not execute its specified multi-condition behavior.**  
   [rich-block-table-views.spec.ts:33](E:/dev/codex/tessera_2/tests/e2e/rich-block-table-views.spec.ts:33), selected by the RTS210 BDD binding, applies one numeric predicate to ordinary numeric values. It never combines conditions or exercises date filtering, invalid typed dates or empty typed cells. The inspected unit/property/contract tests do not supply that missing conjunction coverage either. Consequently, BDD can report RTS210 PASS without asserting its explicit “Combine text numeric and date predicates” scenario. Add independently expected matching/nonmatching rows for simultaneous text, numeric and date conditions, invalid/empty values, header/count behavior and unchanged graph state.

   File SHA-256: `0d048a3f8d4ceb840b3d3ef4c4c91f42ecbe121af83daabb8456933473d5eeec`.

The broader source/test/design review is complete for this checkpoint. R1 repairs and the R2 history-map/effective-filter measurement repairs are present. No additional blocking finding was identified in the inspected semantic-command, canonical projection, clipboard, reader or persistence integration.

Final acceptance and immutable POST evidence remain unavailable and unapproved. Preserve this report, repair regression-first, refreeze, and obtain a fresh independent review before final acceptance or archive.
