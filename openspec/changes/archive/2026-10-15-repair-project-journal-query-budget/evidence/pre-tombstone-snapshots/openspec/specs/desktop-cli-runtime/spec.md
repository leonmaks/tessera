# desktop-cli-runtime Specification

## Purpose
Provide a local, graph-bound desktop and CLI control plane that preserves single-writer ownership and exposes only semantic graph operations.

## Requirements

### Requirement: Graph daemon lifecycle is exclusive and recoverable
The local runtime SHALL lock one graph to one live writer, report health, recover stale lock ownership, and permit orderly shutdown.

#### Scenario: Concurrent startup
- **GIVEN** a healthy daemon owns a graph
- **WHEN** another local client starts it
- **THEN** it SHALL reuse the healthy daemon and SHALL NOT create another writer

#### Scenario: Stale owner
- **GIVEN** a lock references an unhealthy daemon
- **WHEN** a local client starts the graph
- **THEN** it SHALL replace the stale ownership safely

### Requirement: Local routes use semantic operations
The daemon SHALL expose health, invoke, events and shutdown routes and SHALL reject raw graph datom mutations.

#### Scenario: Semantic invoke
- **WHEN** a client invokes a supported semantic command
- **THEN** the daemon SHALL delegate it through the graph command port

### Requirement: Backup is SQLite-consistent
The daemon SHALL create a backup through an injected SQLite-consistent snapshot capability.

#### Scenario: Backup restore
- **WHEN** a live graph backup is requested
- **THEN** the snapshot capability SHALL produce a restorable graph backup

### Requirement: Local runtime exposes a bounded server list
The local runtime SHALL expose a server-list surface through which a client can enumerate the graph-bound daemons it currently owns, without granting graph-mutation capability.

#### Scenario: Client lists local servers
- **GIVEN** a local runtime that owns one or more graph-bound daemons
- **WHEN** a client requests the server list
- **THEN** the runtime SHALL return the owned daemons' identities and SHALL NOT expose a raw database handle or a raw-write capability

### Requirement: Control routes expose health, events and shutdown
The local control plane SHALL expose health, events and shutdown routes in addition to the semantic invoke route, each on the bearer-authenticated transport, and SHALL reject raw graph datom mutations.

#### Scenario: Client checks daemon health
- **WHEN** a client issues a health request to a graph-bound daemon
- **THEN** the daemon SHALL report its live health over the authenticated route without exposing graph-mutation capability

#### Scenario: Client subscribes to daemon events
- **GIVEN** a client subscribed to a daemon's event stream
- **WHEN** the daemon delivers a committed render delta
- **THEN** the client SHALL receive the event with its revision and operation context

#### Scenario: Client shuts a daemon down
- **WHEN** a client requests shutdown of a graph-bound daemon it owns
- **THEN** the daemon SHALL release its ownership and SHALL NOT continue to hold the graph lock

### Requirement: CLI client talks only to semantic and control routes
A CLI client SHALL operate against the daemon's semantic and control routes (invoke, health, shutdown, backup) and SHALL NOT be able to issue raw graph datom mutations or receive a raw database handle.

#### Scenario: CLI invokes a semantic command
- **WHEN** the CLI invokes a supported semantic command against the daemon
- **THEN** the command SHALL be delegated through the graph command port and the CLI SHALL NOT receive a raw database handle
- **AND** a raw graph datom mutation SHALL be rejected

#### Scenario: CLI requests a backup
- **WHEN** the CLI requests a backup from the daemon
- **THEN** the daemon SHALL produce a SQLite-consistent snapshot through its backup port

### Requirement: Backup restore is end-to-end
A backup taken by the daemon SHALL be restoreable by a client through the runtime, preserving the committed graph revision and facts.

#### Scenario: CLI restores a daemon backup
- **GIVEN** a live daemon backup snapshot exists
- **WHEN** a client restores it through the runtime
- **THEN** the graph SHALL be restored to that snapshot, preserving committed revision and facts

### Requirement: Desktop editor launches independently
The Windows desktop distribution SHALL launch the Tessera editor without a development server, network connection or separately installed Node.js. It SHALL provide the existing page, block, search, history and Markdown export interactions through semantic graph commands. Collapse SHALL retain the accepted local-interface behavior `TESSERA-LOCAL-COLLAPSE`.

#### Scenario: Offline first launch
- **GIVEN** an unpacked Windows desktop distribution and a writable user profile
- **WHEN** the user launches Tessera without Vite or internet access
- **THEN** an editable window SHALL open and allow creation of a page and block

