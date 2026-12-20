SOURCE REVIEW: FAIL — POST approval withheld.

Reviewer: GPT-6 Astra / `gpt-6-astra`, independent fresh read-only context `/root/stage2_post_review`. Hidden serving variant and numeric tier are not asserted. No files were edited; no tests, gates, browsers or applications were run; no work was delegated.

Reviewed freeze: `openspec/changes/add-rich-block-tables-stage-2/evidence/frozen-implementation.json`

SHA-256: `ef8ab05e479b2ce145abf56d8296141a65fe940f0842a1c6e7d7e2835ee75a6e`

All 28 listed implementation/test/fixture files were independently hashed and matched this freeze.

1. **[P2] Restored filters are absent from the filter form.**  
   [rich-table-view-controls.tsx:28](E:/dev/codex/tessera_2/apps/web/src/rich-table-view-controls.tsx:28) initializes `conditions` only at mount, before asynchronous preference restoration initiated at line 16 completes. Store notifications update the projection but never synchronize those fields. After restoring a numeric “column 2 > 1” filter, rows remain filtered while controls display the default empty text condition; pressing Apply replaces the restored predicate. This violates the requirement to expose active conditions. Synchronize pristine form state with restored/remapped applied predicates while preserving unfinished user edits. Add a reload regression that verifies the actual filter fields and unchanged behavior on Apply.

   File SHA-256: `b2bb10f30c7168aaa452766219c7e448d1984cc8d3d70768182cd198b88fcbaf`

2. **[P2] A stale acknowledgement can overwrite newer preference state after its second digest await.**  
   [rich-table-view-preferences.ts:93](E:/dev/codex/tessera_2/apps/web/src/rich-table-view-preferences.ts:93) awaits a digest after the entry/lineage check at line 84, then updates `accepted` or invokes `foreign(index, table)` without checking validity again. Hold the digest of an acknowledgement for mismatching table A; meanwhile accept foreign table B and change B’s personal view; releasing A’s digest resets the newer state to A’s baseline. Removal or readdressing during that await can likewise affect a reused address. Recheck entry identity, lineage and document generation after digest settlement, including rejection, before effects. Add deferred-digest regressions covering newer foreign state and address replacement. Existing race coverage suspends `local()`’s digest before the first guard and does not exercise this gap.

   File SHA-256: `ccc77de47b2c4c573cb17c763fd669c0b60aa1b5135277d557208163a9b2283f`

The inspected sorting/native canonical-cache paths retain whole-row transformations and the existing semantic graph-command boundary; no second graph authority was identified. That observation does not override these defects or establish runtime acceptance.

Final command evidence and an immutable POST manifest were not available. Full acceptance, inherited-file preservation and final evidence integrity remain unapproved. Preserve this report verbatim, repair through regression-first work, freeze again, rerun required verification, and obtain a genuinely fresh independent POST review before archive.
