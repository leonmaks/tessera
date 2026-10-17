## ADDED Requirements

### Requirement: Sage journal appearance and bundled Inter
The renderer SHALL locally bundle normal/italic variable Inter and its OFL notice for offline web/desktop use. Default family SHALL be only Inter and default block size14px, retaining explicit rich/code styles. Basic journal brush SHALL peak at rgb(231,236,228) with existing upper-right geometry. Underline/fixed-stroke interaction accent SHALL equal divider rgb(89,122,97), retaining500ms hover delay/160ms fade and immediate active feedback. Other block mechanics SHALL remain unchanged.

#### Scenario: Offline read and edit typography
- **GIVEN** Cyrillic normal and italic blocks and locally packaged assets
- **WHEN** they render and enter editing offline
- **THEN** loaded Inter SHALL render at14px without a CSS fallback list
- **AND** automatic/fixed heights and clipping SHALL remain correct

#### Scenario: Brush and edge consistency
- **WHEN** short/tall/nested blocks and their bottom edges are hovered
- **THEN** pale sage brush and delayed sage edge SHALL match specified colors
- **AND** corners, full-width lines, fixed stroke and graph state SHALL retain their contracts

### Requirement: Divider double-click toggles navigator
Side-by-side separator SHALL stay reachable when navigator is closed. Double-click SHALL toggle persisted global visibility and restore remembered per-section session width. Single click and closed pointer-down SHALL not change width. Keyboard Enter/Space SHALL provide equivalent toggle. Overlay behavior, drag limits/zoom and section memories SHALL remain unchanged.

#### Scenario: Collapse and restore chosen width
- **GIVEN** a resized navigator
- **WHEN** divider is double-clicked twice
- **THEN** it SHALL collapse and restore exactly chosen width with activity links reachable
- **AND** content, UUIDs and revision SHALL not change

#### Scenario: Reload and storage failure
- **WHEN** visibility is toggled, sections switched or page reloaded
- **THEN** existing persisted global visibility and session width behavior SHALL apply
- **AND** unavailable optional storage SHALL leave toggling usable

#### Scenario: Keyboard and overlay
- **WHEN** separator is activated by keyboard in side-by-side mode
- **THEN** it SHALL toggle without a graph mutation
- **AND** narrow overlay SHALL omit separator and retain existing controls