#### Scenario: Existing editor behavior
- **GIVEN** a desktop page with nested blocks
- **WHEN** the user edits, splits, indents, moves or undoes blocks
- **THEN** the stored text and tree SHALL follow the same semantic commands as the web editor
- **AND** collapse SHALL NOT create a graph transaction

### Requirement: Desktop data survives application lifecycle
Desktop graph data SHALL reside in a stable writable user-data location outside the installation directory. An explicit graph-path override SHALL be supported without silently copying, migrating or deleting existing graphs. A second application launch SHALL activate the existing desktop instance without creating a second writer. Graph ownership and stale-owner recovery SHALL honor the existing runtime-persistence contracts.

#### Scenario: Restart after save
- **GIVEN** a page and nested block edits acknowledged as saved
- **WHEN** the app exits and restarts from another working directory
- **THEN** the same graph UUIDs, content, hierarchy and committed revision SHALL remain available

#### Scenario: Second desktop launch
- **GIVEN** Tessera already owns its desktop profile
- **WHEN** a second Tessera process launches
- **THEN** the original window SHALL be activated and its worker SHALL remain the only writer

#### Scenario: Existing graph selected
- **GIVEN** a graph-path override points to an existing web-editor SQLite graph
- **WHEN** the desktop client opens it
- **THEN** it SHALL honor existing writer ownership before editing and SHALL NOT overwrite or silently replace that graph

### Requirement: Desktop renderer is isolated
Desktop content SHALL NOT receive general filesystem, process execution or raw graph-write capabilities. Untrusted navigation, popups, permissions and malformed or unauthorized transport messages SHALL be rejected. Packaged assets SHALL not expose arbitrary local files.

#### Scenario: Hostile note content
- **GIVEN** a note contains markup, a script fragment or a filesystem URL
- **WHEN** it is displayed or used as a navigation target
- **THEN** it SHALL NOT execute native code, navigate the editor to untrusted content or read arbitrary local files

#### Scenario: Unauthorized graph request
- **GIVEN** a caller outside the trusted app session or an invalid command payload
- **WHEN** it requests a graph mutation
- **THEN** access SHALL be rejected without changing graph revision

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

### Requirement: Desktop Markdown export uses a user-selected destination
Desktop page export SHALL offer a native save destination and write the page's Markdown only after selection. Cancelling the dialog SHALL create no output file and SHALL NOT change the graph.

#### Scenario: Save or cancel export
- **GIVEN** an open desktop page
- **WHEN** Markdown export is requested
- **THEN** the user SHALL choose a destination or cancel
- **AND** a confirmed export SHALL match the web editor's Markdown content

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

### Requirement: Desktop shell serves the editor document for first-party routes only
The desktop shell SHALL resolve a requested path either to a packaged asset or to the single
editor document, and SHALL do so only for addresses the application itself can route. A first-party
route address SHALL receive the same editor document and the same restrictive response headers as
the base address, so that deep links and reloads work without a development server. Every other
address SHALL be rejected: path traversal outside the packaged asset directory, addresses carrying
a query, unknown path shapes, malformed dates or identifiers, and any foreign scheme, host, port or
credential. Renderer trust used for the close handshake and for export authorization SHALL extend
to exactly those same first-party route addresses and to nothing else.

#### Scenario: Route address receives the editor document
- **GIVEN** a packaged desktop application
- **WHEN** the window is opened directly at a journal day route address
- **THEN** the editor document SHALL be served together with its assets
- **AND** no development server or network access SHALL be required

#### Scenario: Asset serving keeps its rules
- **GIVEN** a packaged desktop application
- **WHEN** a packaged asset path is requested
- **THEN** that asset SHALL be served from beneath the packaged asset directory as before

#### Scenario: Traversal and unknown paths are refused
- **WHEN** a request path escapes the packaged asset directory or matches no known route shape
- **THEN** the shell SHALL refuse to serve it
- **AND** the editor document SHALL NOT be returned as a catch-all fallback

#### Scenario: Query-carrying address is refused
- **WHEN** a request targets an otherwise valid route address that also carries a query string
- **THEN** the shell SHALL refuse to serve it

#### Scenario: Malformed route is refused
- **WHEN** a request path looks like a route but carries a non-canonical date or a malformed identifier
- **THEN** the shell SHALL refuse to serve it

#### Scenario: Renderer trust follows the same closed set
- **GIVEN** the renderer is running at a first-party route address
- **WHEN** it answers the close handshake or requests a Markdown export destination
- **THEN** its message SHALL be accepted
- **AND** an equivalent message from a foreign scheme, host or unroutable path SHALL still be rejected
