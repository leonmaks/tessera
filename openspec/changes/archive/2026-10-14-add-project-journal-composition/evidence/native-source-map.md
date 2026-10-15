# Native evidence mapping

Pinned commit: be800f171172c259d4dd942346e4d247a0783738. Independent fixture adapter: tests/fixtures/parity/project-journal-composition/native_oracle.cljs.

- `logseq.db.sqlite.build/create-blocks` constructs independently specified UUID/title/children fixture entities.
- `logseq.outliner.core/move-blocks!` performs native subtree movement, through its public API (deps/outliner/src/logseq/outliner/core.cljs:1324); sibling:false selects a child placement. Existing native core tests illustrate target/option protocol, not implementation for reuse.
- `datascript.core/entity`, reverse parent relation and order produce user UUID/title/parent/page/children projections. Tokens are normalized to ordered children UUID arrays; all five fixture user nodes and their content/relationships remain compared.
- `datascript.core/transact!` independently applies one native multi-entity title transaction; listener counts report one move and one multi-entity edit.

The successful probe is `native-baseline-fixed.log`, exit0, moveCommits1/editCommits1. Prior fixture-only failures remain failures: first namespace filename used a hyphen where namespace resolution expects underscore; retry then exposed one missing parenthesis (`native-baseline-retry.log`, exit7). These are adapter environment/syntax repair, not behavioral RED or parity passes. No production/assertion/baseline changed to repair them.

Native fixtures do not certify Tessera metadata classes, operation IDs, retained schema or conflict policy; those are explicitly tested product extensions. Existing outliner/transaction parity suites are fixture test-double, compatible:false, and remain unchanged and correctly labelled.
