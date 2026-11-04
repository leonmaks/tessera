## Why
Pasting the operator's article into a journal block flattens both tables and removes link targets. Rich content must remain editable and survive save/reopen in one graph block.

## What Changes
- Preserve HTML article paragraphs, bold/italic/strike, lists, headings, tables, links and inline code; use semantic GFM parsing for Markdown-only clipboard content and retain explicit plain-text paste.
- Bridge editor-native and canonical table/heading shapes in both directions; add backward-compatible canonical link/code marks and cell span/header/column-width metadata.
- Use the same article typography and table/link rendering in editing and reading, including bounded horizontal table overflow.
- Keep semantic save/retry/history, UUIDs, children, metadata and automatic/fixed heights. Never replace the user's existing pasted article or touch the normal profile during tests.

## Capabilities
### Modified Capabilities
- `editor-ui`: rich article clipboard fidelity and editable persistence.
- `parser-references`: rich code remains literal when authoritative semantic references are derived; rich link marks retain their URL target.

## Impact
Phase07 UI checkpoint with explicit narrow cross-phase14 canonical-codec extension authorized by this operator request and fresh PRE. No file-graph parser/importer, worker protocol, database schema or destructive migration. Existing documents remain readable; rollback requires retaining new rich data until a compatible reader is restored, not rewriting stored documents. No automatic downgrade of documents. Add only Tiptap table and semantic Markdown parser dependencies; no UI framework.
Pinned upstream unchanged; this is an explicit Tessera rich-block product extension, not a claim of upstream clipboard parity. Existing unchanged differential suite plus independent canonical/browser round-trip fixtures provide evidence. Previous dirty overlays and reports are frozen, with exact source exceptions and snapshots. No commit/archive/next phase or normal app restart.
