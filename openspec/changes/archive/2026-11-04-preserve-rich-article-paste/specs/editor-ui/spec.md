## ADDED Requirements

### Requirement: Rich article paste preserves internal document structure
Normal paste into a rich block SHALL prefer supplied HTML, otherwise parse Markdown with GFM tables and preserve plain text when no rich syntax is supplied. Explicit plain-text paste SHALL retain literal characters. Supported article content SHALL include paragraphs, headings, bold/italic/strike, inline code, links, bullet/ordered nested lists, quotes, code blocks and rectangular or spanned tables with header cells. A paste SHALL replace the current text selection in the same UUID-addressed graph block, retaining surrounding content, descendants and metadata. Inner article structure SHALL NOT create graph blocks. Unsupported active markup SHALL never execute; safe visible text SHALL remain. Dangerous URLs SHALL not become executable links. Failed parsing or limits SHALL leave source input recoverable and SHALL NOT partially replace content.

#### Scenario: RP01 Paste the reference article
- **GIVEN** the operator article as HTML with two tables, four links and two lists
- **WHEN** it is pasted into one journal note
- **THEN** the first table SHALL have three columns and four rows, the second two columns and ten rows, including their headers
- **AND** all cell text, link targets, bold runs, paragraph boundaries and list items SHALL remain in that same block

#### Scenario: RP02 Markdown and literal paste
- **WHEN** the equivalent Markdown-only article is pasted normally, or Markdown is pasted explicitly as plain text
- **THEN** normal paste SHALL produce the equivalent rich structures and explicit plain paste SHALL retain the literal Markdown

#### Scenario: RP03 Paste is safe and bounded
- **WHEN** HTML includes active elements or unsafe links, or input exceeds one million characters or depth one hundred
- **THEN** active elements and unsafe navigation SHALL not execute, supported text SHALL remain readable, and limit rejection SHALL not change the document

### Requirement: Rich article content survives editable round trips
Rich tables and supported marks SHALL survive draft capture, semantic save, reload, editor reactivation and subsequent cell/text edits. Existing canonical documents and unknown opaque payloads SHALL remain unchanged on untouched activation. One paste SHALL be locally undoable without deleting preexisting content; semantic save/history and failure Retry SHALL remain existing paths. Clean activation SHALL not mutate graph facts. Automatic/fixed heights and full text disclosure SHALL keep their contracts; a wide table SHALL scroll horizontally without overflowing the page. Viewing and editing SHALL share table borders, cell padding, paragraph/list spacing and link appearance; links SHALL open through existing desktop/browser navigation policy, with Ctrl-click while editing and ordinary click while reading.

#### Scenario: RP04 Save reopen and edit a cell
- **WHEN** the reference article is saved, reloaded, reactivated and one table cell is edited
- **THEN** all other cells, headers, links and lists SHALL remain and no validation rejection or extra graph block SHALL occur

#### Scenario: RP05 Identity undo and save failure
- **GIVEN** existing text, children and metadata in a block
- **WHEN** an article replaces a selection, is undone, or its save is rejected and retried
- **THEN** surrounding content and graph identity SHALL remain, undo SHALL restore the selection content and failed saves SHALL retain the rich draft for retry

#### Scenario: RP06 Stable readable article layout
- **WHEN** a rich article switches between reading and editing or is displayed in a narrow/fixed-height block
- **THEN** its supported formatting SHALL retain the same visual vocabulary, the table SHALL have visible cells, and scrolling/disclosure SHALL remain operable
