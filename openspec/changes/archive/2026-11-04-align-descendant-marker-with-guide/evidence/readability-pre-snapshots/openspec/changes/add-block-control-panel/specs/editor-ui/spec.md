## ADDED Requirements

### Requirement: Journal basic blocks have a bottom control panel
Every canonical journal basic block SHALL show a20px-high noneditable panel below its text in reading and editing. Its right side SHALL display Создан: YY.MM.DD HH:mm and Изменен: YY.MM.DD HH:mm in local24-hour time, font10px and the same gray as the document Журнал breadcrumb. Dates SHALL come from committed block metadata; absent legacy values SHALL show —. The panel SHALL not add a text focus stop, alter the document or advance graph revision.

#### Scenario: Metadata at every text height and level
- **GIVEN** short, long, multiline and nested blocks on2026-10-14
- **WHEN** they are read, edited, resized, collapsed or shown with the editor menu
- **THEN** each panel SHALL remain20px below its text with timestamps on the right
- **AND** chosen text height, caret, content indicator, editor identity and autosave SHALL retain their contracts

### Requirement: Descendant control belongs to the footer left side
Only blocks with children SHALL show the same descendant triangle in the panel's left side, pointing down when hidden and up when revealed. Pointer/Enter/Space activation SHALL toggle descendants without graph mutations. Text SHALL span the block width without the former parent-only marker column. This operator decision supersedes the previous descendant-in-content-row placement only.

#### Scenario: Parent and leaf controls
- **GIVEN** a journal parent, child and leaf in reading or editing
- **WHEN** the footer triangle toggles descendants with pointer or keyboard
- **THEN** the triangle SHALL stay inside the left of its panel and dates SHALL remain on its right
- **AND** leaves SHALL have no descendant triangle while retaining the same20px panel and metadata
