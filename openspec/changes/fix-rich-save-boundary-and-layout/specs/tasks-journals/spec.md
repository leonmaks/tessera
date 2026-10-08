# Spec Delta

## ADDED Requirements

### Requirement: Journal day page title uses the canonical ISO date
Opening a journal day SHALL present that day's page title as the canonical `YYYY-MM-DD` date. Journal
identity SHALL continue to be resolved by canonical date, so presentation remains independent of
identity and of the locale of the host.

#### Scenario: Opening a journal day names it in ISO form
- **GIVEN** an application whose locale formats long dates differently from `YYYY-MM-DD`
- **WHEN** the user opens the journal page for date D
- **THEN** the page title SHALL be the ISO form of D
- **AND** opening the journal page for D a second time SHALL resolve to the same page node

#### Scenario: Existing journal page keeps its identity
- **GIVEN** a journal page for date D created earlier with a different display title
- **WHEN** the user opens the journal page for D again
- **THEN** the existing page SHALL be opened unchanged rather than creating a second page for D
