# Review of identical recreation after undo

The R3 reviewer found a stale coalescing input. The normal Electron entry point reproduced the defect in an isolated profile. An ordinary text range was wrapped, saved, restored by block-menu Undo, wrapped in the same way again and confirmed with Ctrl+Enter before autosave. The live editor rendered the correct second section, but the graph still contained the restored pre-creation document after confirmation.

The renderer retains a last-commit cache, which may name a document superseded by worker history. A commit identical to the cached document is not necessarily already committed. Use the current authoritative document for no-op decisions in explicit confirmation and pass settlement, with no change to graph commands or history policy.
