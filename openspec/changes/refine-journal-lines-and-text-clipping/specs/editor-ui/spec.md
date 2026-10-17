## ADDED Requirements

### Requirement: Journal rules share document separator styling
Journal guides and straight inset underlines SHALL use the page-heading separator color. Underlines SHALL not follow rounded corners. The resize hover SHALL begin after500ms, fade in over160ms and fade out without hover delay; active resizing and keyboard focus SHALL give immediate feedback.

#### Scenario: Pointer crossing does not flash
- **WHEN** the pointer crosses the lower edge for less than500ms
- **THEN** its blue highlight SHALL not appear
- **AND** a sustained hover SHALL smoothly highlight an inset straight segment in both read and edit

### Requirement: Descendant triangle belongs to the bottom of the parent
The native descendant triangle SHALL align to the bottom of the parent's content row at each chosen/full height, remain inside the block and preserve collapse/expand keyboard and pointer behavior.

#### Scenario: Resized parent and descendants
- **WHEN** a parent is resized, edited or shown with its menu
- **THEN** its descendant marker SHALL remain at the content-row bottom
- **AND** toggling it SHALL affect only descendant visibility

### Requirement: Last visible line and text triangle transition together
Journal geometry SHALL use each rendered visual line's midpoint as the clipping threshold. At/below that midpoint the line SHALL be retained; once the bottom edge rises above it the entire line SHALL disappear and the pale right triangle SHALL move to the preceding retained line. No later text SHALL paint after the triangle line. All behavior SHALL preserve chosen height, rich content, editor identity and graph revision, adapt to fonts/wrapping/zoom, and clear clipping at natural full height.

#### Scenario: Slowly raising the lower edge
- **GIVEN** a chosen-height multiline block with further content
- **WHEN** its edge is raised across a line's midpoint
- **THEN** that line and its triangle SHALL remain together until the threshold
- **AND** both SHALL switch to the preceding line at the threshold crossing with no later line visible

#### Scenario: Rich text, editing and zoom
- **WHEN** the block has formatted wrapped text or enters editing or changes zoom
- **THEN** the same rendered-line rule SHALL apply without document changes or editor replacement
- **AND** full disclosure and chosen-height restoration SHALL keep their existing actions
