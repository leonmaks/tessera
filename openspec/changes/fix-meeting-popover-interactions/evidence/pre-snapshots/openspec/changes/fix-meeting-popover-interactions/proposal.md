## Why
The meeting window cannot be dragged by its outer padding, the duration list reflows/resizes the window, and cached reopening can initialize the hour list while hidden. The operator requests stable overlay choices, perimeter dragging and an explicit non-saving Close action.

## What Changes
- Extend dragging from the title to all outer padding, leaving inputs, lists, buttons and scrollbars functional.
- Remove visible «Длительность», retain its accessible input name, add left «Закрыть» and right «Готово».
- Operator explicitly chose Close without saving, retaining the exact draft for the next opening in the mounted block, including invalid times/duration and day offsets. Existing save/dismiss/type-change behavior remains outside this explicit Close action.
- Open duration choices upward as an independent overlay covering hours/minutes without changing parent geometry.
- Initialize unset hours after visibility, including cached reopen and single-field popup reopening:08 at the upper edge and a visible navigation cursor09 without setting a value.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- `editor-ui`: stable time popover interactions and non-saving retained Close.

## Impact
Tessera UI-only product behavior; no graph/domain/RPC/dependency/persistence migration changes. Existing HH24, duration/overnight and semantic save contracts remain, worker sole graph authority. Run independent observable UI regressions and unchanged pinned upstream parity; do not represent product extensions as upstream behavior. Historical evidence/inherited uncommitted work remains read-only except explicitly editable UI/test paths. Rollback restores prior UI without data conversion.
