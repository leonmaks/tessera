## Why
The operator requests a20px panel below each basic journal block, with the descendant triangle on the left and real creation/modification timestamps on the right. Current timestamps exist in SQLite history but are absent from editor snapshots.

## What Changes
- Always show a20px footer in journal basic blocks in reading and editing, font10px, breadcrumb-label gray; format Создан: YY.MM.DD HH:mm and Изменен: YY.MM.DD HH:mm in local time.
- Move the same descendant control into its left side; keep down-hidden/up-revealed behavior and no marker on leaves.
- Read authoritative entity creation/latest committed change times and include additive optional timestamp metadata in validated editor block snapshots. No renderer-generated dates or writes.
- Preserve text-only auto/fixed sizing, inline overflow controls, menu, caret and saving.

## Capabilities
### New Capabilities
### Modified Capabilities
- `editor-ui`: basic block footer geometry, timestamps and descendant placement.
- `transaction-engine`: read-only entity timestamp projection from persisted history.
- `render-subscriptions`: additive block timestamp snapshot metadata.

## Impact
Phase07 UI continuation with explicit bounded repairs across phases01/06: read-only GraphDatabase metadata API, worker snapshot assembly and optional validated fields, then journal view/CSS. User's display request is the product decision authorizing this additive metadata extension; existing commands, datoms, Datalog semantics and entity identity are unchanged. No storage migration: existing created_at/committed_at/history suffice; rollback removes the additive read/UI code. No invented dates for legacy snapshots (show — if absent). Frozen baseline03dc413; prior uncommitted refine-editor-menu-surface is a read-only reviewed dependency. No commit/archive/sync/next phase requested. Operator styling has no upstream visual equivalent; retain honest pinned parity/test-double provenance and add independent timestamp invariants.
