## Why

The working journal block on 2026-10-14 resets a section to its saved value after the user toggles it in editing and presses Ctrl+Enter. Switching between the two surfaces should preserve the current presentation.

## What Changes

- Retain editor disclosure on returning to reading in the same block, including nested sections.
- Use the same direct-section paths in both directions and keep saved document attributes and graph history independent of local disclosure.

## Capabilities

- Modified `editor-ui`: both directions of section disclosure handoff in the same block.

## Impact

Phase 07 renderer, the read projection and the editor disclosure adapter. No persisted data, migration or graph authority changes. Use the pinned Logseq graph invariants and Tessera-specific browser regression evidence.
