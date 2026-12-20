## MODIFIED Requirements

### Requirement: Rich section creation stays inside one graph block

The editor SHALL provide «Вставить секцию» for a collapsed caret in a top-level paragraph or heading of an editable rich document. It SHALL insert an empty section immediately after that paragraph/heading, without splitting or replacing its text, and SHALL focus the empty section title with its body initially expanded. The section SHALL have exactly one title and one body containing an empty paragraph. Placeholder labels SHALL NOT become saved text. The same existing block editing menu action SHALL also insert a nested section at a collapsed live caret in a paragraph or heading directly inside a section body, including recursively nested bodies. In this nested case the row SHALL split at the caret: a nonempty left fragment remains before the new section and the right fragment remains after it, preserving the row type, attributes, text, marks, links and hard breaks. At row start no redundant empty left row SHALL be created; at row end exactly one empty styled right continuation SHALL remain; an empty row SHALL produce only the new section followed by that original empty continuation. New title/body typography SHALL default independently to ordinary Inter14px, without inheriting source marks or heading style. Selection SHALL move to the empty new title, and the new section SHALL open locally while other local disclosure states remain unchanged. Section creation in a section title, table, list, column, opaque context or non-collapsed selection SHALL be unavailable with a reason; no stale or foreign editing target SHALL be reused. Top-level after-row behavior SHALL remain unchanged. The graph block UUID, metadata, descendants and membership SHALL remain unchanged.

#### Scenario: RES01-01 Insert between existing paragraphs
- **GIVEN** one graph block contains paragraphs A and B with the caret in A
- **WHEN** the user chooses «Вставить секцию»
- **THEN** its content order SHALL be A, the expanded empty section, B
- **AND** the caret SHALL be in the section title and no graph block SHALL be created

#### Scenario: RES01-02 Unsupported insertion preserves content
- **GIVEN** the selection is non-collapsed or is inside a section title, table, list, column or opaque node
- **WHEN** the user inspects or attempts the insertion action
- **THEN** it SHALL be unavailable with a reason and the document SHALL remain identical

#### Scenario: RES19-01 Insert at the nested body caret
- **GIVEN** a supported body row contains marked and independently styled text Alpha|Beta in a section at depth1,2 or3
- **WHEN** the user chooses the existing «Вставить секцию» action from the block editing menu
- **THEN** its nearest body SHALL contain the unchanged styled Alpha fragment, a new nested section and the unchanged styled Beta fragment in order
- **AND** no ancestor, sibling, graph block identity or graph membership SHALL change

#### Scenario: RES19-01a Use the latest caret and editing pass
- **GIVEN** the menu was opened at one supported body caret
- **WHEN** the user moves the caret while the menu is open, or ends that pass and opens the menu in a different block
- **THEN** insertion SHALL use only the latest eligible caret in the active block
- **AND** an ended editing pass SHALL never supply the insertion target

#### Scenario: RES19-02 Handle row boundaries and empty rows
- **GIVEN** the caret is at the beginning, end, or inside an empty body paragraph/heading
- **WHEN** a nested section is inserted
- **THEN** the original text SHALL remain in order and there SHALL be no extra empty left fragment
- **AND** an empty styled right continuation SHALL exist exactly once when required

#### Scenario: RES19-03 Focus and format the new section independently
- **GIVEN** the source body row is a styled heading with inline marks
- **WHEN** a nested section is created with mouse or keyboard menu activation
- **THEN** it SHALL be expanded locally with an empty ordinary title and empty paragraph body, and the caret SHALL be in its title
- **AND** typing SHALL use the new title's ordinary typography without source marks while both original row fragments retain their styles
- **AND** a saved closed ancestor locally opened before insertion SHALL remain locally open without changing its saved disclosure

#### Scenario: RES19-04 Undo and persist one semantic creation
- **GIVEN** a nested section was created at the body caret
- **WHEN** immediate editor undo is used, or the content is saved and shared undo is used
- **THEN** one corresponding history intention SHALL restore the complete preceding document
- **AND** a saved creation SHALL survive reload or desktop restart without creating graph blocks or duplicate content commits
- **AND** if editing ends while saving, a still-empty title SHALL render safely in the pending preview with an accessible empty-title label and no placeholder text in the document

#### Scenario: RES19-05 Recover a failed nested creation save
- **GIVEN** the editor has a complete newly nested draft
- **WHEN** its save is rejected or stale
- **THEN** authoritative content SHALL remain unchanged by the rejected operation and the complete nested draft SHALL remain editable with the existing error/retry behavior

#### Scenario: RES19-06 Retain cursor navigation and typography after creation
- **GIVEN** the newly created title or body contains text and blank hard-break rows
- **WHEN** the user moves through those blanks with ordinary vertical arrows
- **THEN** each blank row SHALL be visited in both directions with unchanged effective font/size and native painted caret height within1 device pixel

### Requirement: Rich section text is editable and retained

The editor SHALL allow editing a section title and body within the same block editing pass, preserving supported inline marks and hard breaks. A new title SHALL default to ordinary text independently of surrounding styles; its ordinary/Heading1–6 style SHALL be configurable through the caret-row contract below. The body SHALL support the paragraph/heading and inline content accepted by the canonical schema. The canonical save boundary SHALL accept recursively well-formed nested details using the same strict known-node attributes and inline validation, without reclassifying invalid known nodes as opaque. Already-saved recursively well-formed nested sections whose bodies contain paragraphs, headings or similarly safe sections SHALL also be editable. If any descendant has an unsafe legacy shape or opaque content, the enclosing unsafe section SHALL remain read-only and preserve its complete canonical subtree. Nested creation from the block editing menu SHALL follow the live body-caret insertion contract; creating section structures through paste remains unavailable. Unsupported formatting or paste SHALL NOT leave a draft the graph boundary rejects or silently drop existing nodes. A well-formed previously saved section SHALL remain editable; a schema-valid legacy shape that cannot safely be edited SHALL remain readable and preserved with an explanation rather than being normalized destructively.

#### Scenario: RES01-03 Edit title and body
- **GIVEN** an expanded section with title «Обоснование» and body «Первый вариант»
- **WHEN** the user edits the title and body and applies supported bold formatting
- **THEN** the same section SHALL retain the new text, hard breaks and bold marks in its canonical document

#### Scenario: RES01-04 Existing unusual content is preserved
- **GIVEN** a schema-valid legacy section contains an opaque node or an unusual title/body arrangement
- **WHEN** the block is opened for editing and saved without changing that section
- **THEN** its canonical subtree SHALL be preserved without loss
- **AND** an uneditable section SHALL stay readable with a visible explanation

#### Scenario: RNS01 Edit saved nested sections safely
- **GIVEN** a saved three-level section containing ordinary and heading titles and body rows
- **WHEN** the block is opened for editing
- **THEN** all safe nested titles and bodies SHALL accept text editing without dropping section boundaries or styles
- **AND** an unsafe descendant SHALL keep the enclosing subtree readable and preserved without destructive normalization

