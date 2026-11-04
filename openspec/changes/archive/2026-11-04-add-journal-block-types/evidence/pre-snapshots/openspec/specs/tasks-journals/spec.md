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

### Requirement: The journal calendar marks the open journal day
The journal calendar SHALL mark the day whose journal page is currently open, so that the visible page and the
calendar agree about which date the user is looking at. The mark SHALL follow the open page rather than the
wall clock, SHALL be exposed as an accessible current-date marker, and SHALL remain distinct from the mark of
the real calendar day. When the open journal day belongs to another month, the calendar SHALL display that
month so the mark stays visible; manual month navigation SHALL stay free until another journal day is opened.
Marking and month following are presentation only and SHALL NOT issue a graph transaction. This requirement
constrains marking and month following only: a transaction caused by leaving an emptied day belongs to the
day-removal requirement below and is not attributed to marking.

#### Scenario: Open journal day carries the active mark
- **GIVEN** the journal page for canonical date D is open
- **WHEN** the calendar renders
- **THEN** the cell for D SHALL carry the active-day mark and an accessible current-date marker
- **AND** a cell of another date in the same month SHALL carry neither marker

#### Scenario: Today keeps its own mark
- **GIVEN** the journal page of a date other than today is open
- **WHEN** the calendar renders
- **THEN** today's cell SHALL still be recognisable as today
- **AND** only the open day's cell SHALL carry the current-date marker

#### Scenario: Calendar follows the open day's month
- **GIVEN** the user navigated the calendar to a month without opening a day from it
- **WHEN** the user opens a journal day of another month
- **THEN** the calendar header SHALL show the month of the opened day
- **AND** the opened day's cell SHALL carry the active-day mark

#### Scenario: Marking does not touch the graph
- **GIVEN** a journal day page for an existing date is open, that day still keeps at least one live block, both
  days involved already carry their canonical ISO titles, and the graph revision is R
- **WHEN** the user opens another existing journal day that also keeps at least one live block and changes the
  displayed month
- **THEN** the graph revision SHALL remain R

### Requirement: A journal day without blocks is removed when the user leaves it
A journal day page that has no blocks left SHALL be removed from the graph at the moment the user leaves it,
so empty days do not accumulate. A page SHALL only become a removal candidate after the user actually opened
it, so an empty page that merely happens to be listed or displayed as a fallback SHALL NOT be removed. Removal
SHALL apply to journal day pages only — a semantic page removal
targeting any other page SHALL be rejected without a graph change — and SHALL be a no-op without a transaction
while the day still has live blocks. The removal SHALL be one semantic operation covering the page and its
blocks, SHALL be reversible by one undo, and SHALL NOT be triggered by closing the application. A canonical
date whose day page was removed this way SHALL resolve to a newly created live day page on the next opening,
never to the removed page.

#### Scenario: Emptied day disappears on leave
- **GIVEN** the user opened the journal page for date D, created a block, typed text into it, erased all of it
  and left the block so that it was removed as empty
- **WHEN** the user opens another page
- **THEN** the day page for D SHALL no longer be a live page
- **AND** no other page or block SHALL change

#### Scenario: Day with content survives leaving
- **GIVEN** the journal page for date D still has at least one block
- **WHEN** the user leaves it
- **THEN** the page SHALL stay live and no graph transaction SHALL be issued for it

#### Scenario: Ordinary empty pages are never removed by this path
- **GIVEN** an ordinary (non-journal) page has no blocks
- **WHEN** the user leaves it
- **THEN** the page SHALL stay live
- **AND** a semantic page removal targeting it SHALL be rejected with an actionable reason and SHALL NOT move
  the revision

#### Scenario: A day that was never opened is not a removal candidate
- **GIVEN** an empty journal day page exists which the user never navigated to and which is not the page
  restored from the saved session — for instance the page the application falls back to when the requested
  page cannot be resolved
- **WHEN** the application settles the page the user left
- **THEN** that never-opened day page SHALL stay live
- **AND** no graph transaction SHALL be issued for it

#### Scenario: Reopening a removed day creates a fresh page
- **GIVEN** the journal day page for date D was removed because the user left it empty
- **WHEN** the user opens date D again
- **THEN** a live journal day page for D with the canonical ISO title SHALL exist
- **AND** the removed page SHALL NOT be returned as the identity of D

#### Scenario: One undo restores the removed day
- **GIVEN** a journal day page was removed when the user left it
- **WHEN** undo is executed once
- **THEN** the page SHALL be live again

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
