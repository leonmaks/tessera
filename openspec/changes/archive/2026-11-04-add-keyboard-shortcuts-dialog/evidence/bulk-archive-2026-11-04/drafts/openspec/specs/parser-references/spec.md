# Parser and References Specification

## Purpose

Define Logseq-compatible Markdown/Org semantic parsing and graph references.

## Requirements

### Requirement: Parsing produces semantic inline nodes
Parser output SHALL distinguish plain text, page refs, block refs, tags, links, code, embeds, macros and temporal tokens where supported.

#### Scenario: Page reference
- **WHEN** `Discuss [[Architecture]]` is parsed
- **THEN** `[[Architecture]]` SHALL be represented as a page-reference node

### Requirement: Code content does not create semantic references
Reference-looking text inside code spans/fences SHALL remain code unless upstream behavior explicitly says otherwise.

#### Scenario: Reference-looking code span
- **WHEN** `` `[[Not a page]]` `` is parsed
- **THEN** no page reference SHALL be materialized

### Requirement: Block references resolve by UUID
`((uuid))` references SHALL target durable block UUID identity.

#### Scenario: Referenced block moves
- **GIVEN** block A references block B by UUID
- **WHEN** B moves to another page
- **THEN** A SHALL still resolve to B

### Requirement: Backlinks use semantic relationships
Linked references SHALL be derived from parsed/materialized relationships, not text substring search.

#### Scenario: Code does not create backlink
- **GIVEN** page Architecture exists
- **AND** block B contains a code span `[[Architecture]]`
- **THEN** B SHALL NOT appear as a linked reference solely because of that code span

### Requirement: Markdown and Org form equivalent nested block documents
The parser SHALL produce ordered nested block documents from Markdown list indentation and Org headline depth. Fenced code SHALL remain one code-bearing block and SHALL NOT be interpreted as nested syntax.

#### Scenario: Nested Markdown blocks
- **WHEN** Markdown contains `- A` followed by an indented `- B`
- **THEN** the document SHALL contain A with B as its child

#### Scenario: Org heading blocks
- **WHEN** Org contains `* A` followed by `** B`
- **THEN** the document SHALL contain A with B as its child

### Requirement: Reference extraction is AST-based and deterministic
Reference extraction SHALL derive page, block, tag, embed and link targets from semantic inline nodes, ignore code nodes, and return an immutable canonical ordering.

#### Scenario: Mixed inline references
- **WHEN** a block contains a page reference, tag, block reference and code span with a page-looking literal
- **THEN** extraction SHALL include the first three semantic targets
- **AND** extraction SHALL exclude the code literal

### Requirement: Aliases and namespaces have stable page keys
Page references and tags SHALL preserve their displayed title, derive a canonical case-folded key, and expose namespace components split by `/`. Alias lookup SHALL return the canonical target without text-substring matching.

#### Scenario: Namespaced alias
- **GIVEN** page `Project/Architecture` has alias `System Design`
- **WHEN** `[[System Design]]` is resolved
- **THEN** it SHALL resolve to `Project/Architecture`
- **AND** its namespace components SHALL be `Project`, `Architecture`

### Requirement: Backlink projections are immutable semantic snapshots
Given parsed source blocks, backlink projection SHALL return the source block UUIDs that semantically target a page or block in deterministic UUID order. References inside code SHALL not produce backlinks.

#### Scenario: Ordered backlinks
- **GIVEN** two source blocks with UUIDs U2 and U1 both reference page Architecture
- **WHEN** backlinks for Architecture are requested
- **THEN** the result SHALL be U1 followed by U2

### Requirement: Inner list markers and code fences stay block content
List markers and code fences inside a rich block SHALL remain block content and
SHALL NOT materialize as separate graph blocks or emit graph references from
inside a fence.

#### Scenario: Inner list marker is not a graph block
- **GIVEN** a rich block whose content contains a Markdown list marker
- **WHEN** the block is saved
- **THEN** no separate graph block SHALL be created for the list items

#### Scenario: Code fence emits no reference
- **GIVEN** a rich block containing a code fence with a reference-looking literal
- **WHEN** references are extracted
- **THEN** the literal SHALL NOT produce a graph reference

### Requirement: Rich documents derive references from non-code semantic runs
For a stored rich document the authoritative outliner SHALL derive references from its document structure, excluding inline code marks and code-block contents before parsing non-code text with the existing semantic parser. Adjacent non-code marked text SHALL remain one text run; references SHALL NOT be manufactured across code or structural boundaries. Rich hyperlink marks SHALL contribute their validated URL as link references and SHALL NOT interpret their display label as page-reference syntax. Canonical content, text projection, identity, operation atomicity and history SHALL remain unchanged. Plain legacy content without a rich document SHALL retain its existing parser behavior. The first-stage repair SHALL not scan or rewrite the user's existing graph or backfill old derived reference facts.

#### Scenario: RP07 Code stays literal and real rich references remain
- **GIVEN** rich inline/code-block text containing reference-looking page, block and tag syntax beside genuine non-code references and a rich hyperlink
- **WHEN** that document is saved through a semantic content command
- **THEN** only genuine non-code references and the hyperlink URL SHALL be materialized, deterministically deduplicated
- **AND** plain text, UUIDs, children, one-operation atomicity and undo SHALL retain their contracts
