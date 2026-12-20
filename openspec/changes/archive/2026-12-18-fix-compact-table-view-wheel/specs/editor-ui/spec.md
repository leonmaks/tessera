## ADDED Requirements

### Requirement: Compact table view settings continue wheel scrolling into the document

The compact table settings workspace SHALL let a user reach the table by continuing to scroll down with the pointer in the settings after the settings body has reached the end. When the user scrolls up with the pointer over the returned settings, the owning pane SHALL first return to its opening position and subsequent wheel input inside the settings body SHALL scroll that body. Escape SHALL dismiss the settings and release their temporary space. When the user has returned to the original pane position, dismissal SHALL restore the original table position. Ordinary table settings retain their existing scroll behavior.

#### Scenario: TVW01 Keep the pointer fixed through both directions and dismiss with Escape
- **GIVEN** a short table in a compact workspace and an open settings form with an internal scrollbar
- **WHEN** the user scrolls the form to the bottom and continues scrolling down at the same pointer coordinates
- **THEN** the owning pane SHALL scroll until the table can be seen
- **WHEN** the user reverses the wheel and returns to the form at the same pointer coordinates
- **THEN** the pane SHALL return to its original offset and further upward wheel input SHALL scroll the form
- **AND** Escape SHALL remove the panel and space and restore the table's opening position without changing the graph

#### Scenario: TVW02 Ordinary settings keep wheel scrolling within the form
- **GIVEN** open settings outside the compact workspace and enough content to scroll their body
- **WHEN** the user reaches the body's lower boundary and keeps scrolling over the body
- **THEN** the settings SHALL NOT move the owning document pane
