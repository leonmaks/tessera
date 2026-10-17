## ADDED Requirements

### Requirement: Basic blocks use upper brush hover
Basic journal blocks SHALL have square frame/content corners, a full-width straight bottom line in idle and resize-highlight states, and a light upper-right radial brush on hover. The brush SHALL fade downward/left over a fixed210px extent at10% peak tint, identically for read/edit and all depths. Other editor surfaces SHALL keep their appearance and mechanics.

#### Scenario: Short and tall blocks under the pointer
- **GIVEN** basic blocks containing1,5or30lines
- **WHEN** each is hovered
- **THEN** the square surface SHALL show the selected upper brush and full-width underline
- **AND** its dimensions SHALL not change and the brush SHALL disappear when hover ends

#### Scenario: Existing mechanics remain stable
- **WHEN** the user edits, resizes, double-clicks the lower edge or activates a descendant/text triangle
- **THEN** height retention,500ms edge delay/160ms fade, caret and midpoint clipping SHALL preserve existing behavior
- **AND** appearance-only actions SHALL not change graph content, identity or revision
