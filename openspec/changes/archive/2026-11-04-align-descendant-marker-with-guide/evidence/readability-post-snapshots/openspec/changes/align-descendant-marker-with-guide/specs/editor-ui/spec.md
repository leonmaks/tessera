## ADDED Requirements

### Requirement: Footer descendant triangle shares its guide centerline
The painted horizontal center of a journal parent's footer triangle SHALL coincide with the centerline of the vertical guide continuing through its immediate children, at every depth. This SHALL hold for open/closed descendants, reading/editing, resized content, shown editor menu and UI zoom. Existing triangle shape, direction, vertical placement, footer height, timestamp alignment, indentation, native activation and graph state SHALL remain unchanged. Leaves SHALL not acquire a marker.

#### Scenario: Nested marker and guide centers coincide
- **GIVEN** journal blocks nested at least three parent levels with visible child guides
- **WHEN** they are read, edited, resized, toggled by pointer/keyboard or zoomed
- **THEN** each parent's triangle SHALL stay centered on its own descendant guide axis
- **AND** footer metadata, text, editor identity, graph revision and timestamps SHALL remain unchanged by these presentation actions

### Requirement: Footer decoration uses the readable journal breadcrumb color
The footer descendant triangle fill and Created/Modified metadata labels and date/time SHALL use the same computed color as the Journal breadcrumb through --document-muted (currently rgb(124,139,113)). Metadata SHALL use8px font. Footer height20px, marker guide-center alignment, directions, timestamp values, breadcrumb style and all editing/resize/toggle behavior SHALL remain unchanged. This operator decision supersedes the pale rule-color choice, while retaining8px metadata and unchanged normal block rules.

#### Scenario: Readable footer color at every block level
- **GIVEN** a journal parent with descendants and leaf blocks with real creation/modification timestamps
- **WHEN** their footers are read, edited, resized or descendants toggled
- **THEN** the marker fill and all metadata labels and dates match the journal breadcrumb color
- **AND** metadata font is8px and presentation actions do not mutate graph data
