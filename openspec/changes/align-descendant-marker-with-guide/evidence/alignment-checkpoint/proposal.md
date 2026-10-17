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
