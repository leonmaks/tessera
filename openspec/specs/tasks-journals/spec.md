# Tasks and Journals Specification

## Purpose

Define DB-graph task-state semantics and canonical journal identity behavior.

## Requirements

### Requirement: Task is graph data, not only text decoration
In DB mode, task status/priority/schedule/deadline SHALL be represented as typed graph semantics.

#### Scenario: Status change
- **GIVEN** task T is Todo
- **WHEN** its status changes to Doing
- **THEN** queries and projections SHALL observe Doing without reparsing Markdown text as the authority

### Requirement: Task cycling is deterministic
The configured task-cycle command SHALL advance through its configured statuses in a deterministic order.

#### Scenario: Cycle task status
- **GIVEN** task T is Todo
- **WHEN** cycle-status command is executed
- **THEN** T SHALL move to the next configured status

### Requirement: Repeating tasks advance atomically
Completing a repeating task SHALL update completion/repeat-related state as one domain operation.

#### Scenario: Daily repeating task
- **GIVEN** task T repeats daily and is scheduled on date D
- **WHEN** T is completed
- **THEN** its next scheduled date SHALL be advanced according to the repeat rule
- **AND** the resulting task status SHALL follow configured repeat semantics

### Requirement: Journal identity is canonical by date
Presentation formatting SHALL NOT change journal identity.

#### Scenario: Date format changes
- **GIVEN** a journal exists for canonical date D
- **WHEN** display date format changes
- **THEN** requests for date D SHALL resolve to the same journal node

### Requirement: Journal lookup is idempotent
Requesting a journal for the same canonical ISO date SHALL return the same UUID regardless of display format or repeated requests.

#### Scenario: Repeated daily lookup
- **WHEN** a journal for `2026-09-14` is requested twice
- **THEN** both results SHALL identify the same journal UUID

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
