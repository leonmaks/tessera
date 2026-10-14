# Spec Delta — Workspace sections

Расширение оболочки DB-графа Tessera `TESSERA-WORKSPACE-SECTIONS`. File-графы и доменная модель проектов этим изменением не определяются. Идентификаторы WSxx связывают требования с Gherkin и TDD-планом.

## ADDED Requirements

### Requirement: Workspace activity bar selects a section explicitly
The shell SHALL show a fixed-width vertical activity bar to the left of the resizable navigator, below the existing full-width top bar. It SHALL offer Journal, Projects and Knowledge Base in that order, with icon-only controls carrying the Russian accessible names «Журнал», «Проекты», «База знаний». A primary click or keyboard activation SHALL select the section. Hover and keyboard focus SHALL show its name as a tooltip without selecting it. The current section SHALL have an accessible current-page marker and a visible indicator distinct from hover and focus.

#### Scenario: WS01 Activity bar placement and order
- **GIVEN** the normal application shell
- **WHEN** its regions and section controls are inspected
- **THEN** the activity bar SHALL sit below the top bar and before the navigator
- **AND** its controls SHALL read «Журнал», «Проекты», «База знаний» in that order

#### Scenario: WS02 Hover does not navigate
- **GIVEN** the Journal section and an active editing pass
- **WHEN** the pointer hovers over Projects
- **THEN** its tooltip SHALL show «Проекты»
- **AND** the address, active section, editing pass and graph revision SHALL remain unchanged

#### Scenario: WS03 Click switches section
- **GIVEN** a clean Journal view
- **WHEN** Projects is activated by an unmodified primary click
- **THEN** Projects SHALL become the sole marked current section and its layout SHALL be shown

#### Scenario: WS04 Keyboard is equivalent to click
- **GIVEN** keyboard focus on the Knowledge Base section link
- **WHEN** Enter is pressed
- **THEN** the same view SHALL open as with its primary click
- **AND** the section name and current-page marker SHALL remain accessible

### Requirement: Section context coordinates shell regions
Selecting a section SHALL coordinate its navigator, main view and optional right-panel context using the same current graph and canonical entity identities. Journal SHALL show journal navigation and the existing journal feed/day editor. Knowledge Base SHALL show the existing ordinary-page navigator and page editor, excluding journal day pages. Projects SHALL use its own project-view provider. Until that provider exists, Projects SHALL show an explicit unavailable state and no invented project data or project-creation command. A missing right-panel implementation SHALL keep the existing reserved toggle disabled and allocate no blank column. An available provider SHALL receive only the newly committed section context; old asynchronous responses SHALL NOT replace the current context.

#### Scenario: WS05 Journal layout replaces knowledge layout
- **GIVEN** Knowledge Base is open
- **WHEN** Journal is selected
- **THEN** the navigator SHALL show journal navigation and the main view SHALL show the addressed journal
- **AND** ordinary-page navigation SHALL not remain mixed into the journal navigator

#### Scenario: WS06 Knowledge uses the existing ordinary pages
- **GIVEN** ordinary pages and journal day pages in one graph
- **WHEN** Knowledge Base is selected
- **THEN** its navigator SHALL list ordinary pages with their existing UUIDs and titles
- **AND** no journal day SHALL be listed as an ordinary page

#### Scenario: WS07 Project provider is unavailable
- **GIVEN** no project-view provider is installed
- **WHEN** Projects is selected
- **THEN** its navigator and main view SHALL communicate unavailability
- **AND** they SHALL show neither sample projects nor controls that claim to create a persisted project

#### Scenario: WS08 Project provider supplies a coherent layout
- **GIVEN** an available project-view provider
- **WHEN** Projects is selected
- **THEN** its navigator and main view SHALL display that provider's immutable project projection
- **AND** navigation SHALL preserve the projection's canonical entity identities

#### Scenario: WS09 Right panel has no implementation
- **GIVEN** no right-panel provider
- **WHEN** any section is displayed
- **THEN** its reserved toggle SHALL remain disabled
- **AND** the main view SHALL use the available width without an empty right-panel column

#### Scenario: WS10 Late previous-section result is ignored
- **GIVEN** a provider request from Journal is pending and Knowledge Base has become active
- **WHEN** that old request completes
- **THEN** it SHALL NOT replace the Knowledge Base navigator, main view or right-panel context

