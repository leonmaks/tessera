# Requirement implementation map

This map identifies implementation and independent assertions. Runtime verdicts come only from acceptance.json and the unchanged raw command reports. Retained stage1 files are dependencies, not newly implemented source.

| Delta requirement | Implementation | Observable coverage |
|---|---|---|
| Sorting changes complete saved rows | domain/rich-table-view; native sortRichTableCommand; existing main semantic save queue | RTS201–203; native runtime reference/topology contract |
| Comparison modes are explicit and bounded | domain rich-key, exact-decimal, Gregorian-date and filter validation helpers | RTS204–206; permanent rich/invalid-key fixtures; comparator properties |
| Semantic history and stale recovery | native history metadata/maps; existing main save/ACK/recovery integration | RTS207–209; actual native Undo; Electron restart/close; pinned graph differential |
| Local reversible filters | pure applyRichTableView; personal panel Apply/Cancel; reader/native projection | RTS210–212; real rich-text/number/date AND controls and independent negative records |
| Discoverable hiding/recovery | panel hide/restore/Show-all; native hidden decorations; reader physical indexes | RTS213–215; header/last-column guards; all-data-hidden recovery |
| Safely scoped personal preferences | versioned graph/block/table/SHA adapter; generation/lineage guards; bounded coordinate epochs and checkpoint hashes | RTS216–219; deferred resolution/rejection; native/saved remapping;1000 edits plus300 structural changes; absent/quota storage |
| Filtered editing protects content/focus | native transaction/range guards; IME keep-active; header/structure disabled reasons | RTS220–223; actual composition; range-gap rejection; retained full-column resize |
| Local accessible header pins | shared ephemeral viewport measurement; native decorations; reader cells; CSS stacking and focus reveal | RTS224–226; top/left/matrix; physical hidden/resized geometry;360/1280px × zoom0.5/1/2; independent height/width fallback and restoration |
| Safety and lifecycle limits | editable-subset guard; existing empty-table settlement; personal view lifecycle/keyboard help | RTS227–229; opaque legacy; zero graph changes; page/journal/event; isolated Electron |
| Explicit key ownership (MODIFIED) | native visible-cell Tab/selection guard plus unchanged stage1 table/list ownership | retained RBT09–12; RTS233; hidden/filtered headerless modifier navigation; existing external paragraph typing; native truly-table-only no-edit fallback |
| Complete versus visible interchange | canonical full-copy path; explicit compressed visible fragment; unchanged safe serializer/export profiles | RTS230–232; hidden data retained in full copy; visible rich rectangle; zero-result rejection; retained import/export parity |

All33 stage2 scenario IDs are mapped to actual current test locations in ../traceability.md. The delta also retains four stage1 scenarios, so scenario coverage comprises37 delta scenarios across11 added/modified requirements. Seeded properties include additive native-validation seed20261124 and unchanged20261120–20261123. Native differential evidence exercises pinned graph operations; the rich table UI/view behavior is explicitly a candidate deviation, never represented as native upstream UI execution. CX scores remain forecasts; no participant measurements are asserted.
