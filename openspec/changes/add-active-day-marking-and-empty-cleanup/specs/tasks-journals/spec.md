## ADDED Requirements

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