### Requirement: Section navigation preserves edits before changing views
Every in-app section transition, including history traversal, SHALL settle the active editing pass through the existing semantic command boundary before publishing the target layout. Transitions with no pending editing or existing domain lifecycle cleanup SHALL issue no graph transaction; existing empty-leaf and empty-day settle semantics SHALL remain unchanged. Failed or stale saves SHALL retain the draft and source view, state the actionable reason and offer an explicit retry without a discard dialog. A retry SHALL use an authoritative reloaded revision. Multiple rapid transition requests SHALL share the pending leave operation and publish only the latest requested target, without duplicate commits for the same content. Selecting the already active section without changing its address SHALL leave focus and the editing pass untouched.

#### Scenario: WS11 Immediate transition saves the last typed character
- **GIVEN** newly typed block text before the autosave timer has fired
- **WHEN** another section is selected
- **THEN** the complete draft SHALL be acknowledged through the semantic save/settle path before the target is displayed
- **AND** returning to the source view SHALL show the complete text at the same block UUID

#### Scenario: WS12 Refused save retains the source
- **GIVEN** a pending draft whose commit is rejected
- **WHEN** another section is selected
- **THEN** the source section and draft SHALL remain available and the transition SHALL not succeed
- **AND** an actionable error with a retry affordance SHALL be shown

#### Scenario: WS13 Stale save is retried from an authoritative revision
- **GIVEN** a transition blocked by stale-revision rejection
- **WHEN** the user retries after authoritative reload
- **THEN** the preserved draft SHALL be submitted with the current revision
- **AND** the target SHALL be displayed only after acknowledgement

#### Scenario: WS14 Rapid choices commit once and show the latest target
- **GIVEN** Journal contains a pending draft and its leave operation is unresolved
- **WHEN** Projects and then Knowledge Base are selected
- **THEN** the same draft SHALL not be committed twice
- **AND** only Knowledge Base SHALL be published after the leave operation succeeds

#### Scenario: WS15 Clean navigation does not mutate graph data
- **GIVEN** clean views addressing existing canonical nonempty pages, no pending domain cleanup, and graph revision R
- **WHEN** Journal, Projects and Knowledge Base are traversed without editing or creating data
- **THEN** the canonical graph snapshot and revision SHALL remain unchanged

#### Scenario: WS16 Current-section activation is a no-op
- **GIVEN** an editing pass in the current section at its remembered address
- **WHEN** its activity-bar link is activated again
- **THEN** the pass and caret SHALL remain unchanged
- **AND** no extra history entry or graph transaction SHALL be produced

### Requirement: Section addresses preserve first-party compatibility
The shell SHALL provide first-party section roots `/projects` and `/knowledge`. Existing `/`, `/index.html`, `/journal`, `/journal/<date>`, `/pages`, `/pages/<uuid>` and `/settings` SHALL retain their resolution and namespace semantics. The page namespace SHALL select Knowledge Base; the journal namespace SHALL select Journal. Section controls SHALL be anchors exposing their current target address; modified and non-primary clicks SHALL retain native browser handling. The renderer and desktop trusted/request surfaces SHALL accept the same closed path grammar and SHALL NOT widen trust to arbitrary paths. Direct addresses SHALL take precedence over remembered section state. Settings SHALL keep the previously active section context; a cold direct Settings entry SHALL default that context to Journal.

#### Scenario: WS17 Old page address selects Knowledge Base
- **GIVEN** an existing ordinary page UUID P
- **WHEN** `/pages/P` is opened directly or reloaded
- **THEN** that page SHALL open in Knowledge Base with the same UUID and editable content

#### Scenario: WS18 New section roots are resolvable in both shells
- **WHEN** `/projects` or `/knowledge` is opened in web or desktop
- **THEN** the corresponding section root SHALL resolve through the same first-party route grammar
- **AND** foreign, encoded and malformed addresses SHALL remain refused

#### Scenario: WS19 Browser history restores section and address
- **GIVEN** successful visits to a journal day, Projects and an ordinary page
- **WHEN** Back and Forward are used
- **THEN** the corresponding section and addressed view SHALL be restored in order after any required settle

#### Scenario: WS20 Modified clicks remain native
- **GIVEN** a section link with a first-party address
- **WHEN** it is activated with a modifier or a non-primary button
- **THEN** in-app routing SHALL not consume that activation

