# Explicit presentation adapter decisions

User decision:2026-11-15, new implementation handoff2026-12-18. Preserve old sources in handoff snapshots before any test edits. No semantic graph/history/selection/IME/copy/typing/stale expectation may be dropped. No fixtures, budgets, seeds or timeout increases. Exact identities frozen by native collection before adapters.

- TVP03 standalone/complete-block and36 matrix geometry: add sufficient preceding space to explicitly test S0 no-reflow, or assert exact measured S in y/block-height and complete inverse on close for S>0. Width/height of table and unchanged graph assertions stay. No unqualified removal of geometry assertions.
- TVP04 formula: keep table disappearance/no automatic reopen. New window-top/whole-panel motion uses stable natural H; replace only obsolete pane-top/clamp expected coordinates with window/reserved-space formula.
- TVP05 pane/header bounds: retain horizontal, zoom, owner collapse and nested-scroll assertions; update vertical expectation to global VisualViewport, including permitted header overlap.
- TVP06 side/nonoverlap: above with exact reversible reserve replaces side choice. Keep nonoverlap of form and visible current table context and graph equality. Add exact close restoration.
- TVP07 long filters: retain all10 fields and Apply/close reachability. Meaningful body plus stable sampling is additive.
- TVP08 tiny separate modal: replace only obsolete modal name/focus trap with normal labelled view and sequential workspace accessibility, explicit close and graph equality. Synthetic keyboard viewport keeps native resize events and zoom bounds.
- TVP09 two-pane controller contract: portal may be in body; locate dialog through exact owner block/index instead of DOM descendant of main. Retain both forms' independent target, drafts and zero leaked listeners/observers.
- Old view-root helper: continue real pointer/keyboard activation of exact table owner. Opening may intentionally reserve space; capture scroll invariants after opening for sort rather than comparing to a pre-open offset. All save/Undo/copy/stale causal schedules and expected data stay intact.
- Desktop: same exact owner invocation/label adaptation only where required. Keep complete durable restart equality and same-runtime full history equality; no persistence expectation changes.

All other inherited editor, stage1, worker/parity, domain and serialization tests stay read-only. Any newly discovered conflicting test requires an explicit new bounded adaptation decision and fresh PRE before editing that source.
