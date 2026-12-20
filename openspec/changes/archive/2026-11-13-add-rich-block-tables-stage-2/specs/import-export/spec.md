## ADDED Requirements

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
