## Why

The desktop graph preserves a restored block across process restart, but the worker's in-memory undo and redo stacks disappear. The user explicitly requests persistent history, including Ctrl+Z immediately after reopening the graph.

## What Changes

- Restore committed editor undo and redo history from the same local graph after reopen.
- Commit each history transition in the same SQLite transaction as its graph facts.
- Verify immediate Ctrl+Z after a full Electron restart on a restored empty headerless table.

## Capabilities

### Modified Capabilities

- `editor-ui`: saved graph changes can be undone after reopen.
- `outliner-composition`: existing history ownership and conflict rules continue across reopening.

## Impact

This approved Tessera extension over the pinned DB-Logseq worker's in-memory stack affects local worker and storage compatibility. It reuses existing transaction metadata, with no SQL schema migration or wire change. Older transactions carry no history events and require no rewrite. An older executable can still open the graph and will use its session history. Tests compare existing behavior with the pinned oracle and exercise restart persistence as an explicit Tessera extension.
