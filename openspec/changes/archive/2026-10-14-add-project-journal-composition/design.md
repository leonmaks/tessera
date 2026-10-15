# Design

## Context

See proposal.md. Existing outliner semantic methods commit individually and retain whole structural before/after snapshots. Undo/redo currently pop an entry before awaiting persistence. The approved umbrella split allows repairing only the named structural boundary, with no runtime command implementation in this phase.

## Goals / Non-Goals

**Goals:** isolated semantic preparation, one commit/operationId, exact owned history, persistence-failure/conflict safety, native structural evidence.

**Non-Goals:** project schema, graph identity initialization, RPC, renderer, receipts implementation, a second database, durable history across restart, general plugin transaction API.

## Decisions

### Trusted public interface

`OutlinerService.prepareComposition(input)` returns an immutable prepared candidate with `snapshot` and `commit(): Promise<void>`. Input is copied and validated before preparation:

```ts
type CompositionStep =
  | { kind: 'page.create'; uuid: UUID; content: string }
  | { kind: 'page.rename'; uuid: UUID; content: string }
  | { kind: 'block.insert'; uuid: UUID; input: InsertBlockInput }
  | { kind: 'block.move'; uuid: UUID; position: InsertPosition }
  | { kind: 'block.update'; uuid: UUID; content: string }
  | { kind: 'block.document.set'; uuid: UUID; document: RichDocument }
  | { kind: 'block.delete'; uuid: UUID };
interface OutlinerCompositionInput {
  operationId: UUID;
  steps: readonly CompositionStep[];
  effects: readonly TransactionAssertion[];
  retainedEffects?: readonly TransactionAssertion[];
}
```

Only worker/domain code calls this in-process capability. Clients never submit assertion arrays, functions, order tokens or prepared candidates through RPC. Effects require runtime graph-value/UUID validation; entity creation requires explicit collision-free IDs. Effects cannot write outliner structure, document or reference-derivation attributes. Retained effects are restricted to system schema/identity/receipt namespaces, cannot retain user content or membership, and cannot share a cell with reversible effects. System receipt cells may live on a user entity; other retained system definitions remain non-outliner entities. Later domain commands enforce schema semantics before this low-level trusted composition boundary.

Preparation reuses existing semantic methods against an isolated candidate state, including subtree page membership, opaque order and semantic reference derivation. It does not call the authoritative transact port, publish or register history. Multiple preparations can coexist; the original service remains the single authoritative commit/history facade. Preparation failure discards the candidate. One snapshot records all facts used for preparation; commit rejects stale authoritative facts rather than rebasing a candidate speculatively. Caller mutation after prepare cannot change the committed intent.

Commit rechecks the authoritative fact snapshot, combines generated structural assertions and validated effects, and calls the same graph transaction port once using the supplied operationId. Candidate.commit is single-use after success; a failed transaction remains retryable against unchanged authority. An empty composition is a no-op and adds no history/revision. Post-commit listeners are isolated by the existing DB port; their reported failure cannot undo a committed operation. Ordinary service methods continue using generated IDs and the same history lane.

### Exact owned history

History entries store affected `(entity, attribute)` before/after value sets rather than a whole graph restore. Undo/redo read current facts and compare every affected cell to the expected side. A mismatch rejects before transact and leaves both stacks unchanged. Unrelated cells survive, including foreign metadata on an existing entity. For new outliner entities, undo also refuses unowned foreign cells/references that would leave live data dangling; explicitly retained system cells/references are allowed. Retained effects never become inverse patches. Newly allocated entity UUIDs remain durable but invisible after user facts are retracted; redo sets facts on the same UUID, never recreates the durable entity.

History is moved between stacks only after successful persistence. No-op operations do not clear redo. Prepared commits refuse a changed history generation as well as stale facts, preventing a state-equivalent intervening operation from corrupting ordering. No failed preparation/commit registers an entry. Every history mutation uses one new operationId and one transaction. `OutlinerGraph.scan/transact` remain the only ports; no SQLite/domain→platform dependency is introduced.

### Acceptance evidence

Dedicated CO01–CO10 BDD maps to real unit contracts; smallest admission RED is current failed-undo stack loss through existing public methods, not a missing helper. New prepare contracts verify actual report/facts. Random mixed operation/undo/redo invariants check canonical UUID/content/metadata and structural consistency. Existing phase02 BDD and fixtures remain unchanged.

Native oracle runs pinned `logseq.outliner.core`/DB helpers in `.reference/logseq` through `run-pinned-upstream.mjs`; source mapping records API symbols and pin. Independent same fixture creation and native subtree movement compare user UUID/content, parent/page membership and relative sibling order. Candidate order tokens and upstream tokens are normalized to ranks, not equated as implementation bytes. One native atomic multi-entity creation/report is checked separately; candidate operationId/retained metadata/history conflict policy are qualified extensions with contract evidence, not false raw-fact parity. Old `test-double` results stay qualified.

## Risks / Trade-offs

- [Whole-fact stale check is conservative] → worker queue serializes production; unrelated intervening mutations require a fresh plan, not unsafe merge.
- [History conflict] → reject visibly, retain entry, preserve foreign facts; no automatic discard.
- [Replay after restart] → durable receipt belongs to runtime prerequisite, not structural history.
- [Pending runtime RED] → preserve original source/log under runtime planning and activate it at runtime handoff; no weakening, deletion or false GREEN. Structural verify tests only this admitted implementation and retained completed behavior.

## Migration Plan

No physical schema or existing graph migration. Keep predecessor hashes and original FAIL/RED immutable. Additive public service boundary only. On completion run native parity and full verify, fresh POST, sync/archive only this complete prerequisite. Next domain scope stays locked until separately reviewed handoff.

### POST repair: atomic stale check and history ordering

Initial POST found concurrent prepared commits both read the same facts before either submitted its transaction. Native candidate DB then held two content/document values and inverse history conflicted. The unchanged CO05/shared-history requirements prohibit this race. Add one per-service mutation lane covering authoritative read/validation, transaction and history registration/movement for prepared commit, ordinary mutation and undo/redo. Preparation captures coherent facts/history through the same lane; its staged semantic work still commits nothing. Migration writes must reject stale prepared structural inputs rather than overwrite intervening content. Same-candidate concurrent commit callers share one pending result. This is scheduling of the existing authority, not a second graph store; no protocol/UI/runtime changes or test weakening. Permanent concurrent-candidate and candidate+ordinary operation tests precede production repair. Fresh repair PRE, focused/property/native/BDD/full verification and new independent POST are required; initial POST FAIL remains immutable.
