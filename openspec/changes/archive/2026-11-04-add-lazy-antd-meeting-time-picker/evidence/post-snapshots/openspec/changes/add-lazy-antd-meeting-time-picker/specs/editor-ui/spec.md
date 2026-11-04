## ADDED Requirements

### Requirement: Meeting time selection uses lazy scoped Ant controls
Meeting time controls SHALL use actual Ant Design TimePicker.RangePicker for journal start/end and TimePicker for the existing event local time. The shared implementation and dependencies SHALL load only on first user opening/focus of time selection, remain local/offline-capable in desktop output, and be reused on later opens. Task dates and initial/hidden time controls SHALL NOT initiate loading. Loading/failure SHALL preserve editable drafts without graph mutation; explicit retry SHALL recover a failed import. Styling SHALL use embedded Inter and Tessera sage tokens without globally resetting other UI.

#### Scenario: First open loads once
- **GIVEN** a journal or event card with unopened time controls
- **WHEN** a meeting time control is first opened and then reopened
- **THEN** the Ant implementation SHALL be requested only on the first opening and reused thereafter
- **AND** task date opening SHALL not request it

#### Scenario: Failed load retains capture
- **WHEN** loading fails or is delayed while the user types or closes the control
- **THEN** typed drafts SHALL remain editable with status and retry, without an automatic save, reset or reopening

### Requirement: Ant meeting controls retain strict optional HH24 drafts
Keyboard entry and hour/minute quick selection SHALL use00:00–23:59 with no AM/PM or seconds regardless of locale. Start and end SHALL each be independently optional and clearable, including both absent. Invalid/intermediate text and reversed completed ranges SHALL remain editable without normalization, silent reorder or graph mutation. Existing semantic save/dismiss/type-change/retry behavior SHALL remain; quick choices SHALL edit journal drafts rather than create a second graph authority. Switching types/reloading SHALL retain entered times, hidden task dates, rich text, descendants and UUIDs. The event single-time control SHALL keep its existing valid-input autosave behavior without adding an end-time field. Popups SHALL remain usable inside the native top layer, including320px screens and zoom, without clipping or premature dismissal.

#### Scenario: Keyboard and quick choice agree
- **WHEN** a user types13:05 or selects hours23 and minutes59
- **THEN** the exact HH:mm text SHALL be shown and persisted on the existing save boundary
- **AND** either or both bounds MAY be cleared without filling an invented default

#### Scenario: Invalid input and lossless type cycling
- **GIVEN** saved meeting times, retained task dates and a block subtree
- **WHEN** invalid time or a reversed range is entered
- **THEN** the attempted draft SHALL remain visible and saved values/revision SHALL not change
- **WHEN** valid values are saved and kinds cycled through task and note and back
- **THEN** all attributes, content and identities SHALL survive reload unchanged except for the intended metadata edit
