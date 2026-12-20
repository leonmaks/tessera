## MODIFIED Requirements

### Requirement: Rich section creation stays inside one graph block

The editor SHALL provide «Вставить секцию» for a live text selection or caret in a paragraph or heading directly under the document or under the same editable section body, including recursively nested bodies. A collapsed caret SHALL insert an empty section on its own row at the caret. A non-collapsed selection SHALL move the selected fragments into the section body in document order, preserving row type, attributes, text, marks, links and hard breaks. Unselected left and right fragments SHALL remain outside the section with their formatting. There SHALL be no redundant empty left row. A collapsed caret at a nested row end or in an empty nested row SHALL retain exactly one empty styled right continuation. A top-level insertion at the document end SHALL retain a following editable paragraph. The new section SHALL have one empty ordinary title, a body and local expanded state. An empty body SHALL have one empty ordinary paragraph. New empty text SHALL use independent default typography. Focus SHALL move to the new title, and other local disclosure SHALL remain intact. The action SHALL be unavailable with a reason when a target enters a title, table, list, column or opaque node, crosses section boundaries, includes a non-text block or has no supported live selection. The action SHALL use only the active editing pass. Placeholder labels SHALL NOT become saved text. The graph block UUID, metadata, descendants and membership SHALL remain unchanged.

#### Scenario: RES01-01 Insert between existing paragraphs
- **GIVEN** one graph block contains paragraphs A and B with the caret at the end of A
- **WHEN** the user chooses «Вставить секцию»
- **THEN** its content order SHALL be A, the expanded empty section, B
- **AND** the caret SHALL be in the section title and no graph block SHALL be created

#### Scenario: RES01-02 Unsupported insertion preserves content
- **GIVEN** the selection is inside a section title, table, list, column or opaque node, or crosses different bodies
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

#### Scenario: RES20-01 Wrap the selected text
- **GIVEN** the user selects fragments of one or more consecutive supported rows in the same body
- **WHEN** the user clicks «Вставить секцию»
- **THEN** the selected fragments SHALL move into the expanded section body in their original order and formatting
- **AND** the surrounding unselected content SHALL remain outside and focus SHALL be in the new title

#### Scenario: RES20-02 Insert at the root caret
- **GIVEN** the caret is in the middle of a top-level styled row
- **WHEN** the user clicks «Вставить секцию»
- **THEN** the row SHALL split at the caret and its two fragments SHALL retain their original formatting around the new section

#### Scenario: RES20-03 Cancel section creation
- **GIVEN** a section was just created with the block menu
- **WHEN** the user chooses «Отменить» or «Отменить действие» before acknowledgement
- **THEN** a single editor undo SHALL restore the exact preceding draft and selection

#### Scenario: RES20-04 Preserve earlier typing after a saved undo
- **GIVEN** the user typed in the block before creating a section and both changes have been saved
- **WHEN** the user chooses «Отменить»
- **THEN** graph history SHALL undo only the section creation, retaining the earlier typing

#### Scenario: RES20-05 Undo a saved creation from the block menu
- **GIVEN** the live editor still displays a section after its creation was saved
- **WHEN** the user chooses «Отменить действие» in the block menu
- **THEN** the graph and visible block SHALL both show the restored document

#### Scenario: RES20-06 Cancel consecutive pending creations
- **GIVEN** the block has pending typing followed by two newly created sections
- **WHEN** two local Undo actions cancel those creations before the save
- **THEN** saving SHALL retain the earlier typing alone without saving either cancelled section
- **AND** the next graph Undo SHALL undo the typing without resurrecting a section

#### Scenario: RES20-07 Recreate the same section after graph undo
- **GIVEN** a saved creation was undone and the user opens the restored block
- **WHEN** the user wraps the same text again and immediately confirms the block
- **THEN** the recreated section SHALL be saved with the selected content