#### Scenario: WS21 Direct link outranks remembered context
- **GIVEN** a remembered journal day D1
- **WHEN** `/journal/D2` is opened directly
- **THEN** the view SHALL address D2 rather than replace it with D1

#### Scenario: WS22 Settings preserves section context
- **GIVEN** Knowledge Base is active
- **WHEN** Settings is opened from the More menu
- **THEN** Settings SHALL be shown at `/settings` while Knowledge Base remains the section context
- **AND** a cold entry to `/settings` without remembered context SHALL use Journal

### Requirement: Each section remembers view state without duplicating graph data
The shell SHALL retain the last valid address, independent main/navigator scroll positions and navigator expansion/selection state for each section. View state SHALL contain only addresses, UUID references and presentation values, never a second authoritative page/block store or copies of draft content. The current draft/session boundary SHALL remain shared. Persisted malformed preferences SHALL degrade safely. Deleted referenced entities SHALL be discarded when resolving a remembered target; an explicitly addressed missing entity SHALL retain the existing not-found behavior. Failure to persist optional view preferences SHALL not block navigation or claim that draft persistence succeeded. Sidebar visibility SHALL continue to follow the existing global persisted preference, while resized widths SHALL be remembered per section only within the running session and reset on restart.

#### Scenario: WS23 Return restores independent positions
- **GIVEN** Journal and Knowledge Base have different addresses and scroll positions
- **WHEN** the user switches away from each and returns
- **THEN** each section SHALL restore its own valid address and reading position
- **AND** restoration SHALL not activate a block editor or steal focus from the navigation control

#### Scenario: WS24 Restart restores view preferences
- **GIVEN** valid stored section view preferences and unchanged entities
- **WHEN** the application restarts at its default entry
- **THEN** the remembered active section and its valid address SHALL be restored
- **AND** an explicit direct address SHALL still take precedence

#### Scenario: WS25 Bad preferences cannot break the shell
- **GIVEN** malformed or unsupported-version section preferences
- **WHEN** the application starts
- **THEN** it SHALL display a usable default context rather than throw or create graph data

#### Scenario: WS26 Remembered deleted entity falls back safely
- **GIVEN** a section's remembered page has been deleted
- **WHEN** that section is selected without an explicit deep link
- **THEN** its index SHALL open without inventing or resurrecting the page

#### Scenario: WS27 Optional storage failure is not a save acknowledgement
- **GIVEN** writing view preferences fails
- **WHEN** a clean section transition occurs
- **THEN** navigation SHALL still work in the current session
- **AND** its completion SHALL not assert that any unrelated draft has been saved

#### Scenario: WS28 Visibility and widths have distinct lifetimes
- **GIVEN** different navigator widths were chosen in Journal and Knowledge Base
- **WHEN** those sections are revisited within the session
- **THEN** each SHALL retain its own width and the activity bar SHALL remain unchanged
- **WHEN** the application restarts
- **THEN** widths SHALL reset to defaults while global sidebar visibility SHALL retain its persisted value

### Requirement: Activity bar remains reachable when navigator collapses
Collapsing the navigator SHALL not remove the activity bar. Selecting another section while the navigator is hidden SHALL change the main context without revealing it. Search SHALL reveal the navigator and focus the active section's search field; an unavailable section-specific search SHALL have a disabled control instead of targeting a hidden field from another section. In a narrow window the navigator SHALL use a dismissible overlay rather than squeeze the main view beside three columns. The activity bar and main view SHALL fit without document-level horizontal scrolling; focus and scroll independence SHALL be retained. Maximized-block mode SHALL preserve its existing scrollable overlay and visible exit control.

#### Scenario: WS29 Hidden navigator still permits section changes
- **GIVEN** the navigator is collapsed
- **WHEN** another section is selected
- **THEN** the activity bar SHALL remain visible and the target main context SHALL open
- **AND** the navigator SHALL remain collapsed

#### Scenario: WS30 Search belongs to the active section
- **GIVEN** Knowledge Base is active with its navigator hidden
- **WHEN** Search is activated
- **THEN** that navigator SHALL open and its search field SHALL receive focus
- **AND** an unavailable Projects search SHALL not focus a Knowledge Base field

#### Scenario: WS31 Narrow shell uses an overlay
- **GIVEN** a 320px-wide window at normal zoom
- **WHEN** the navigator is opened
- **THEN** it SHALL overlay the main view with a visible dismiss affordance while section navigation remains reachable
- **AND** the document SHALL not gain horizontal scrolling

