## ADDED Requirements

### Requirement: Vertical rich-editor navigation visits empty hard-break rows
Within a supported paragraph, heading or section title, plain ArrowUp and ArrowDown SHALL move through each empty visual row produced by consecutive hardBreak, one row per key event in both directions. Wrapped text SHALL retain normal browser vertical movement. Leading and trailing empty rows SHALL remain reachable. Repeated plain arrow events SHALL follow the same rule.

#### Scenario: RVN01 Move upward through empty rows
- **GIVEN** one or several empty hard-break rows above the first visual line of text
- **WHEN** ArrowUp is pressed repeatedly
- **THEN** each empty row SHALL receive the caret before the previous text row

#### Scenario: RVN02 Move downward through empty rows
- **GIVEN** one or several empty hard-break rows below a wrapped text row
- **WHEN** ArrowDown is pressed repeatedly
- **THEN** each empty row SHALL receive the caret before the following text row

#### Scenario: RVN03 Reach leading and trailing empty rows
- **GIVEN** a supported text row begins or ends with consecutive hardBreak
- **WHEN** the caret moves vertically toward those empty rows
- **THEN** they SHALL be visited individually without escaping the editing block

### Requirement: Vertical navigation preserves typography and graph content
Vertical movement alone SHALL leave canonical text, breaks, marks, section state, graph identities, revision and history unchanged. The current font and size SHALL remain accurate and the native caret height SHALL stay consistent with equal effective typography, including custom size and zoom. Typing on an empty row reached by ArrowUp SHALL insert exactly there through the existing semantic save/undo path.

#### Scenario: RVN04 Inspect unchanged typography on an empty row
- **GIVEN** equal font and size on text and the adjacent empty row
- **WHEN** the caret moves between them using vertical arrows
- **THEN** the menu SHALL report the same effective font/size and native painted caret height SHALL differ by at most1 device pixel

#### Scenario: RVN05 Navigate without saving
- **GIVEN** a saved rich document and an authoritative snapshot
- **WHEN** the user traverses the empty rows in both directions
- **THEN** the full snapshot, document and revision SHALL be unchanged

#### Scenario: RVN06 Type on the reached empty row
- **GIVEN** ArrowUp reached an empty row between existing breaks
- **WHEN** a character is typed, saved and undone
- **THEN** only that insertion SHALL be saved and undo SHALL restore the preceding document and identity

### Requirement: Empty-row arrow repair retains existing key ownership
The repair SHALL apply only to plain vertical arrows in supported editable text contexts with empty hard-break rows. Modifier shortcuts, Shift selection, composition, read-only editors, noncollapsed selections, tables/lists/opaque contexts and textblock boundary navigation SHALL retain their existing handlers. It SHALL not prevent the browser default movement, manufacture text/graph transactions or replace native caret drawing.

#### Scenario: RVN07 Retain modifiers and unsupported contexts
- **GIVEN** a modifier/composition/selection/control or unsupported editor context
- **WHEN** its navigation event is delivered
- **THEN** the empty-row repair SHALL decline ownership and leave existing behavior intact

#### Scenario: RVN08 Retain textblock boundaries
- **GIVEN** a caret at a visual textblock boundary or a row without empty hard-break lines
- **WHEN** a vertical arrow is pressed
- **THEN** existing native/editor boundary behavior SHALL remain responsible and content SHALL stay unchanged
