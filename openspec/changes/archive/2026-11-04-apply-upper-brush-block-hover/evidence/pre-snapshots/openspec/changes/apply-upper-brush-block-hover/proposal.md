## Why
The operator selected Upper brush from the reviewed gradient mockup and requested implementation while preserving all block mechanics.

## What Changes
Basic journal block frames/content use square corners. Idle and highlighted lower rule span full width. Hover uses a subtle upper-right radial brush fading downward/left, fixed210px vertical extent,10% peak blue tint (operator's adjusted preview intensity). Existing edge hover delay500ms/fade160ms, pointer capture, editing, saved heights, double-click, descendant and text-end arrows stay unchanged.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- editor-ui: basic journal block appearance only.

## Impact
One stylesheet production path; existing e2e visual expectations updated only for explicit new product decision. Overrides prior journal5px corner/inset/flat hover styling. Earlier canonical ordinary-page contours stay unaffected. No graph/schema/API/architecture change or migration. Pinned upstream semantics unchanged, full parity corpus required. Rollback restores frozen stylesheet.
