## MODIFIED Requirements

### Requirement: Rich section disclosure is a local presentation action

The user SHALL be able to expand/collapse a section in reading and editing using a labelled control separate from its editable title. Disclosure SHALL NOT change canonical content, graph revision, updatedAt, save queue or undo history. For a fresh mount of an existing section, an explicit saved boolean open value SHALL seed initial visibility; absent open SHALL mean closed. A newly inserted section SHALL open locally. Toggling SHALL NOT rewrite any saved open value. On entry to editing from the same block’s reading surface, the editor SHALL seed disclosure from the current reading state for each supported section, including nested sections. On exit from editing to reading of the same block and document, the reader SHALL seed disclosure from the editor’s current local state for each supported section, including nested sections. Fresh mounts SHALL restore matching local profile disclosure for the same graph, block and canonical document, including nested sections. Without a matching local preference or handoff, saved defaults SHALL apply.

#### Scenario: RES01-05 Toggle without graph mutation
- **GIVEN** a saved section in reading or editing and its current canonical bytes, revision and history
- **WHEN** its disclosure control is activated twice
- **THEN** the body SHALL hide then reappear with those bytes, revision and history unchanged
- **AND** editing SHALL not be entered merely by expanding a section in reading mode

#### Scenario: RES01-06 Honour legacy initial state
- **GIVEN** sections saved with open true, open false and no open value
- **WHEN** each section receives a fresh mount without a matching local preference
- **THEN** their initial body visibility SHALL respectively be expanded, collapsed and collapsed
- **AND** no save intention SHALL be emitted by mounting

#### Scenario: RST01 Transfer mixed local disclosure into editing
- **GIVEN** a reading block with a saved-closed parent and a saved-open nested section
- **WHEN** the user expands the parent, collapses the child and enters editing by pointer or keyboard
- **THEN** the parent SHALL stay expanded and the child SHALL stay collapsed
- **AND** canonical bytes and graph revision SHALL remain unchanged.

#### Scenario: RST04 Transfer local disclosure into reading on exit
- **GIVEN** a block whose saved parent is closed and whose saved nested section is open
- **WHEN** the user opens the parent, closes the child in editing and leaves by confirming or focusing another block
- **THEN** the reading parent SHALL be open and the child SHALL be closed
- **AND** the same local state SHALL seed the next editing pass without a graph write.

#### Scenario: RST05 Disclosure remains local while saving content edits
- **GIVEN** a block with a local editor disclosure change and an actual text edit
- **WHEN** the user confirms and the updated document is shown in reading
- **THEN** the reading disclosure SHALL match the editor’s local state for that document
- **AND** the saved open attributes SHALL remain unchanged.

#### Scenario: RST06 Restore independent disclosure after restart
- **GIVEN** a parent and nested sections with locally changed disclosure in reading or editing
- **WHEN** the application is restarted in the same profile
- **THEN** the matching block SHALL restore each local state including explicit closed values
- **AND** the canonical document and graph revision SHALL remain unchanged by disclosure.

#### Scenario: RST07 Ignore a preference for a different document
- **GIVEN** a stored local preference and a block whose document is then replaced
- **WHEN** the replaced document is rendered in the existing reader or opened after restart without a matching preference
- **THEN** the replacement sections SHALL use their own saved defaults.

### Requirement: Rich section icons and text share one disclosure gutter

In reading and editing, a collapsed rich section SHALL show the supplied circle-plus SVG geometry. An expanded section SHALL show circle-minus and SHALL draw one vertical guide below the icon, centered on its horizontal midpoint. A collapsed section SHALL draw no guide. Both decorative glyphs SHALL occupy 12 by 12 CSS px with a rendered 1 CSS px stroke, using the existing keyboard disclosure control. In reading, the 12 CSS px icon SHALL be the pointer disclosure target and display the pointer cursor. The rest of the title row SHALL display the text cursor and activate normal block editing on primary pointer input. In editing the existing larger disclosure target SHALL remain available. The vertical guide SHALL retain its 1 CSS px width. At each supported nesting level, the title and body SHALL start at the same horizontal text inset, before any explicit alignment of text. Disclosure icons SHALL remain decorative parts of the existing mouse and keyboard controls and SHALL NOT enter editable text.

#### Scenario: RSD01 Match the icon and line to local disclosure
- **GIVEN** a collapsed rich section in reading or editing
- **WHEN** the user expands it and collapses it again
- **THEN** the icon SHALL change from circle-plus to circle-minus and back
- **AND** the guide SHALL be present only while open and share the icon center axis
- **AND** the canonical graph snapshot SHALL remain unchanged

#### Scenario: RSD02 Align title and body at each depth
- **GIVEN** an ordinary section containing a nested section with a Heading 2 title
- **WHEN** both sections are expanded
- **THEN** the title and the body text in each section SHALL have the same horizontal origin
- **AND** changing the child disclosure SHALL leave the parent guide and icon intact

#### Scenario: RSD03 Preserve section formatting when entering the editor
- **GIVEN** expanded sections in a block with an ordinary title and a nested Heading 2 title
- **WHEN** clicking the block opens its editor
- **THEN** sections in the same disclosure state SHALL retain their text positions, font family, font size, line spacing, icon position and guide geometry

#### Scenario: RST02 Preserve blank line boxes on entry to editing
- **GIVEN** paragraphs before and inside expanded sections containing terminal hard breaks or empty rows, followed by a nested Heading 2 section
- **WHEN** the user enters editing
- **THEN** blank rows, subsequent section positions and section heights SHALL match the reading surface
- **AND** a decorative line end SHALL add no logical caret offset.

#### Scenario: RST03 Render compact glyphs at every section depth
- **GIVEN** an ordinary section and a nested section in reading or editing
- **WHEN** the sections are expanded or collapsed
- **THEN** the circle-minus and circle-plus glyphs SHALL render at the specified dimensions and stroke
- **AND** the guide SHALL remain centered and retain its width when shown.

#### Scenario: RST08 Split the reading icon and title actions
- **GIVEN** ordinary and nested section titles in reading
- **WHEN** the user clicks directly on an icon
- **THEN** its section SHALL toggle and stay in reading
- **AND** an unmodified primary click on title text, including linked text, SHALL enter editing without toggling that section
- **AND** linked text SHALL retain modified-pointer and keyboard link activation
- **AND** the native named disclosure control SHALL remain keyboard operable.
