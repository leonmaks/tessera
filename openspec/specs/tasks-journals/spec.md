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

### Requirement: Journal day titles are auto-generated from the canonical date
Opening a journal day SHALL auto-generate that day's page title from the canonical journal date: the stored
title SHALL be the canonical `YYYY-MM-DD` form, and the presented title SHALL be derived from that date and the
persisted journal date display format. The day title SHALL NOT be user-editable: the editor SHALL NOT offer an
editable title control for a journal day page, and a semantic rename of a journal day page SHALL be rejected
without changing the graph. Journal identity SHALL continue to be resolved by canonical date, so presentation
remains independent of identity and of the locale of the host.

A journal page for date D whose stored title is not the canonical ISO form of D (created before this contract)
SHALL keep its identity and UUID, and the first opening of that day SHALL repair the stored title to the
canonical ISO form as part of the same semantic journal-open operation.

#### Scenario: Opening a journal day names it in ISO form
- **GIVEN** no journal page exists for date D
- **WHEN** the user opens the journal page for D
- **THEN** the created page's stored title SHALL be the canonical `YYYY-MM-DD` ISO form of D
- **AND** the presented title SHALL be the presentation of D in the configured display format
- **AND** when the display format has never been changed, the presented title SHALL equal the stored ISO title

#### Scenario: Existing journal page keeps its identity
- **GIVEN** a journal page for date D was created earlier and its stored title is not the canonical ISO form of D
- **WHEN** the user opens the journal page for D
- **THEN** the existing page SHALL be opened with the same page node rather than creating a second page for D
- **AND** the stored title SHALL become the canonical ISO form of D through the same journal-open operation
- **AND** the presented title SHALL follow the configured display format

#### Scenario: Day title offers no editing surface
- **GIVEN** a journal day page is open
- **WHEN** the page header is rendered
- **THEN** it SHALL NOT be an editable control
- **AND** no user edit or rename intention SHALL alter the stored day title

### Requirement: Journal date display format is a persisted preference
The application SHALL provide a journal date display format setting whose default value is the canonical
`YYYY-MM-DD` format. Changing the setting SHALL re-render the titles of all journal day pages, including days
opened before the setting existed, without any graph mutation, and SHALL persist across application restarts.
Changing the display format SHALL NOT change journal identity, stored titles, or exported content.

#### Scenario: Changing the format restyles the whole history
- **GIVEN** journal pages exist for several dates, some created before this feature
- **WHEN** the user selects a different journal date display format
- **THEN** every journal day title on screen SHALL immediately render the day's date in the selected format
- **AND** no graph transaction SHALL be issued for the re-render

#### Scenario: Format survives restart
- **GIVEN** the user selected a non-default journal date display format
- **WHEN** the application restarts
- **THEN** journal day titles SHALL still render in the selected format

#### Scenario: Identity is unaffected by presentation changes
- **GIVEN** a journal exists for canonical date D under some display format
- **WHEN** the display format changes and date D is opened again
- **THEN** the same journal page node SHALL resolve for D
