## ADDED Requirements

### Requirement: Editor menu uses a flush sage surface
The Ctrl+Shift+P editor menu SHALL use background rgb(231,236,228) and a1px solid bottom border rgb(220,228,215). It SHALL start at the editing container's interior top with zero gap, replacing previous corner-clearance offsets. These values SHALL apply to ordinary and basic journal blocks, including nested blocks and sticky presentation. The border SHALL be included in the existing measured one-line row height. Other block contours/radii and editing behavior SHALL remain unchanged.

#### Scenario: Ordinary menu appearance
- **GIVEN** an ordinary block in its editing pass
- **WHEN** Ctrl+Shift+P shows the menu
- **THEN** the requested background and1px sage underline SHALL be rendered with zero top inset
- **AND** full width and measured row height SHALL remain unchanged, shifting text only by menu height

#### Scenario: Nested journal menu appearance and sticky behavior
- **GIVEN** a nested journal block with text taller than the main pane
- **WHEN** Ctrl+Shift+P shows the menu and the pane scrolls
- **THEN** the same sage surface SHALL stay flush at the block top or pinned pane boundary
- **AND** focus, caret, sizing mode, UUIDs, content and graph revision SHALL preserve their existing contracts

### Requirement: Journal descendant triangle points toward its toggle action
Basic journal blocks with children SHALL show one11px decorative triangle in their existing lower-left disclosure slot: down when children are hidden and up when revealed. The same shape SHALL rotate between states at every nesting depth in reading and editing. Native details/summary activation, accessible name and expanded state SHALL remain intact. Leaves SHALL have no descendant triangle; text overflow indicators and other navigation arrows SHALL retain their behavior.

#### Scenario: Nested descendants toggle with pointer and keyboard
- **GIVEN** a journal parent, child and leaf with descendants visible
- **WHEN** descendants are hidden and revealed using click, Enter and Space in reading and editing
- **THEN** each descendant marker SHALL point down while hidden and up while revealed using the same triangle
- **AND** its position, leaf absence, content overflow indicator, editor identity, UUIDs, documents and graph revision SHALL remain unchanged
