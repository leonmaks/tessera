## Why

After Ctrl+Shift+Z repeats the saved removal of an empty table block, focus can stay on the document body. The React root does not receive the next Ctrl+Z, so a user must focus a page control to undo the removal again.

## What Changes

- Accept Ctrl+Z from document-body focus on a page when undo is available.
- Verify that the exact block and its empty table survive a full desktop restart after the second undo.

## Capabilities

### Modified Capabilities

- `editor-ui`: page-history keyboard routing.

## Impact

Phase 07 UI repair. Reuses the existing graph history command. The pinned Logseq shortcut configuration uses Mod+Z for undo. Existing pinned parity and the native Electron fixture cover history semantics. No schema migration or protocol change is required.
