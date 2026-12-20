# POST R1 repair within approved scope

The fresh read-only POST R1 discovered one real implementation defect: unwrap retained all content but restored the caret to a populated title instead of the first retained body text. Review and79 frozen snapshots are preserved unchanged; no FAIL report is rewritten to PASS. Existing approved unwrap scope covers the repair, with no dependency/schema/worker/authority expansion or new product decision.

Before production repair, added an explicit caret outcome to RES01-07 in both planning/executable Gherkin, actual DOM-selection BDD assertion, parametrized real-PM tests for ordinary/H3 title and leading empty body rows, and a body-empty title-fallback check. `unwrap-caret-red.log`:2 semantic failures (received Title, expected Body). `unwrap-caret-bdd-red.log`: actual browser receives T instead of C. Existing successful content assertions are not weakened.

Production repair only changes the post-unwrap selection: locate the first actual text node in the retained body and translate its position into the replacement document. If body has no text, retain the existing title/empty-body fallback. Title/body JSON, marks, heading levels, operation history and graph commands remain unchanged. A permanent real-browser case immediately types X after unwrap and asserts XBody and unchanged H3 title. `unwrap-caret-green.log`:3 files19 tests PASS. Complete acceptance results follow in acceptance-post-repair.json; this note is not fresh POST approval.

Original POST snapshot/live equality was checked before repair. Subsequent differences are limited to the approved extension, its tests, BDD files and own evidence. No Git writes, frozen baseline change, inherited fixture edits or new phase.
