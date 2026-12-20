# Import and Export Specification

## Purpose

Define Markdown/Org compatibility and semantic round trips.

## Requirements

### Requirement: Import materializes semantic graph data
Import SHALL parse hierarchy, references, tags, properties, tasks and supported assets into graph semantics.

#### Scenario: Supported semantic import
- **GIVEN** input containing supported hierarchy, references, tags, properties, tasks and assets
- **WHEN** the input is imported
- **THEN** those supported features SHALL be materialized in graph semantics

### Requirement: Export preserves graph semantics
Export SHALL serialize supported graph semantics using the Logseq-compatible textual representation for the selected profile.

#### Scenario: Node property
- **GIVEN** node property Owner references Alice
- **WHEN** a Logseq-compatible Markdown export is produced
- **THEN** it SHALL use the compatible node-reference representation

### Requirement: Semantic round trip
For supported features, export followed by import SHALL preserve the normalized logical graph.

#### Scenario: Round trip ignores physical ids
- **WHEN** graph A is exported and imported into graph B
- **THEN** normalized semantic state SHALL match
- **AND** differences only in internal transaction/entity ids MAY be ignored

### Requirement: Large/deep input is bounded
Import SHALL protect runtime memory/stack from deeply nested or massive inputs while preserving deterministic failure/reporting.

#### Scenario: Input exceeds supported resource bounds
- **GIVEN** deeply nested or massive input exceeding supported resource bounds
- **WHEN** import is attempted
- **THEN** failure and reporting SHALL be deterministic within the protected memory and stack bounds

### Requirement: Asset references are portable metadata
Import and export SHALL preserve supported asset references as logical metadata without treating asset bytes as inline graph text.

#### Scenario: Markdown asset link
- **GIVEN** a block contains a supported Markdown asset link
- **WHEN** it is imported and exported
- **THEN** its normalized asset reference SHALL be preserved

### Requirement: Resource limits are deterministic
The importer SHALL reject input exceeding configured character or structural-depth limits before returning a partial semantic document.

#### Scenario: Depth limit
- **GIVEN** input deeper than its configured limit
- **WHEN** import runs
- **THEN** it SHALL fail with a deterministic import-limit error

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

### Requirement: Rich table interchange distinguishes complete data from a personal view
The Tessera rich table full-copy and full-export actions SHALL include all canonical rows and columns in the saved order, including filtered and manually hidden items, and SHALL exclude personal filter, hiding and pin settings. Labels SHALL identify complete data. An explicit Copy visible table action SHALL serialize only currently visible rows and columns in their current canonical order as a rectangular HTML/TSV table with supported semantics, and SHALL state that omitted data is excluded. The temporary edited nonmatching row SHALL participate if currently visible. A view with no visible data rows SHALL reject visible-table copy with a reason rather than fabricate data. Existing loss reporting, sanitization, size limits, full rich round-trip and legacy Logseq Markdown/Org contracts SHALL remain unchanged. No export SHALL mutate source data or preferences.

#### Scenario: RTS230 Export complete data from a restricted view
- **GIVEN** filters and manual hiding omit different rows and columns
- **WHEN** full table copy or rich export is requested
- **THEN** all canonical content SHALL be exported in saved order without personal settings and reimport SHALL preserve the complete supported table

#### Scenario: RTS231 Explicitly copy the visible rectangle
- **GIVEN** visible rows and columns are separated by hidden physical coordinates
- **WHEN** Copy visible table is explicitly chosen
- **THEN** an independent rectangular fragment SHALL include exactly visible cells with supported rich semantics and no canonical or preference mutation

#### Scenario: RTS232 Reject empty or unsupported visible export
- **GIVEN** no data rows are visible or the visible fragment cannot be represented losslessly
- **WHEN** visible-table copy is requested
- **THEN** an accessible reason or explicit loss report SHALL be returned before clipboard publication and the original data SHALL remain recoverable