#### Scenario: WS32 Panes retain independent scroll and maximized exit
- **GIVEN** overflowing navigator and main content
- **WHEN** either pane is scrolled
- **THEN** the other pane and activity bar SHALL retain their positions
- **WHEN** a block is maximized
- **THEN** its existing scrollability and visible return control SHALL remain operable

## MODIFIED Requirements

### Requirement: Left sidebar collapses smoothly and remembers its state
The renderer SHALL toggle the left navigator with a smooth slide animation and persist its global
visibility across reloads as a renderer layout preference. The activity bar SHALL remain reachable
when the navigator is hidden. Where the active section offers search, the Search control SHALL
reveal the hidden navigator and focus that section's search field. Where search is unavailable,
the Search control SHALL be disabled and SHALL NOT focus a different section's field.

#### Scenario: Toggle hides and shows with a slide
- **GIVEN** an open left sidebar
- **WHEN** Toggle left sidebar is pressed twice
- **THEN** the sidebar leaves the layout with an animated slide on the first press and slides back open
  on the second, without the main pane losing its state
- **AND** the activity bar remains reachable throughout

#### Scenario: Visibility survives a reload
- **GIVEN** the left sidebar was hidden
- **WHEN** the page is reloaded
- **THEN** the sidebar is still hidden, and toggling again restores it

#### Scenario: Search reveals a hidden sidebar
- **GIVEN** the active section offers search and its left sidebar is hidden
- **WHEN** the Search control is pressed
- **THEN** the sidebar opens and that section's search field takes focus

### Requirement: The left sidebar boundary is pointer-resizable within bounded limits
Hovering the right edge of the left sidebar SHALL paint a thick bright band over the boundary with
the horizontal-resize cursor, applying and removing both with a quick 200ms fade and no delay.
Pressing and dragging the boundary SHALL resize the navigator, excluding the fixed-width activity bar.
In side-by-side layout the navigator width SHALL range from the active navigator's content minimum
to 70% of the window's inner width, with a smaller upper bound where required to retain a usable main
area. The Journal minimum SHALL keep a complete calendar including its paddings visible. Where that
side-by-side range cannot fit, the shell SHALL use the narrow overlay layout instead. The resize
boundary SHALL account for the activity bar's rendered offset and the current zoom.

#### Scenario: Hover paints the boundary quickly and fades it quickly
- **WHEN** the pointer rests on the sidebar's right boundary for about 400ms
- **THEN** the boundary shows a wide bright band and the horizontal-resize cursor
- **AND** after the pointer leaves and about 400ms pass, the band is gone again

#### Scenario: Dragging right stops at the 70% cap
- **GIVEN** a side-by-side layout with enough room for the main area's minimum at the 70% cap
- **WHEN** the boundary is dragged far to the right of 70% of the window width
- **THEN** the released navigator width SHALL equal 70% of the window's inner width
- **AND** the activity bar's width SHALL remain unchanged

#### Scenario: Dragging left stops where the calendar fits completely
- **GIVEN** the Journal navigator in side-by-side layout
- **WHEN** the boundary is dragged far to the left
- **THEN** the released width keeps the journal calendar — its own horizontal paddings plus the
  panel's inner padding — fully visible inside the sidebar area
- **AND** neither the document nor the main pane gains a horizontal scrollbar

#### Scenario: The boundary stays under the pointer at any zoom level
- **GIVEN** the activity bar to the left of the navigator in a side-by-side layout
- **WHEN** the shell is zoomed above one and the boundary is dragged to a pointer position within its range
- **THEN** the released boundary sits within 2px of the released pointer, with no jump on grab or
  during the drag

#### Scenario: WS33 Content minimum follows the active navigator
- **GIVEN** Knowledge Base has no calendar and Journal has a calendar
- **WHEN** each navigator is resized to its minimum
- **THEN** its minimum SHALL follow its own content rather than a hidden calendar in another section

#### Scenario: WS34 Width clamp preserves the main area
- **GIVEN** the 70% cap would leave less than the usable main-area minimum beside the activity bar
- **WHEN** the navigator is widened
- **THEN** its maximum SHALL be reduced to retain that main area
- **AND** if the navigator minimum cannot fit either, the overlay layout SHALL be used
