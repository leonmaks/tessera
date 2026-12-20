## ADDED Requirements

### Requirement: Page undo works from document-body focus

On a page with available undo, Ctrl+Z from document-body focus SHALL invoke the existing page undo action. The existing physical-key, repeat, composition, AltGraph, and handled-event guards SHALL apply. Focused controls retain their existing undo behavior.

#### Scenario: Undo a repeated empty-table block removal

- **GIVEN** Ctrl+Shift+Z has repeated the saved removal of a block containing an empty headerless 1 × 1 table and focus is on the document body
- **WHEN** the user presses Ctrl+Z without moving focus
- **THEN** the same block SHALL return at its original position with the same empty headerless table in one history operation
- **AND** the block and its table SHALL still be present after a full Tessera restart
