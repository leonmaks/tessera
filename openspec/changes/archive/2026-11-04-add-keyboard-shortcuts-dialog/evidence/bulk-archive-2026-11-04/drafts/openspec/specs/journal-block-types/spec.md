# journal-block-types Specification

## Purpose

Define semantic journal block classification, typed metadata and atomic lifecycle behavior through validated worker commands.

## Requirements

For meeting clocks, the later implemented `Overnight journal metadata is typed atomic and compatible with existing graphs` requirement in editor-ui extends these original same-day bounds with explicit validated day offsets. An absent offset means zero; reversed unmarked ranges remain invalid. Calendar-date ordering is unchanged.

### Requirement: Block classification preserves canonical identity and attributes
An unclassified existing or newly inserted block SHALL behave as a note without a migration write. A semantic UUID-addressed metadata edit SHALL set note, meeting or task and optional meeting-start/end times and task-from/to dates on the same block. Switching kinds SHALL preserve text, rich document, parent/order/page, UUID, descendants and all previously entered attributes even while hidden, across saves, undo/redo and restart. Choosing a kind SHALL NOT create or promote an event page. Properties SHALL have schema identities, typed values and cardinality one.

#### Scenario: Lossless round trip through types
- **GIVEN** a journal parent block with rich text and nested children
- **WHEN** meeting times and task dates are entered and the kind is cycled through note, meeting and task
- **THEN** each kind restores its attributes on the same block after reload and worker reopen
- **AND** content, hierarchy and canonical identities remain unchanged

### Requirement: Optional validated metadata commits atomically
All four bounds SHALL be independently optional and explicitly clearable. Times SHALL be valid24-hour HH:mm within the journal date; dates SHALL be real ISO calendar dates. If both bounds of a pair exist, the end SHALL not precede the start. Malformed input, missing/deleted targets, stale revisions and reserved schema collisions SHALL be rejected without partial changes. One actual edit SHALL be one undoable transaction with one operationId; identical values SHALL be a no-op. Opening/closing a clean metadata view SHALL produce no transaction.

#### Scenario: Incomplete capture is valid
- **GIVEN** a newly inserted note with no time or dates
- **WHEN** meeting or task is selected without filling any fields
- **THEN** the type is saved successfully and optional attributes remain absent

#### Scenario: Invalid range is rejected intact
- **WHEN** metadata contains an impossible date, invalid time or reversed completed interval
- **THEN** neither metadata nor graph revision SHALL change
- **AND** the editor SHALL retain the attempted values with an actionable error

### Requirement: Meaningful metadata survives empty content settlement
An empty leaf SHALL remain live on leaving editing when it has a non-note type or any retained time/date attribute. Untyped or explicit note leaves with no metadata SHALL retain existing empty cleanup behavior. Metadata SHALL not create child blocks or alter the user's content.

#### Scenario: Empty meeting survives leaving
- **GIVEN** an empty journal block marked meeting with no time yet
- **WHEN** editing is settled and the app is reopened
- **THEN** the block remains an empty meeting with the same UUID
