# Spec Delta

## ADDED Requirements

### Requirement: Page redo is available by keyboard

On a page with available redo, Ctrl+Shift+Z outside an active text editor, data-entry control, dialog or menu SHALL perform the same semantic page history action as «Повторить». The chord SHALL use the physical Z key and ignore held repeats, composition, AltGraph, and already handled events. The keyboard reference SHALL distinguish page redo and local text redo.

#### Scenario: Repeat a saved empty-table block removal

- **GIVEN** a childless block contains only an empty headerless 1 × 1 table and its saved removal was undone with Ctrl+Z
- **WHEN** the user presses Ctrl+Shift+Z with focus on the page outside editable content
- **THEN** the restored block SHALL be removed again in one history operation
- **AND** the same page SHALL open without that block after a full Tessera restart

#### Scenario: Keep shortcut ownership while editing

- **GIVEN** the page has an available redo operation and an editable or modal control owns keyboard focus
- **WHEN** the user presses Ctrl+Shift+Z
- **THEN** the page SHALL leave the chord to that control and SHALL NOT dispatch graph redo
