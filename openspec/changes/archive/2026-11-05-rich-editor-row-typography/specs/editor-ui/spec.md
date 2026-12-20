## ADDED Requirements

### Requirement: Block menu exposes effective row typography
The existing block editing menu SHALL contain labelled Font and Font size controls for the current supported paragraph, heading or section title. The default SHALL remain locally bundled Inter14px; explicit heading and legacy font styles SHALL be represented consistently in reading/editing. Cursor movement and inspection SHALL show effective insertion typography without graph/draft/history changes. Soft wraps and hardBreak SHALL not create a new formatting target. Same-row mixed selections SHALL be identified as mixed rather than reported as a false uniform value.

#### Scenario: RTY01 Inspect current values
- **GIVEN** unformatted text, an empty hard-break line and independently styled sections
- **WHEN** the caret moves between them and the menu is inspected
- **THEN** its fields SHALL show the effective font and CSS pixel size for each target without a content mutation

#### Scenario: RTY02 Inspect mixed inline typography
- **GIVEN** a same-row selection includes different canonical font marks
- **WHEN** the typography fields are inspected
- **THEN** differing properties SHALL be reported as mixed and existing marks SHALL remain intact

### Requirement: Typography actions affect one logical row
A valid typography action SHALL apply only the requested font property to the current logical row, including empty paragraphs/titles. The corresponding inline font overrides in that row SHALL be normalized, preserving other font properties, marks, links, text, breaks, neighboring rows and section disclosure. Font changes SHALL not alter heading semantic level. Selecting a heading style SHALL restore its standard size for that row while retaining its family.

#### Scenario: RTY03 Set independent row typography
- **GIVEN** two sections and a body row with different typography
- **WHEN** the current row's family or size is changed
- **THEN** only that property of that row SHALL change and its text/selection/other formatting SHALL remain

#### Scenario: RTY04 Resize a semantic heading
- **GIVEN** a heading has semantic level H2
- **WHEN** its font size becomes16px and the document is saved/reopened
- **THEN** it SHALL remain an H2 rendered at16px in reading/editing
- **AND** choosing H2 explicitly again SHALL restore its standard size without changing siblings

#### Scenario: RTY05 Configure an empty title
- **GIVEN** an empty section title
- **WHEN** its font and size are changed and it is saved/reopened
- **THEN** its typography SHALL persist without placeholder text becoming content

### Requirement: Typography controls preserve safe editing continuity
Typography actions SHALL use the same live block/pass and mapped row selection contract as heading formatting. Invalid multirow/opaque/read-only/destroyed/foreign/stale/deleted targets SHALL be unavailable and never fall back to another row. Size input SHALL accept only integer1…512 CSS px, apply once on Enter or valid blur, cancel on Escape, and visibly reject invalid input without mutation. Enter confirmation SHALL restore the original text selection; keyboard traversal SHALL remain usable. Save acknowledgements SHALL not remount or reset a newer caret.

#### Scenario: RTY06 Reject invalid values and targets
- **GIVEN** an invalid size or invalid/stale editing target
- **WHEN** typography application is attempted
- **THEN** no document/history/graph mutation SHALL occur and a reason SHALL be available

#### Scenario: RTY07 Confirm or cancel menu input
- **GIVEN** a caret or reversed selection within one row
- **WHEN** the user confirms valid size input, cancels with Escape or traverses controls
- **THEN** only confirmed input SHALL apply once and the intended selection/editing pass SHALL be retained

### Requirement: Empty hard-break caret matches effective typography
With equal effective font and size, the native caret SHALL have consistent painted height on text and the immediately following empty hard-break line. Fixing this display defect SHALL preserve line spacing, document bytes, selection mapping and typing behavior. Service DOM elements SHALL not become canonical content.

#### Scenario: RTY08 Navigate into the empty line
- **GIVEN** long unformatted text followed by two hardBreak and further text in one paragraph
- **WHEN** the caret moves to the first empty line and text is typed
- **THEN** typography SHALL remain Inter14px, painted caret height SHALL match within1 device px, and the text SHALL appear between the existing breaks
- **AND** navigation and the display fix alone SHALL create no save/history operation

### Requirement: Typography persists through existing semantic commands
Typography SHALL persist losslessly through JSON save/reload/restart, with the worker remaining the sole graph authority. Each effective pending content batch SHALL commit atomically with one operationId/revision/publication. Uniform repeated values SHALL be no-ops. Undo SHALL restore preceding content at the existing editor/shared-history stage. Rejected/stale saves SHALL preserve complete recoverable styled input and existing Retry semantics.

#### Scenario: RTY09 Save repeat and undo
- **GIVEN** one effective row typography edit and a subscribed block
- **WHEN** it is saved, the same uniform value is reapplied and undo is executed
- **THEN** the effective batch alone SHALL commit/publish once and undo SHALL restore the original document/identity

#### Scenario: RTY10 Reopen or recover a styled draft
- **GIVEN** independently styled title/body rows
- **WHEN** save succeeds and the host restarts or a save is rejected/stale
- **THEN** accepted typography SHALL reopen unchanged and rejected input SHALL remain recoverable without overwriting foreign content

### Requirement: Typography codec additions preserve existing contracts
The additive font-size override and section title typography SHALL not change existing heading-size-to-level interpretation, plain-text/reference meaning, graph identity or old valid documents. New invalid overrides SHALL be rejected atomically; mounting legacy content SHALL not rewrite it. Existing canonical font marks SHALL remain readable and retained through editing.

#### Scenario: RTY11 Preserve legacy and reject invalid overrides
- **GIVEN** valid legacy font data or a supplied invalid typography override
- **WHEN** the document is edited unchanged or submitted to save
- **THEN** valid data SHALL round-trip without loss and invalid input SHALL be rejected before graph mutation

#### Scenario: RTY12 Fit typography controls in narrow editors
- **GIVEN** the block menu is open in a narrow journal/page/event editor
- **WHEN** fonts, sizes and heading controls are used with pointer/keyboard
- **THEN** controls SHALL remain readable/reachable without covering text, clipping content or duplicating the toolbar
