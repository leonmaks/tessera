# Structural TDD mapping

Production is untouched. Existing-method CO08/CO09 admission yields 3 genuine failures: undo retry removes the wrong block after the entry was lost, failed redo consumes redo, and foreign content is overwritten instead of rejected. Neither missing helper nor native fixture syntax failure is behavioral RED.

| Scenario | Smallest contract before related production | Additional acceptance |
|---|---|---|
| CO01 | Prepare page + child + typed field; candidate contains them but facts/revision/history unchanged | Caller mutates original input after prepare; commit uses frozen intent |
| CO02 | Cycle, duplicate seed, retained/reversible cell overlap, metadata structural bypass reject with exact unchanged facts/stacks | Invalid runtime UUID/GraphValue and retained user membership rejected |
| CO03 | Subscribe to actual DB reports, commit complete page/blocks + metadata once with supplied ID | Same candidate second commit creates no extra transaction/history; empty plan no-op |
| CO04 | Inject transact rejection, compare all facts/revision/history; retry unchanged candidate succeeds once | Invalid reference assertion causes real SQLite validation rollback |
| CO05 | Prepare, mutate authority or same-state history, commit rejects with no overwrite | Prepared candidate never speculatively rebased |
| CO06 | Existing content, compound link, later content update; undo content then link | Foreign unrelated metadata survives; no-op leaves redo available |
| CO07 | Create page/body and retained schema/receipt; undo user facts then redo | UUIDs unchanged; retained cells initialized; no duplicate entities |
| CO08 | Existing public undo/redo with injected persistence failure retains stacks/retry | Permanently retain current regression tests, do not rewrite them to expect rejection as success |
| CO09 | Foreign owned-cell conflict/incoming ref/new-entity unowned cell rejects inverse | Both stacks and foreign facts equal before; unowned existing-node cells survive |
| CO10 | Native fixture and candidate composed subtree move/compound edit canonical projections | Actual pinned process, native report counts; retained old fixture tests remain test-double |

New API tests are written and run before prepare implementation; absent API by itself is not admitted behavioral evidence. The genuine existing public-method RED above admits bounded history repair. Property sequences add failure/redo/metadata interleavings, structural UUID/parent/page/order consistency and exact inverse ownership. No seed/tolerance/assertion weakening is permitted.

BDD CO01–CO10 binds exact selected real contract test names and nonzero execution; CO10 binds the independent native parity test. Whole structural acceptance requires every contract plus retained phase02 feature, properties, `pnpm test:parity`, `pnpm verify` and fresh POST. Runtime admission is byte-preserved at its owning carrier and remains required, not GREEN or excluded completed behavior.
