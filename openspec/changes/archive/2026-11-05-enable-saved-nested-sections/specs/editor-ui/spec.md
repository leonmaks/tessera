## MODIFIED Requirements

### Requirement: Rich section text is editable and retained

The editor SHALL allow editing a section title and body within the same block editing pass, preserving supported inline marks and hard breaks. A new title SHALL default to ordinary text independently of surrounding styles; its ordinary/Heading1–6 style SHALL be configurable through the caret-row contract below. The body SHALL support the paragraph/heading and inline content accepted by the canonical schema. The canonical save boundary SHALL accept recursively well-formed nested details using the same strict known-node attributes and inline validation, without reclassifying invalid known nodes as opaque. Already-saved recursively well-formed nested sections whose bodies contain paragraphs, headings or similarly safe sections SHALL also be editable. If any descendant has an unsafe legacy shape or opaque content, the enclosing unsafe section SHALL remain read-only and preserve its complete canonical subtree. Creating nested sections through insertion or paste remains unavailable. Unsupported formatting or paste SHALL NOT leave a draft the graph boundary rejects or silently drop existing nodes. A well-formed previously saved section SHALL remain editable; a schema-valid legacy shape that cannot safely be edited SHALL remain readable and preserved with an explanation rather than being normalized destructively.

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

## ADDED Requirements

### Requirement: Nested section navigation preserves each visual empty row and typography
Plain ArrowUp and ArrowDown inside an expanded saved section at any supported nesting depth SHALL visit each empty hard-break row in ordinary or heading titles and body rows before reaching neighboring text. With equal effective typography, each text and empty position SHALL report the same font/size and native painted caret height within1 device pixel, including explicit typography and zoom. Leading and trailing empty rows SHALL follow the same rule. Correcting caret display SHALL preserve line spacing and visible text geometry. Movement SHALL not change canonical content, styles, disclosure, graph revision or history. Intentionally different row styles SHALL remain independent.

#### Scenario: RNS02 Traverse nested title and body blanks
- **GIVEN** expanded sections at depths1,2,3 with one or several empty lines in titles and bodies
- **WHEN** the user moves vertically in both directions
- **THEN** every empty row SHALL receive the caret once per arrow event and font/size/painted caret SHALL remain consistent within that row
- **AND** canonical document and authoritative snapshot SHALL be unchanged

#### Scenario: RNS03 Edit and persist the reached nested row
- **GIVEN** a nested title or body empty row reached with ArrowUp
- **WHEN** the user types, saves, reloads or restarts the desktop host and undoes the edit
- **THEN** insertion SHALL be at that exact row, saved nesting/styles SHALL survive reopening and undo SHALL restore the preceding complete document

#### Scenario: RNS04 Local disclosure and independent styles
- **GIVEN** parent and child sections with independently styled titles and bodies
- **WHEN** the child is toggled twice, the parent is toggled twice and a child row is formatted
- **THEN** disclosure alone SHALL leave graph state unchanged, hidden caret focus SHALL move to the owning control and formatting SHALL affect only the current child row
