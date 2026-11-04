## Why
The operator requests two additional block commands: Alt+Down moves down and Alt+Up moves up. The existing menu has discoverable insertion/nesting/deletion commands but no adjacent sibling reorder actions.

## What Changes
- Add Переместить вниз (Alt+↓) and Переместить вверх (Alt+↑) to the same footer/context menu, after creation commands and before nesting commands.
- Move the entire existing subtree one sibling position without changing depth, page, UUIDs, text, metadata or collapsed state. At sibling boundaries the matching action is disabled and does nothing.
- Resolve exact Alt-only physical ArrowDown/ArrowUp, independent of produced characters. Keep all existing Alt+Shift commands, form isolation, pending guard, semantic undo, caret and failure/retry behavior.

## Capabilities
### Modified Capabilities
- `editor-ui`: two discoverable sibling reorder commands over existing semantic block.move.

## Impact
Phase07 renderer extension; no worker/domain/protocol/dependency changes. This checkpoint explicitly extends three files from the completed uncommitted add-block-actions-menu prerequisite. Its source overlay and evidence are frozen before PRE; all other inherited changes remain read-only. Git base7f9417d is not moved and no commit/archive/normal-app mutation is implied.
