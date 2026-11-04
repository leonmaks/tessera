## ADDED Requirements

### Requirement: Rich documents derive references from non-code semantic runs
For a stored rich document the authoritative outliner SHALL derive references from its document structure, excluding inline code marks and code-block contents before parsing non-code text with the existing semantic parser. Adjacent non-code marked text SHALL remain one text run; references SHALL NOT be manufactured across code or structural boundaries. Rich hyperlink marks SHALL contribute their validated URL as link references and SHALL NOT interpret their display label as page-reference syntax. Canonical content, text projection, identity, operation atomicity and history SHALL remain unchanged. Plain legacy content without a rich document SHALL retain its existing parser behavior. The first-stage repair SHALL not scan or rewrite the user's existing graph or backfill old derived reference facts.

#### Scenario: RP07 Code stays literal and real rich references remain
- **GIVEN** rich inline/code-block text containing reference-looking page, block and tag syntax beside genuine non-code references and a rich hyperlink
- **WHEN** that document is saved through a semantic content command
- **THEN** only genuine non-code references and the hyperlink URL SHALL be materialized, deterministically deduplicated
- **AND** plain text, UUIDs, children, one-operation atomicity and undo SHALL retain their contracts
