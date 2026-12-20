## ADDED Requirements

### Requirement: Automatic journal rows use a 31 px vertical step
Plain automatic one-line journal notes, meetings and tasks SHALL occupy a 31 CSS px vertical step at every depth in reading and editing without the formatting toolbar. The line height SHALL remain 24 CSS px and each nested level SHALL move 31 CSS px to the right. Fixed height preferences and natural expansion for multiline editing SHALL remain independent.

#### Scenario: Consistent spacing between one-line siblings
- **GIVEN** plain one-line notes, meetings and tasks at the root and a nested level
- **WHEN** they are read and edited at the default zoom
- **THEN** the starts of neighboring rows in each group SHALL be 31 CSS px apart and the text SHALL retain its line height and relative indentation

### Requirement: Journal block text matches the measured Logseq typography
The default text of canonical journal-day notes, meetings and tasks SHALL use bundled Inter at 16 CSS px and a 24 CSS px line height in both reading and editing, including the individual block tab. This supersedes the earlier 14 px journal block default. Explicit rich-text formatting and typography outside these block surfaces SHALL retain their scope.

#### Scenario: Consistent default typography across block kinds and editing modes
- **GIVEN** a journal day containing plain Cyrillic text in a note, meeting and task
- **WHEN** each block is read, edited and reopened in an individual tab
- **THEN** its default text SHALL use packaged Inter at 16 CSS px and 24 CSS px line height
- **AND** opening and leaving editing without changes SHALL leave the graph revision unchanged

#### Scenario: Effective size in the formatting menu
- **GIVEN** the caret is in ordinary text with the inherited journal size
- **THEN** the formatting menu SHALL report 16 px
- **WHEN** the user applies 14 px and then restores 16 px
- **THEN** the first action SHALL apply a size override and the second SHALL remove it

### Requirement: Journal caret outline supersedes the Unit Card and radial hover
Canonical day notes, meetings and tasks SHALL replace earlier journal gutter, marker, brush, panel and footer placement rules with first-line bullets, hover-only parent disclosure and neutral vertical guides. No block footer or radial fill SHALL render. Own height, text editing, resize, keyboard access and ordinary pages SHALL remain independent.

The visible journal dot SHALL measure 6 CSS px at rest and 7.2 CSS px on hover. Its centered halo SHALL measure 14 CSS px. The 16 CSS px hit area, the 2 CSS px solid #eceae8 neutral guides and the caret-path geometry SHALL remain as before.

#### Scenario: Logseq bullet dimensions with aligned guides
- **GIVEN** a journal parent and a nested leaf
- **WHEN** each bullet is viewed at rest and then hovered
- **THEN** its dot measures 6 CSS px at rest and 7.2 CSS px on hover inside a 14 CSS px painted halo
- **AND** the parent's bullet center stays aligned to the child's existing 2 CSS px neutral guide

#### Scenario: Parent and leaf interaction
- **GIVEN** a nested day with a multiline parent and leaf
- **WHEN** hovering either row then its dot
- **THEN** the dot gains a light halo and enlarges, only the parent shows a filled down triangle to its left
- **AND** clicking the triangle hides children, keeps the halo, and turns it right until expanded

#### Scenario: Caret follows hierarchy
- **GIVEN** the caret is in a nested entry
- **WHEN** hovering a sibling or resizing text
- **THEN** a blue rounded path and outlined dots follow only its ancestry across the visible rows
- **AND** clicking a different text moves the path, collapsing clips it at the visible parent and expanding restores it

### Requirement: Journal day and individual editor tabs
The shell SHALL offer distinct closable day tabs labelled YYYY-MM-DD and one editor tab per opened UUID. Pending edits SHALL settle through existing guards. Opening, changing and closing views SHALL NOT independently mutate the graph.

#### Scenario: Inspect one entry
- **GIVEN** a journal day containing siblings and children
- **WHEN** left clicking a bullet
- **THEN** the new tab edits only that UUID with creation and modification times or an em dash where absent
- **AND** returning to the day shows the saved content and reopening reuses the same tab

#### Scenario: Switch dates and close
- **GIVEN** two different days and a block tab
- **WHEN** activating a tab or closing the active tab
- **THEN** the requested or remaining document is reachable without duplicate tabs and failed saves retain the draft

#### Scenario: Restore tabs on launch
- **GIVEN** multiple journal days and block tabs are open with one tab selected
- **WHEN** Tessera is relaunched to its default entry for the same graph
- **THEN** valid tabs appear in their previous order and the active journal tab opens with the correct day or single-block editor
- **AND** closed or missing tabs do not reappear, no graph mutation occurs, and an explicit address takes precedence

### Requirement: Bullet menu owns journal type and actions
The journal bullet SHALL open a context menu on secondary click or keyboard request with Заметка, Встреча and Задача selection and existing actions, meeting times and task dates. This supersedes footer selection, reset and action placement only.

#### Scenario: Change type without opening a new tab
- **GIVEN** a nested note with existing text
- **WHEN** selecting a meeting or task from the bullet menu
- **THEN** its UUID and hierarchy remain unchanged, typed values survive a round trip, and the menu can be dismissed with Escape
- **AND** invalid updates retain the error and the attempted values
