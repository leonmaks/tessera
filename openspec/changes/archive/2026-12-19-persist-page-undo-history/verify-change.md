# OpenSpec verification

| Requirement | Evidence |
| --- | --- |
| Undo and redo survive reopen in order | The SQLite contract restarts between undo, redo, and a fresh edit. It checks full snapshots, revisions, original table identity, branch order and redo invalidation. |
| Legacy transactions do not populate history | The contract opens an existing graph with unmarked transactions, starts history at the next reversible edit, and checks restart. |
| Rejection and repeat preserve graph and stacks | The contract attempts a conflicting inverse, rejects an inverse write, and repeats a recorded operation UUID after reopen. |
| A raw history write capability stays out of the renderer | SQLite stores the events in transaction metadata, and the worker only returns existing undo/redo availability flags in snapshots. The scoped port applies editor source and marker filters and validates payload and stack structure before use. |
| Ctrl+Z works immediately after full restart in a compact window | The Electron regression restores a headerless empty one-cell table, closes the process, opens the same graph with a different process, presses Ctrl+Z from document-body focus, and asserts removal in one revision. A second full restart preserves the removal. |
| Existing editor and browser ownership remains valid | Desktop table overlay, prior Ctrl+Z/Ctrl+Shift+Z regressions, Node worker restart, and browser OPFS verify same-graph persistence and current client interactions. |

The original desktop build failed on unavailable undo after the first restart. In the new build the screenshot run creates its history from committed edits and opens the same graph in each process.
