## Why
The meeting time popover obscures content and takes too many actions to enter a typical range. The operator requests a movable window, compact labels, quarter-hour quick choices and an editable duration that fills a missing opposite bound.

## What Changes
- Drag the time popover by its title without editing graph data, keeping it reachable at zoom and viewport changes.
- Label range fields «Начало» / «Завершение»; keep arbitrary HH24 keyboard minutes while the minute panel offers only 00,15,30,45.
- Default unset hour navigation to cursor09 with08 at the top, without setting a time by focus alone.
- Place editable «Длительность» in minutes opposite «Готово», default30, presets10,15,30,45,60,90,120. Derive saved range duration on reopening.
- On valid explicit input fill an empty opposite bound by adding/subtracting duration; automatically derived bounds follow the last manually entered anchor when duration changes, while prefilled/manually entered bounds are preserved. Include previous/next-day indicators and persist the day offsets.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- `editor-ui`: meeting range popover movement, compact selection and duration-assisted entry.

## Impact
Tessera product UI and additive typed journal-block metadata replace independent-endpoint quick entry where explicitly requested. The operator subsequently approved overnight calculation and recomputing only previously unfilled/automatic opposite bounds. Graph worker remains sole authority. Add optional integer day-offset properties to the existing semantic block metadata command/snapshot; old graphs omit offsets and retain same-day meaning. No destructive migration or dependency; rollback requires retaining the additive offset-aware reader while such data exists (old strict readers cannot faithfully interpret it). This explicitly authorizes a narrow domain repair across the earlier phase boundary under a new PRE. Single-time event card retains its one-field semantics, sharing compact lists. Pinned upstream and its full corpus remain unchanged; separate product unit/property/worker/browser tests validate the requested extension. Historical evidence stays read-only.
