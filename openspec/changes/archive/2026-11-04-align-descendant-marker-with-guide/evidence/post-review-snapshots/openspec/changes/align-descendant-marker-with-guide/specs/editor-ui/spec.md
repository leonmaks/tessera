## ADDED Requirements

### Requirement: Footer descendant triangle shares its guide centerline
The painted horizontal center of a journal parent's footer triangle SHALL coincide with the centerline of the vertical guide continuing through its immediate children, at every depth. This SHALL hold for open/closed descendants, reading/editing, resized content, shown editor menu and UI zoom. Existing triangle shape, direction, vertical placement, footer height, timestamp alignment, indentation, native activation and graph state SHALL remain unchanged. Leaves SHALL not acquire a marker.

#### Scenario: Nested marker and guide centers coincide
- **GIVEN** journal blocks nested at least three parent levels with visible child guides
- **WHEN** they are read, edited, resized, toggled by pointer/keyboard or zoomed
- **THEN** each parent's triangle SHALL stay centered on its own descendant guide axis
- **AND** footer metadata, text, editor identity, graph revision and timestamps SHALL remain unchanged by these presentation actions
