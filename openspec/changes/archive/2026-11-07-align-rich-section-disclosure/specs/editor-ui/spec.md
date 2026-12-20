## ADDED Requirements

### Requirement: Rich section icons and text share one disclosure gutter

In reading and editing, a collapsed rich section SHALL show the supplied circle-plus SVG geometry. An expanded section SHALL show circle-minus and SHALL draw one vertical guide below the icon, centered on its horizontal midpoint. A collapsed section SHALL draw no guide. At each supported nesting level, the title and body SHALL start at the same horizontal text inset, before any explicit alignment of text. Disclosure icons SHALL remain decorative parts of the existing mouse and keyboard controls and SHALL NOT enter editable text.

#### Scenario: RSD01 Match the icon and line to local disclosure
- **GIVEN** a collapsed rich section in reading or editing
- **WHEN** the user expands it and collapses it again
- **THEN** the icon SHALL change from circle-plus to circle-minus and back
- **AND** the guide SHALL be present only while open and share the icon center axis
- **AND** the canonical graph snapshot SHALL remain unchanged

#### Scenario: RSD02 Align title and body at each depth
- **GIVEN** an ordinary section containing a nested section with a Heading 2 title
- **WHEN** both sections are expanded
- **THEN** the title and the body text in each section SHALL have the same horizontal origin
- **AND** changing the child disclosure SHALL leave the parent guide and icon intact

#### Scenario: RSD03 Preserve section formatting when entering the editor
- **GIVEN** expanded sections in a block with an ordinary title and a nested Heading 2 title
- **WHEN** clicking the block opens its editor
- **THEN** sections in the same disclosure state SHALL retain their text positions, font family, font size, line spacing, icon position and guide geometry
