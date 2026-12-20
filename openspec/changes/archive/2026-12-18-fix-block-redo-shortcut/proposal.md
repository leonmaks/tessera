## Why

After saving the removal of the final empty table in a childless block, Ctrl+Z restores the block. The page advertises Ctrl+Shift+Z for «Повторить», but only its button repeats the removal.

## What Changes

- Route Ctrl+Shift+Z to the existing page history action outside active editing and data-entry controls.
- Document both page and text-editor shortcut contexts in the shortcut reference.
- Verify repeated removal and persistence in a compact Electron window.

## Capabilities

### Modified Capabilities

- `editor-ui`: keyboard access to existing page redo.

## Impact

Phase 07 UI input routing and tests. The pinned Logseq shortcut configuration lists `mod+shift+z` for redo. The existing Tessera «Повторить» button defines the observable result for this rich-table case. The upstream baseline and parity fixtures stay frozen. No migration or protocol change is required. Reverting the frontend patch restores the preceding keyboard behavior without altering saved data.
