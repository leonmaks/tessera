# Spec Delta

## MODIFIED Requirements

### Requirement: Desktop failures and closing preserve user control
Startup and worker failures SHALL be visible and SHALL NOT be reported as successful saves. Because edits
are persisted automatically, closing the desktop window SHALL NOT present any save/cancel/discard
confirmation: the app SHALL flush every acknowledged and pending edit through semantic commands within a
bounded wait and SHALL exit once all of them are acknowledged. A flush that fails, is rejected or times out
SHALL keep the window open with drafts intact and SHALL state the distinct reason both on the editor surface
and in a native dialog. An orderly exit SHALL drain acknowledged work, close owned resources and release only
ownership held by that process.

#### Scenario: Close after automatic persistence
- **GIVEN** every edit is acknowledged as saved
- **WHEN** the user closes the desktop window
- **THEN** the app SHALL exit immediately without showing any confirmation dialog

#### Scenario: Close with pending edits
- **GIVEN** a block draft changed after its last acknowledged commit
- **WHEN** the user closes the window
- **THEN** the app SHALL commit that draft automatically through the semantic content command and exit once
  acknowledged, without asking the user anything
- **AND** no draft text SHALL be lost in the process

#### Scenario: Close while saving fails stays open with an explanation
- **GIVEN** pending content that the graph rejects or a flush that times out
- **WHEN** the user attempts to close the window
- **THEN** the window SHALL stay open with drafts available and the distinct rejection reason shown on the
  editor surface
- **AND** a native dialog SHALL explain why the app did not close instead of failing silently

#### Scenario: Worker startup failure
- **GIVEN** the graph is unavailable or the worker cannot initialize
- **WHEN** Tessera starts
- **THEN** it SHALL show an actionable error and SHALL NOT display a false saved state

## ADDED Requirements

### Requirement: Desktop restores the full session
On launch the desktop shell SHALL restore the previous session one-to-one from persistent profile storage:
window size and position, zoom level, last opened page, collapsed set, block selection, expanded block,
scroll position, caret focus target, and the exact text of drafts that were not yet acknowledged. Session
and settings storage is view state outside the graph: restoring it SHALL NOT create graph transactions and
it SHALL NOT act as a second graph authority. A stored reference to a missing page or block SHALL degrade to
a sane default without an error dialog.

#### Scenario: Relaunch restores the whole session
- **GIVEN** an edited block left mid-draft, a chosen page, a block selection and expanded block, and a
  resized window
- **WHEN** the app is closed and launched again
- **THEN** the same page, selection, expanded block, caret target, scroll position and window geometry SHALL
  reappear and the unacknowledged draft text SHALL be present unchanged

#### Scenario: Session survives a machine restart
- **WHEN** the operating system restarts and Tessera launches again with the same profile
- **THEN** the restored session SHALL equal the session recorded before shutdown

#### Scenario: Stale session reference degrades gracefully
- **GIVEN** a saved session whose page was deleted through another client
- **WHEN** the app restores that session
- **THEN** it SHALL open a valid page without an error dialog and without blocking editing

### Requirement: Desktop zoom follows input and persists
Content zoom of the editor surface SHALL follow Ctrl+wheel and pinch gestures plus explicit zoom-in,
zoom-out and zoom-reset menu controls, SHALL stay within bounded limits, SHALL persist per profile and SHALL
be applied on launch. Zooming SHALL NOT change stored graph content or Markdown export output.

#### Scenario: Ctrl+wheel adjusts zoom and survives restart
- **GIVEN** the desktop editor is open
- **WHEN** the user holds Ctrl and scrolls the wheel over the editor, then closes and relaunches the app
- **THEN** the applied zoom level SHALL have visibly changed and the relaunched app SHALL show the same level

#### Scenario: Zoom never touches data
- **GIVEN** the same page exported to Markdown at two different zoom levels
- **WHEN** both exports complete
- **THEN** the two Markdown files SHALL be byte-for-byte identical
