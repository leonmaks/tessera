## ADDED Requirements

### Requirement: Journal day pages are addressable by canonical date URLs
Every journal day page SHALL be addressable by a first-party URL that carries its canonical date,
in the form `/journal/YYYY-MM-DD`, and that URL SHALL be exposed as the `href` of the day's
navigation control. Canonical date identity SHALL NOT change: the URL is a presentation-level
address that resolves to the journal page identified by that date, so requesting the day through
its URL SHALL resolve to the same page UUID as the semantic journal-open operation for the same
date. A URL carrying a non-canonical or invalid date SHALL NOT resolve to any journal day.

#### Scenario: Day link exposes its canonical path
- **GIVEN** a journal day page exists for canonical date `2026-10-26`
- **WHEN** the day is offered in journal navigation
- **THEN** its control SHALL be an anchor whose `href` is `/journal/2026-10-26`

#### Scenario: Date URL resolves to the identity owned by the date
- **GIVEN** a journal day for `2026-10-26` opened earlier under UUID U
- **WHEN** the application is opened directly at `/journal/2026-10-26`
- **THEN** the day identified by U SHALL be displayed
- **AND** no additional journal page SHALL be created

#### Scenario: Reload preserves the addressed day
- **GIVEN** the editor is showing `/journal/2026-10-26`
- **WHEN** the document is reloaded at that address
- **THEN** the same journal day SHALL be displayed without an intermediate page

#### Scenario: Invalid date address resolves to no day
- **WHEN** the address carries a date that is not canonical ISO, such as `/journal/2026-1-5`
- **THEN** no journal day SHALL be resolved from it
- **AND** no graph transaction SHALL be produced by visiting that address

### Requirement: The journal feed lists non-empty journal days newest first
A first-party `/journal` listing SHALL show exactly those journal day pages that carry at least one
live block, ordered by descending canonical date. A journal day without blocks SHALL NOT appear in
the listing. The listing SHALL be derived from the immutable editor snapshot and SHALL NOT introduce
a second graph authority, a stored ordering, or a graph write.

#### Scenario: Days with content are listed newest first
- **GIVEN** journal days exist for `2026-10-24`, `2026-10-26` and `2026-10-25`, each with at least one block
- **WHEN** `/journal` is opened
- **THEN** the listing SHALL present `2026-10-26`, then `2026-10-25`, then `2026-10-24`

#### Scenario: Empty day is absent from the feed
- **GIVEN** a journal day for `2026-10-20` that has no blocks
- **WHEN** `/journal` is opened
- **THEN** `2026-10-20` SHALL NOT be listed

#### Scenario: Day becomes listed once it has content
- **GIVEN** `/journal` is open and a newly created day is still empty
- **WHEN** a block is saved on that day
- **THEN** the day SHALL appear in the listing at the position defined by its date

#### Scenario: Feed reading writes nothing
- **GIVEN** any graph state
- **WHEN** `/journal` is opened and scrolled
- **THEN** the graph revision SHALL be unchanged

#### Scenario: Ordinary pages are not part of the journal feed
- **GIVEN** an ordinary page that has blocks
- **WHEN** `/journal` is opened
- **THEN** that page SHALL NOT be listed among journal days

### Requirement: The journal view renders a virtual tree derived from block attachment
The journal view SHALL present blocks as a tree attached to their journal day: root blocks of the
day at the first level and nested blocks as descendants of their parent block, in outliner order.
This tree SHALL be a derived view of existing parent, order and page relationships and SHALL NOT be
materialized as a stored structure, duplicated in storage, or written back to the graph.

#### Scenario: Root blocks attach under their day
- **GIVEN** a journal day with two root blocks
- **WHEN** the day is displayed in the journal view
- **THEN** both blocks SHALL appear as direct children of that day in outliner order

#### Scenario: Nested group stays a group
- **GIVEN** a block with two child blocks inside a journal day
- **WHEN** the day is displayed
- **THEN** the children SHALL appear grouped under their parent block, not promoted to the day level

#### Scenario: Collapsed subtree stays collapsed
- **GIVEN** a journal day whose nested block group is collapsed in this renderer
- **WHEN** the day is rendered
- **THEN** the descendants of that group SHALL stay hidden
- **AND** no graph mutation SHALL result

#### Scenario: Moving a block reattaches it in the view
- **GIVEN** a journal day displayed in the journal view
- **WHEN** a block is moved to another day
- **THEN** the block SHALL disappear from the first day's tree and appear in the target day's tree
- **AND** its UUID SHALL be unchanged

### Requirement: Journal days and ordinary pages occupy separate navigation namespaces
Journal day pages and ordinary pages SHALL be presented as two disjoint navigation namespaces,
distinguished by whether the page carries a canonical journal date. An ordinary page whose title is
textually equal to a canonical date SHALL remain an ordinary page and SHALL NOT appear in any
journal listing, calendar affordance or journal address; a journal day SHALL NOT appear in the
ordinary-page navigator or its counters. Both kinds SHALL keep UUID-based entity identity inside one
graph, and an address of one namespace SHALL NEVER resolve to a page of the other namespace.

#### Scenario: Date-titled ordinary page stays ordinary
- **GIVEN** an ordinary page titled `2026-10-26` and a journal day for `2026-10-26`
- **WHEN** either is displayed
- **THEN** two distinct page entities with distinct UUIDs SHALL be observable
- **AND** the ordinary page SHALL NOT be listed as a journal day

#### Scenario: Ordinary navigator omits journal days
- **GIVEN** journal days and ordinary pages both exist
- **WHEN** the ordinary-page navigator and its counter are displayed
- **THEN** only ordinary pages SHALL be listed and counted

#### Scenario: Journal listings omit ordinary pages
- **GIVEN** journal days and ordinary pages both exist
- **WHEN** the journal feed and calendar are displayed
- **THEN** only journal day pages SHALL be offered

#### Scenario: Namespace addresses do not cross-resolve
- **GIVEN** a journal day for `2026-10-26` with UUID D and an ordinary page with UUID P
- **WHEN** the ordinary-page address form is opened with D
- **THEN** the day's content SHALL NOT be rendered under that address
- **AND** the editor SHALL state that no ordinary page was found and offer the address
  `/journal/2026-10-26` of that day as an explicit link
- **AND** the address bar SHALL NOT be rewritten silently
- **WHEN** a journal date address is opened for a date whose day does not exist
- **THEN** no ordinary page SHALL be displayed in its place

#### Scenario: Page creation cannot cross into the journal namespace
- **GIVEN** a journal day exists for `2026-10-26`
- **WHEN** the user creates a page titled `2026-10-26` from the ordinary-page navigator
- **THEN** no ordinary page with that title SHALL be claimed to exist
- **AND** the ordinary-page navigator and its counter SHALL be unchanged
- **AND** the editor SHALL NOT display the journal day under an ordinary-page address
- **AND** the user SHALL be told that the title is held by the journal day `2026-10-26`

#### Scenario: Renaming an ordinary page cannot capture a journal date identity
- **GIVEN** a journal day exists for `2026-10-26`
- **WHEN** an ordinary page is renamed to the title `2026-10-26`
- **THEN** the ordinary page SHALL keep its own identity
- **AND** requests for the journal day SHALL still resolve to the journal page
