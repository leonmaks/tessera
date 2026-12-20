## ADDED Requirements

### Requirement: Tessera rich table interchange preserves supported cell semantics
The Tessera rich table interchange profile SHALL preserve dimensions, cell ordering, top/left header roles, paragraphs, hard breaks, supported inline marks/links, headings and bulleted/numbered list structure across export and reimport. It SHALL use GFM pipe syntax only for a rectangular single-paragraph single-line table with a top header, no left header/spans and representable inline content, and with no explicit widths, typography or other attributes that GFM cannot represent; otherwise it SHALL use an allow-listed HTML table fragment. Pipe and backslash characters SHALL be escaped correctly. Widths and supported typography SHALL survive the Tessera HTML interchange form. Empty 1 by 1 and multi-cell tables SHALL remain tables. The existing public rich-document Markdown export SHALL delegate table serialization to the same rich table profile so newly authored list or heading contents are never silently discarded. The profile SHALL be explicitly identified as Tessera rich interoperability, not the legacy Logseq file-graph profile or a lossless graph backup. Unsupported legacy/opaque semantics SHALL produce an explicit loss report before export, without mutating the source. Legacy Logseq Markdown/Org profiles SHALL retain their contracts. Imported markup SHALL pass semantic parsing, allow-list sanitization and existing graph command validation; regex-only parsing SHALL not be used.

#### Scenario: RBT25 Round-trip a simple table
- **GIVEN** a representable simple top-header table containing pipes and backslashes
- **WHEN** it is exported and reimported through the Tessera rich profile
- **THEN** dimensions, text and header roles SHALL be semantically equal

#### Scenario: RBT26 Round-trip a rich matrix
- **GIVEN** a matrix contains paragraphs, breaks, lists, headings, safe links, widths and supported typography
- **WHEN** it is exported as a Tessera HTML fragment and reimported
- **THEN** its supported semantics SHALL be equal without flattening cell content or headers

#### Scenario: RBT27 Retain an empty table and report unsupported semantics
- **GIVEN** an empty valid table or a legacy table with unsupported opaque semantics
- **WHEN** rich export is requested
- **THEN** the empty table SHALL round-trip and unsupported semantics SHALL be reported before a lossy export is accepted
- **AND** the source document and legacy profile fixtures SHALL remain unchanged

#### Scenario: RBT30 Round-trip a resized simple table
- **GIVEN** an otherwise GFM-compatible table has an explicit resized column width
- **WHEN** it is exported and reimported through the Tessera rich profile
- **THEN** HTML SHALL be selected and the width and supported table semantics SHALL remain equal

#### Scenario: RBT31 Retain lists through the existing public document export
- **GIVEN** a document contains a table with native bulleted and numbered lists and headings
- **WHEN** the existing public document-to-Markdown entry point is invoked
- **THEN** its table fragment SHALL use the shared rich table serializer and preserve the supported list/heading semantics on reimport
