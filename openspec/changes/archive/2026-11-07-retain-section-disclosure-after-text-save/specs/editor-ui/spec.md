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

#### Scenario: RST09 Restore local disclosure after a nested text save and restart
- **GIVEN** an open parent, an open nested section and a closed nested sibling, with a draft that contains an empty paragraph
- **WHEN** the user edits the open nested body, saves by confirmation or autosave and restarts the application
- **THEN** the saved text and all three local states SHALL be restored
- **AND** the exact disclosure key SHALL match the validated saved document, including canonical empty paragraph defaults
- **AND** the saved section open attributes and unrelated graph content SHALL remain unchanged.
