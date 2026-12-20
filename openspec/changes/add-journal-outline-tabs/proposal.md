## Why

The operator approved the interactive Logseq outline with a caret path, then explicitly retired the journal footer and radial brush. Journal editing needs separate day and single-block tabs without losing the underlying document.

## What Changes

- Replace the journal-day Unit Card hierarchy and footer with classic dots, parent triangles, guides and a cursor path. Keep independent text sizing, editing and all semantic actions.
- Open the single block on left click, show committed creation/update times there, and move kind and metadata controls into the bullet context menu. Keep days open by ISO date.
- Restore the ordered set of journal and single-block tabs and the selected tab after reopening the same graph.
- Match the installed Logseq's measured plain text in journal notes, meetings and tasks with Inter at 16 CSS px and 24 CSS px line height in reading and editing.
- Match the installed Logseq's 31 CSS px vertical step between automatic one-line blocks in the journal.
- Match the installed Logseq's 6 CSS px journal dot, 7.2 CSS px hovered dot and 14 CSS px halo while keeping the existing guides and caret path.
- This is a separate phase 07 renderer follow-up after the closed history change. It authorizes repairs to journal UI and its tests only. DB mode, no file-graph, worker, protocol, schema or persistence change. Rollback restores the prior renderer.

## Capabilities

### Modified Capabilities
- `editor-ui`: journal outlines, menus and local tabs.

## Impact

Shared Web/Electron renderer and browser tests. Compare to pinned Logseq be800f171172c259d4dd942346e4d247a0783738, frontend components/block.css, block.cljs, svg.cljs, ui.css. Test the screenshot-derived plugin geometry and operator-specific tabs separately from native parity.
