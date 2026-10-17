## Why
The operator selected the short central stroke and explicitly revised height behavior on 2026-10-17: automatic blocks read as one line and edit at natural full height; dragging fixes height, and double-click toggles automatic/fixed without losing the last fixed height. The initial input-only growth plan and PRE are superseded before implementation.

## What Changes
Introduce two durable graph-scoped presentation modes, automatic and fixed. Automatic editing follows content naturally, including Enter, wrapping and paste; leaving returns to one line. Fixed height survives editing, input, navigation and reload. A neutral 24px by 3px central stroke on the underline indicates fixed mode. Double-click (and existing accessible Enter/Space equivalent) toggles modes; arrows resize into fixed mode, Home selects automatic, End temporarily reveals full content. Existing text-end disclosure remains temporary and does not overwrite preferred mode/height.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- editor-ui: automatic/fixed journal-block presentation with a fixed-height indicator.

## Impact
Bounded Phase07 continuation, explicitly repairing prior journal presentation contracts. No graph/schema/API change. Three renderer sources (presentation, view, stylesheet), two unit tests, existing 15-case browser suite, new height-mode browser suite and tagged BDD. The existing basic-journal-blocks BDD cycle adapts from three old states to two mode toggles while retaining height invariants. Main/editor/domain packages remain frozen. Existing v1 layout preferences migrate on read to validated v2; legacy line maps to automatic and preview/full map to fixed, retaining height. Same pinned semantic parity corpus. No archive/sync/commit/next phase in this task; rollback restores frozen source copies and retains v1 fallback preferences.
