# Proposal

## Why

Creating an event page, owned content and typed metadata through independently committing calls exposes partial data and fragments undo. The operator approved splitting the shared-journal feature into independently closable prerequisites on 2026-10-14 after the umbrella PRE failed.

## What Changes

- Add a trusted in-process semantic outliner preparation/commit boundary, with validated UUID seeds and one operationId.
- Extend the existing history lane to exact owned structural and metadata patches; failed inverse preserves both stacks and refuses conflicting foreign facts.
- Keep retained system schema/receipt facts outside user undo; keep candidate state isolated until commit.
- Add executable pinned native structural evidence while preserving old explicitly qualified test-double comparisons.

## Capabilities

### New Capabilities

- `outliner-composition`: trusted prepare/commit and compound semantic history.

### Modified Capabilities

None. Existing outliner/transaction requirements are retained; this adds a worker-only composition capability, not raw UI/plugin writes.

## Impact

Production scope: `packages/outliner/src/index.ts` only. No dependency, SQLite schema, renderer, RPC or gate policy changes. UUID/content/subtree membership and relative ordering require actual pinned native DB/outliner parity. Product metadata/retention is an explicitly qualified extension, not Logseq project UX parity. No data migration; rollback keeps ordinary outliner facts. Exact tests and phase02 scope are frozen before PRE. Complete/archive only this prerequisite after all exits; the umbrella remains incomplete and later scopes require reviewed handoff.
