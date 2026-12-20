SOURCE REVIEW R2: FAIL — POST approval withheld.

Reviewer: GPT-6 Astra / `gpt-6-astra`, independent fresh read-only context `/root/stage2_post_review_r2`. No hidden variant or numeric tier asserted. No files edited; no tests, gates, browsers or applications run; no delegation.

Reviewed freeze: `openspec/changes/add-rich-block-tables-stage-2/evidence/frozen-implementation.json`  
SHA-256: `438d686e96c43ed60215ef70c6e2455f9d62b99049212ea573f743c46427e2f9`

Two blocking findings:

1. **[P2] Native column-move Undo attaches personal settings to the wrong column.**  
   [rich-table-view-extension.ts:48](E:/dev/codex/tessera_2/packages/editor-ui/src/rich-table-view-extension.ts:48) substitutes identity maps whenever row-permutation inference fails on a same-sized table. Column moves rebuild rows, and native history transactions do not retain the explicit forward map. Starting with `[header, A, B]`, move A right, hide A at column 2, then undo the move: the document returns to `[header, A, B]`, but `hiddenColumns:[2]` now hides B. Filter column coordinates likewise remain wrong. The false identity map reaches `preferences.local()` before acknowledgement and can be persisted. Preserve exact inverse/forward history maps and add native Undo/Redo regressions with hiding and filters applied after the move. This violates RTS217.

   File SHA-256: `f3d8cc228b2ec72fa38452e8eb503fea4b19c3a3d174b48ce72a9bee99a25b71`

2. **[P2] The measured performance loop does not exercise effective filtering.**  
   [rich-block-table-views.spec.ts:83](E:/dev/codex/tessera_2/tests/e2e/rich-block-table-views.spec.ts:83) fills the nonmatching operand `zz` once. Its first Clear action resets the form to the empty default; Show all also resets it. Every later Apply therefore uses `contains ''`, leaving all rows visible, and Clear causes no visibility change. The first effective apply/clear pair occurs during warmup, so none of the 100 retained samples measures effective filtering. Restore the intended operand before each timed Apply and assert the actual before/after projection outside the timed interval. Retain fixture dimensions, sample counts and budgets; preserve superseded outputs.

   File SHA-256: `f47a5f94f8d6e0b73b6ac25c18581a16db908ced64c8ff62d2779e380a8261c8`

The R1 pristine-filter synchronization and second-digest guards address the previously reported races on source inspection. This does not override the new findings.

Final acceptance and an immutable POST manifest were unavailable. I did not independently audit the complete inherited inventory or all freeze fingerprints; the two finding-bearing files above match their recorded freeze hashes. Preserve this report verbatim, repair regression-first, refreeze, rerun required acceptance, and obtain a genuinely fresh independent POST review. Archive remains unapproved.
