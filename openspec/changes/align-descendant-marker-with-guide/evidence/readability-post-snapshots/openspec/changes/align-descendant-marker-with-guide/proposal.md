## Why
The footer descendant triangle is visibly to the right of the vertical guide that continues into its children. The operator requests its horizontal center to sit on that guide's centerline.

## What Changes
- Align the existing down/up triangle's painted horizontal center with its own descendant-level guide at every depth, in reading/editing, open/closed and at UI zoom.
- Preserve triangle shape, rotation, vertical placement, native summary behavior,20px footer, timestamps, text, resize and graph state.

## Capabilities
### New Capabilities
### Modified Capabilities
- `editor-ui`: descendant marker/guide alignment in journal basic blocks.

## Impact
CSS-only phase07 refinement and focused BDD/browser regression. Frozen base f82faac (previous menu and footer changes committed/reviewed); prior phases/specs/data are read-only dependencies. No protocol/storage/migration/architecture change; rollback reverts scoped CSS. Operator-specific layout has no upstream visual oracle; retain existing parity provenance and independent geometry evidence. No commit/archive/sync/next phase requested.

## Historical checkpoint: shared footer rule color
The descendant triangle fill and all Created/Modified metadata (labels and date/time) now use the normal vertical/horizontal block-rule color rgb(228,233,222). Metadata font becomes8px. This explicit product decision supersedes only the previous10px breadcrumb-gray metadata appearance; marker alignment, rotations and all interactions remain unchanged. Continue this uncommitted change with a fresh PRE/POST checkpoint, preserving prior evidence.
## Current operator decision: restore readable breadcrumb color
The pale rule color is rejected after visual inspection. Descendant triangle fill and all Created/Modified labels and date/time must use the same color as the journal breadcrumb, through existing --document-muted (#7c8b71). Metadata stays8px; normal rules remain#e4e9de. This supersedes only the preceding color choice. Preserve previous evidence; fresh PRE/POST for this bounded CSS correction, no commit/archive/sync.
