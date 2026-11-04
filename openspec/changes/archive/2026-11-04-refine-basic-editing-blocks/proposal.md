# Proposal

## Why

The operator approved the Unit Card interaction vocabulary for basic journal blocks. The current day editor still shows round bullets and offers only binary content folding; it cannot show a user-sized excerpt.

## What Changes

- Introduce the basic presentation for the ordinary block list of journal day pages, with acceptance beginning at `/journal/2026-10-14`. Use the same generic mechanism for every canonical journal date; never hardcode the date or replace existing content.
- Show the Unit Card native triangular disclosure only for actual graph children; remove visible round bullets while retaining accessible block selection and semantic drag/drop.
- Distinguish fitting short text, one overflowing logical line, and multiple logical/rich rows. Initially show one row; offer no content arrow for fitting short text, right for a long logical line, down for multiline/rich content. Cycle one row -> chosen excerpt height -> all content -> one row.
- Draw only a 1px gray underline and 1px ancestor guides. Use the same Unit Card hover on every depth. Drag the full bottom edge; hover/drag paints a 4px blue line and vertical-resize cursor, with no corner grip.
- Preserve full rich editing, semantic autosave, pending/error recovery, UUIDs, hierarchy, selection, shortcuts and existing fullscreen behavior. View changes produce no graph writes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `editor-ui`: add journal-day basic presentation and explicitly qualify older gutter, contour and full-height viewing requirements for this presentation.

## Impact

Renderer-only Phase07 UI deviation `TESSERA-BASIC-JOURNAL-BLOCKS`, explicitly selected by the user on 2026-10-17. It does not change DB/file-graph semantics, persistence schemas, RPC, domain commands, parser, editor core or graph authority. No migration; rollback removes the journal renderer opt-in. No Mantine dependency is installed: the latest request explicitly names Unit Card and its custom bottom-edge interaction.

Reference: supplied `unit-card.html` (native summary marker, hover `#eef3fa`, 1px tree lines, 14px margin + 14px branch padding), copied with a digest into evidence. Upstream remains pinned at `be800f171172c259d4dd942346e4d247a0783738`; existing outliner/rich-document/parity corpus must pass, while operator-selected visual differences are checked through browser BDD, not relabeled upstream parity.

The closed arrow change is a read-only dependency despite being uncommitted. Preserve its archive and unrelated source/tests byte-for-byte. The same-model fresh read-only PRE also reviews the separate handoff from the closed Phase07 change; only its PASS and the machine PRE unlock production.
