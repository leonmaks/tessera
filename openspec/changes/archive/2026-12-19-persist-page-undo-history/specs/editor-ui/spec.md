## MODIFIED Requirements

### Requirement: Local editor provides usable page and tree controls
Users SHALL create, rename, search and navigate pages, select and move blocks, collapse/expand descendants, download page Markdown and undo/redo committed editor changes on the same local graph across application restarts. Rename applies to ordinary pages: a journal day page has an auto-generated title and is not a rename target — the editor offers no editable title control for it, and a semantic rename of a journal day page SHALL be rejected by the graph worker without a graph change (see `tasks-journals`). Editor snapshots SHALL identify a journal day page with its canonical date so consumers can render the read-only title without a second authority.

Collapse/expand SHALL remain local interface state and SHALL NOT be written to the authoritative graph or synchronized through graph transactions. This is the explicitly accepted product deviation `TESSERA-LOCAL-COLLAPSE` from DB-Logseq.

#### Scenario: Collapse and expand
- **GIVEN** a block with descendants
- **WHEN** the collapse control is clicked twice
- **THEN** descendants SHALL first hide and then reappear without a graph mutation

#### Scenario: Page navigation
- **GIVEN** two saved pages
- **WHEN** the user selects a page in navigation
- **THEN** its ordered blocks SHALL be displayed and editable

#### Scenario: Renaming a journal day page is rejected
- **GIVEN** an open journal day page
- **WHEN** a rename intention targets that page through the semantic command boundary
- **THEN** the request SHALL be rejected with an actionable reason
- **AND** the stored page title and revision SHALL be unchanged

#### Scenario: Snapshot marks the journal day page
- **GIVEN** an editor snapshot containing a journal day page for canonical date D
- **WHEN** a consumer inspects that page entry
- **THEN** the entry SHALL expose that the page is a journal day with date D
- **AND** a non-journal page entry SHALL carry no journal date

#### Scenario: Undo a restored empty table after full restart
- **GIVEN** a committed empty headerless one-cell table block was deleted and subsequently restored by undo
- **WHEN** the desktop reopens the same graph in a new process and the user presses Ctrl+Z from document-body focus
- **THEN** the restored block SHALL be removed again in one history operation
- **AND** the same page SHALL open without the block after another restart
