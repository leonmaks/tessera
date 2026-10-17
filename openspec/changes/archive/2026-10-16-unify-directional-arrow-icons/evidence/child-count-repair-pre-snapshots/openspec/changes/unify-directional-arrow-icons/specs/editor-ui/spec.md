# Editor UI directional icons delta

## MODIFIED Requirements

### Requirement: Journal feed entries collapse behind chevron controls
Feed entries SHALL reveal their content only on request: every entry starts collapsed, a22px button left of the date toggles that single entry, and the expand-all control directly under the «Журнал» title expands every entry at once, flipping to a collapse-all affordance while everything is open. Both controls SHALL use the same filled directional arrow as other navigation/disclosure buttons, rotated for their state. Expansion is renderer view state and never produces a graph transaction.

#### Scenario: Entries start collapsed and unfold individually
- **WHEN** the journal feed lists days with blocks
- **THEN** no entry shows block content before its fold button is pressed
- **AND** pressing one entry's fold reveals exactly that entry's block list

#### Scenario: Раскрыть всё opens every entry at once
- **WHEN** the «Раскрыть всё» control under the screen title is pressed
- **THEN** every listed entry shows its block content and the control reads «Свернуть всё»
- **AND** pressing it again collapses every entry back

## ADDED Requirements

### Requirement: Navigation and disclosure buttons share one rotated arrow
Application navigation/disclosure buttons SHALL render the operator-supplied filled right-arrow SVG geometry, with viewBox0 0 192 512, currentColor fill and evenodd path rule. Left/down/up states SHALL rotate that same geometry rather than replace it. This covers history, previous/next month, feed entry/all, block descendants, individual block content, project tree and universal fields. Buttons SHALL retain their accessible names, keyboard activation, actions, disabled states and existing slot geometry. Native browser dropdown arrows and native disclosure markers are excluded by explicit operator decision. The icon SHALL be decorative and SHALL NOT add a focus stop or change graph state.

#### Scenario: Direction changes retain the arrow geometry
- **GIVEN** a directional navigation or disclosure button
- **WHEN** its direction is right, down, left or up
- **THEN** the same SVG path SHALL be used with rotation0,90,180 or270 degrees respectively
- **AND** the SVG SHALL be decorative and inherit currentColor

#### Scenario: Disclosure changes rotate without replacing the icon
- **GIVEN** project, field, content and journal disclosure controls
- **WHEN** the user toggles them with pointer or keyboard
- **THEN** their existing visibility actions SHALL occur and the same arrow geometry SHALL rotate
- **AND** the graph revision, UUIDs and documents SHALL remain unchanged
