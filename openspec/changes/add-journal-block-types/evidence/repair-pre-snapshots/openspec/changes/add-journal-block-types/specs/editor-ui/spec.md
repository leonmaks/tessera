## ADDED Requirements

### Requirement: Journal footer selects type and exposes compact metadata
Each canonical journal block footer SHALL reserve the existing12px marker slot, including leaves, and show a native selector for Заметка, Встреча and Задача immediately to its right at the same horizontal alignment. The20px footer and right timestamps at8px/breadcrumb-muted color SHALL remain. A note SHALL show no additional fields. A meeting SHALL show a compact time summary or empty prompt; a task SHALL show a compact date summary or empty prompt. Clicking the summary SHALL open an opaque popover with two labelled optional native inputs and Готово, without extra page navigation. Meeting date SHALL be implicit in the enclosing journal day. Project links are excluded in this slice.

#### Scenario: Parent and leaf align
- **GIVEN** note, meeting and task blocks with and without descendants
- **WHEN** the journal is displayed
- **THEN** all type selectors align after the reserved marker slot and only parents show the unchanged down/up triangle
- **AND** summaries reflect saved values and missing bounds without inventing defaults

### Requirement: Metadata interaction preserves edits and handles failure
The selector and popover SHALL work in reading/editing with keyboard and pointer. Valid entered popover values SHALL save on Готово or dismissal (outside click/Escape) and before changing type; failed/invalid saves SHALL retain the popover and values with a retry action. Hidden attributes SHALL not be cleared by changing type. Existing pending text SHALL be flushed through the existing semantic save queue before metadata edits. Controls SHALL not serialize into rich text, alter caret/editor identity unnecessarily or change preferred height. Popovers SHALL stay in the viewport, escape clipping, and fit narrow screens/zoom. No project/event-page UI SHALL change.

#### Scenario: Text and metadata save together without loss
- **GIVEN** a block has an active rich editing pass with unsaved text
- **WHEN** its type or popover attributes are changed
- **THEN** the text is saved before the metadata command without replacing the block or descendants
- **AND** subsequent height/menu/toggle operations retain their contracts

#### Scenario: Refused save can be retried
- **GIVEN** metadata saving is refused or the graph revision became stale
- **WHEN** Готово is pressed
- **THEN** fields and source block remain available with an error
- **AND** retry uses the reloaded authoritative state without clearing unrelated attributes
