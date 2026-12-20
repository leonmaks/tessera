## Purpose

Define observable DB-graph editor interactions while keeping the renderer separate from durable graph authority.

## Requirements

The completed operator decisions below apply cumulatively. For canonical journal-day basic blocks, later decisions supersede only the earlier presentation details named here; ordinary pages and event fields retain their explicitly scoped contracts. Historical scenarios for superseded presentations are interpreted within this scope, not as additional simultaneous UI modes.

| Earlier detail | Implemented replacement |
|---|---|
| Default full-view individual folding, three-state line/preview/full journal cycling | Journal automatic/fixed sizing modes, with temporary full disclosure |
| Journal selection/gutter/drag affordances | Unit Card interaction surface without journal selection or drag |
| Rounded corners, blue edge and fixed-height editing defaults | Square upper brush, sage interaction accent and automatic/fixed height contracts |
| Descendant triangle in the content row or preceding gutter | Footer left-side triangle, aligned to its guide centerline |
| System font fallback list | Locally bundled Inter only |
| Ant-specific time components and dependencies | Lazy first-party React/native controls without Ant/rc-picker/Day.js |
| Same-day clock ordering without day offsets | Typed overnight meeting ranges with explicit validated day offsets; unmarked reversed ranges remain rejected |
| Protection of a manually entered end during start edits | Start edits recalculate the end using current duration; other endpoint/duration protections remain |
| Empty-hour/minute initialization | Visible-list initialization and minute-first default-hour rules |
| Implicit creation/nesting keyboard aliases | Explicit block actions and exact physical Alt-arrow movement |


### Requirement: Selection and hierarchy are view state
Canonical journal-day basic blocks SHALL expose no legacy block-selection/drag surface; their descendant control SHALL be inside the block as specified below. Ordinary pages and event fields retain existing selection/drag behavior. In all contexts the editor SHALL represent focus, multi-selection, collapse state, and drag/drop destination as renderer-local view state derived from immutable graph snapshots.

#### Scenario: Collapse a selected subtree
- **GIVEN** a selected block with visible descendants
- **WHEN** the user collapses it
- **THEN** its descendants SHALL be hidden without changing graph state

### Requirement: Stale renderer state reloads before display
The editor SHALL request an authoritative reload when its subscribed children resource is stale and SHALL NOT render a speculative child order.

#### Scenario: Stale children resource
- **GIVEN** the mounted children resource is stale
- **WHEN** the editor renders that parent
- **THEN** it SHALL request reload before rendering a new child order

### Requirement: Unknown rich nodes persist opaque
The rich-document codec SHALL preserve unknown/future node kinds opaque across
save and read: an input node whose `type` is not in the known schema SHALL be
retained verbatim by parse and serialize and SHALL NOT be dropped or rejected.
Known core nodes keep strict validation.

#### Scenario: Unknown future container survives a save round-trip
- **GIVEN** a rich document containing a node of an unknown future type
- **WHEN** the document is parsed and serialized
- **THEN** the unknown node SHALL be present verbatim in the output

#### Scenario: Opaque node is an atomic unit
- **GIVEN** an opaque node adjacent to known text
- **WHEN** the document is split or merged
- **THEN** the opaque node SHALL be preserved as a single unit without losing the
  known text or the opaque node

### Requirement: Core rich codec round-trips losslessly
The rich-document codec SHALL round-trip every supported core node kind such that
`parse(serialize(document))` is semantically identical, preserving node identity
and meaning.

#### Scenario: Core corpus round-trips
- **GIVEN** a corpus of core rich documents (paragraph, heading, marks, table,
  columns, details, attachment/image)
- **WHEN** each is parsed then serialized
- **THEN** the result SHALL preserve meaning and node identity

### Requirement: Editor selection is logically addressed
The editor SHALL address focus and selection by block identity and a logical
(plain-text) position and SHALL NOT use a DOM index as the restoration key.

#### Scenario: Focus restores by block ID after move
- **GIVEN** a focused block with a logical caret position
- **WHEN** the block is moved and focus is restored
- **THEN** focus SHALL target the same block identity at the logical position

### Requirement: Local editor persists actual text and structure
The local-hosted editor SHALL edit UUID-addressed pages and blocks through semantic commands and reload
committed content from filesystem SQLite after restarting the host. Draft text SHALL remain distinct from
authoritative snapshots. The keyboard contract follows the `TESSERA-RICH-BLOCK-KEYBOARD` deviation: an
unmodified `Enter` edits within the block and never changes the block tree. Intra-block lines are content:
committing, reloading and re-activating a block SHALL NOT invent or drop a line break, and an ordinary
character edit SHALL change persisted content only at the caret.

#### Scenario: Edit and reopen
- **GIVEN** an open page
- **WHEN** a user types block text and saving completes
- **THEN** reloading the page or restarting the host SHALL recover the text and hierarchy

#### Scenario: Keyboard editing
- **GIVEN** a caret in editable block text
- **WHEN** Enter without modifiers is pressed
- **THEN** the editor SHALL add a line inside the same block and SHALL NOT change the stored block tree
- **AND** Ctrl+Enter SHALL commit the block content through one semantic content intention and restore focus to
  the block tree
- **AND** Tab or Shift+Tab over a selected block set SHALL issue the indent or outdent intention that changes
  the stored graph and restores focus
- **AND** Backspace at the start of a block SHALL issue one previous-sibling merge intention that changes the
  stored graph and restores focus
- **AND** ordinary Backspace and Delete within text SHALL edit characters normally

#### Scenario: Interior edit removes exactly one character
- **GIVEN** a committed block whose persisted text has the lines `Hello world` and `again`, activated with
  the caret at offset 6 of the first line, the caret position proven through the DOM selection before the
  edit
- **WHEN** an unmodified `Delete` is pressed at that caret and the block is committed
- **THEN** the persisted content SHALL consist of exactly the lines `Hello orld` and `again` — no extra
  line, no blank-only line and no line break beyond the intended character removal
- **AND** the same property SHALL hold for an unmodified `Backspace` performed at offset 7 of that line and
  for a plain text insertion typed at the interior caret, each persisting exactly the edited text

#### Scenario: Intra-block lines survive a commit round-trip
- **GIVEN** a committed block whose several lines were created by unmodified `Enter` presses
- **WHEN** the same block is re-activated and committed again without any further edit
- **THEN** its persisted content SHALL be byte-for-byte identical to the content before re-activation
- **AND** the stored block document SHALL NOT have gained or lost structural nodes during the round-trip

### Requirement: Local editor provides usable page and tree controls
Users SHALL create, rename, search and navigate pages, select and move blocks, collapse/expand descendants, download page Markdown and undo/redo committed editor changes on the same local graph across application restarts. Rename applies to ordinary pages: a journal day page has an auto-generated title and is not a rename target — the editor offers no editable title control for it, and a semantic rename of a journal day page SHALL be rejected by the graph worker without a graph change (see `tasks-journals`). Editor snapshots SHALL identify a journal day page with its canonical date so consumers can render the read-only title without a second authority.

Collapse/expand SHALL remain local interface state and SHALL NOT be written to the authoritative graph or synchronized through graph transactions. This is the explicitly accepted product deviation `TESSERA-LOCAL-COLLAPSE` from DB-Logseq.

#### Scenario: Collapse and expand
- **GIVEN** a block with descendants
- **WHEN** the collapse control is clicked twice
- **THEN** descendants SHALL first hide and then reappear without a graph mutation

#### Scenario: Page navigation
- **GIVEN** two saved pages
- **WHEN** the user selects a page in navigation
- **THEN** its ordered blocks SHALL be displayed and editable

#### Scenario: Renaming a journal day page is rejected
- **GIVEN** an open journal day page
- **WHEN** a rename intention targets that page through the semantic command boundary
- **THEN** the request SHALL be rejected with an actionable reason
- **AND** the stored page title and revision SHALL be unchanged

#### Scenario: Snapshot marks the journal day page
- **GIVEN** an editor snapshot containing a journal day page for canonical date D
- **WHEN** a consumer inspects that page entry
- **THEN** the entry SHALL expose that the page is a journal day with date D
- **AND** a non-journal page entry SHALL carry no journal date

#### Scenario: Undo a restored empty table after full restart
- **GIVEN** a committed empty headerless one-cell table block was deleted and subsequently restored by undo
- **WHEN** the desktop reopens the same graph in a new process and the user presses Ctrl+Z from document-body focus
- **THEN** the restored block SHALL be removed again in one history operation
- **AND** the same page SHALL open without the block after another restart

### Requirement: Failed saves remain visible and recoverable
The editor SHALL display pending, saved and failed save states. Stale writes SHALL be rejected before mutation and SHALL retain the draft for explicit retry after authoritative reload.

#### Scenario: Another tab changes the graph
- **GIVEN** a request based on an older revision
- **WHEN** it reaches the worker
- **THEN** no mutation SHALL occur and the editor SHALL reload the snapshot while retaining unsaved text

### Requirement: Editor sends explicit structural intentions
The editor SHALL send insert, delete, split, merge, indent, outdent, and move intentions through the
graph-worker command boundary and SHALL NOT access graph storage directly. Splitting and merging blocks are
explicit structural operations and SHALL NOT be triggered implicitly by an unmodified `Enter`, which adds a
line inside the same block. This keyboard contract is the explicitly accepted product deviation
`TESSERA-RICH-BLOCK-KEYBOARD` from DB-Logseq, whose reference editor maps `Enter` to a block split.

#### Scenario: Plain Enter adds a line instead of splitting
- **GIVEN** a focused block with the caret after `Hello ` and before `world`
- **WHEN** the user presses Enter without modifiers
- **THEN** the block SHALL keep its text on disjoint lines inside the same block
- **AND** no new block SHALL be created
- **AND** no split intention SHALL be issued

#### Scenario: Explicit structural commands shape the tree
- **GIVEN** a page with a selected block
- **WHEN** the user activates the add-block control or the selection-bar nest and raise controls
- **THEN** the editor SHALL issue exactly one corresponding insert, indent or outdent intention through the
  graph-worker command boundary
- **AND** the stored graph SHALL change accordingly while focus and selection are restored

### Requirement: Editor rich formatting stays within the persisted document contract
The block editor SHALL be able to produce only those inline marks and node kinds that the canonical
rich-document schema represents. A keyboard shortcut, toolbar control or pasted markup SHALL NOT be
able to leave a block whose content the graph boundary rejects.

#### Scenario: Formatting cannot outrun the schema
- **GIVEN** a focused block with selected text
- **WHEN** the user applies any formatting the editor exposes or triggers any default editor shortcut
- **AND** the block is committed through one semantic content intention
- **THEN** the commit SHALL succeed without a validation rejection
- **AND** the persisted document SHALL contain the intended formatting

### Requirement: A rejected block save is reported with its reason
When the graph boundary rejects a block content commit, the editor SHALL report the rejection as a
distinct failed-save state carrying an actionable reason, and closing the app SHALL NOT fail silently
because of that rejection. Because closing is automatic, this explanation replaces any close
confirmation: the app keeps the rejected drafts editable and states why it stayed open instead of
offering a discard choice.

#### Scenario: Rejected commit is not a silent refusal to close
- **GIVEN** a block whose pending content the canonical document rejects
- **WHEN** the user closes the desktop window while that content is still pending
- **THEN** the app SHALL either close or report why it stayed open
- **AND** the reported state SHALL NOT claim the content was saved
- **AND** retrying the same content SHALL NOT be presented as progress

### Requirement: Opaque rich nodes keep a readable projection
A block document containing a node kind that the canonical schema retains opaque SHALL still project
a non-empty plain-text rendering that includes the text of that node's descendants, so display, search
and text export keep carrying the block's content.

#### Scenario: List content survives the projection
- **GIVEN** a committed block whose document contains a node kind stored opaque
- **WHEN** the block's plain-text projection is derived
- **THEN** the projection SHALL contain the node's descendant text
- **AND** reloading the page SHALL show that content without activating the block for editing

### Requirement: Expanded block stays scrollable and operable
Expanding a block to fill the window SHALL remain renderer-local view state and SHALL keep the whole
block reachable: content taller than the viewport SHALL be scrollable inside the expanded surface, the
controls that end the expanded state SHALL stay within the viewport, and page chrome SHALL NOT become
unreachable behind an overlay that offers no way back.

#### Scenario: Long block expanded remains readable
- **GIVEN** a block whose rendered height exceeds the viewport
- **WHEN** the user expands it to fill the window
- **THEN** the block SHALL provide working vertical scrolling to both its first and last line
- **AND** the control that collapses it SHALL be visible without scrolling the page itself

### Requirement: Page content uses the available window width
The page editing column SHALL occupy the available window width within side margins rather than being
clipped to a fixed narrow maximum, in both the normal and the expanded block presentation.

#### Scenario: Wide window widens the column
- **GIVEN** an application window considerably wider than the previous fixed column limit
- **WHEN** a page is displayed
- **THEN** block text SHALL extend across the available width minus the declared side margins
- **AND** block nesting indentation SHALL remain visible

### Requirement: Editor persists edits promptly without user confirmation
The editor SHALL automatically persist pending block drafts shortly after typing pauses, before dependent
commands execute, and when the window is closing, using the same semantic content command pinned by the
keyboard editing contract. Explicit save actions SHALL keep working and SHALL NOT cause a second commit for
the same edit. Automatic persistence SHALL NOT introduce a background graph authority or raw writes, and
rejected content SHALL remain editable with its rejection reason visible.

#### Scenario: Typing pauses and the edit commits itself
- **GIVEN** an active block with newly typed text
- **WHEN** the user performs no explicit save action and typing pauses
- **THEN** the save status SHALL reach the fully-saved state without further input
- **AND** the committed content SHALL survive a host restart

#### Scenario: Manual save stays supported and never double-commits
- **GIVEN** an editor with a pending draft
- **WHEN** the user presses an explicit save shortcut and then stops typing
- **THEN** the draft SHALL be committed once through the semantic content command and the automatic pass
  SHALL NOT re-commit the same content

### Requirement: An editing pass never leaves an empty leaf block behind
Activating a block for editing SHALL open an editing pass over that block, and ending the pass — with the explicit commit key, by activating another block, or by navigating away — SHALL settle its final content through one semantic command whenever an edited pass ends, including content already autosaved. A block with no projected characters and no descendants SHALL be removed unless it contains a validated rich table or is retained by an existing meaningful-metadata exception. A validated rich table SHALL count as structural content even when all its cells contain empty paragraphs; this exception SHALL apply equally to one-cell and multi-cell tables and SHALL NOT depend on textual separator characters. Empty text/list/section placeholders alone SHALL NOT qualify. Explicitly deleting the last table SHALL restore the established empty-leaf behavior. A block with descendants SHALL be kept without orphaning or reparenting them. Untouched blocks SHALL NOT be swept. Failed parsing/projection SHALL never be interpreted as emptiness. Invalid settle payloads SHALL use the visible failed-save channel and retain the draft. Repeated accepted content SHALL coalesce to zero additional graph transactions; empty-leaf removal SHALL remain reversible and isolated.

#### Scenario: Typed and erased block is removed on commit
- **GIVEN** a childless block without a table or meaningful metadata was typed and erased
- **WHEN** its editing pass ends
- **THEN** it SHALL be removed, sibling order/identity SHALL remain and one undo SHALL restore it

#### Scenario: Emptying a block with children keeps the block
- **GIVEN** an edited block has descendants
- **WHEN** all its characters are erased and the pass ends
- **THEN** the block and its children SHALL remain with unchanged parent/order

#### Scenario: Leaving the block by activating another one also settles it
- **GIVEN** an edited childless block without structural table content or meaningful metadata was erased
- **WHEN** another block is activated or navigation leaves the page
- **THEN** empty-leaf settlement SHALL remove it as for explicit commit

#### Scenario: Untouched blocks are not swept
- **GIVEN** empty blocks never activated in this session
- **WHEN** a different block is edited and settled
- **THEN** the untouched blocks SHALL remain

#### Scenario: Autosave inside an open editing pass does not remove the block
- **GIVEN** an erased block still has an open editing pass
- **WHEN** its autosave runs
- **THEN** removal SHALL wait for settlement

#### Scenario: Content that cannot be projected is not treated as empty
- **GIVEN** the final document cannot be parsed or projected
- **WHEN** settlement is attempted
- **THEN** the block SHALL be retained and no removal SHALL replace its content

#### Scenario: A malformed settle is reported like any rejected save
- **GIVEN** a malformed settle payload
- **WHEN** the command is rejected
- **THEN** the visible reason and recoverable draft SHALL remain

#### Scenario: Removed block returns on undo
- **GIVEN** a leaf was removed by empty settlement
- **WHEN** undo is executed once
- **THEN** the same block SHALL return in its preceding position

#### Scenario: RBT23 Keep an empty table after leaving and restarting
- **GIVEN** a childless block contains a valid empty 1 by 1 or multi-cell table without meaningful metadata
- **WHEN** it is settled by commit, activation of another block or navigation and the host restarts
- **THEN** the table and block SHALL survive with their dimensions and without synthetic placeholder text

#### Scenario: RBT24 Restore empty-leaf behavior after explicit table removal
- **GIVEN** the only structural content is an empty table and there are no descendants or meaningful metadata
- **WHEN** the last table is explicitly removed and the pass ends
- **THEN** the empty leaf SHALL be removed reversibly while an empty section alone SHALL retain its existing settlement behavior

### Requirement: Editor navigation uses shareable first-party page URLs
The editor SHALL address pages through first-party URLs and navigation controls SHALL be anchors
exposing those URLs, so that a user can copy, reload and share the address of the shown page.
In-app activation of such a control SHALL update the browser history without discarding the running
editor session, and traversing history SHALL restore the addressed view. Only addresses the editor
can resolve SHALL be handled in-app; anything else SHALL NOT be rewritten silently. Uncommitted
editing work SHALL be settled before the view changes, whatever caused the change, including
history traversal.

#### Scenario: Page control exposes an address
- **GIVEN** a saved page is offered in navigation
- **WHEN** its control is rendered
- **THEN** the control SHALL be an anchor carrying the address of that page

#### Scenario: Activation keeps the editor session
- **GIVEN** the editor shows one page
- **WHEN** the user activates another page's control without modifiers
- **THEN** the shown page SHALL change without a full document reload
- **AND** unsaved editing work SHALL be committed before the view changes

#### Scenario: History traversal restores the addressed view
- **GIVEN** the user visited three addresses in one session
- **WHEN** the user navigates back and then forward
- **THEN** the corresponding addressed views SHALL be restored in order

#### Scenario: Address survives reload
- **GIVEN** any resolvable page address
- **WHEN** the document is reloaded at that address
- **THEN** the same page SHALL be displayed after the reload

#### Scenario: Modifier clicks keep native semantics
- **GIVEN** a page control with an address
- **WHEN** the user activates it with a browser modifier or a non-primary button
- **THEN** the in-app history interception SHALL NOT swallow that activation

#### Scenario: Unresolvable address explains itself
- **GIVEN** an address whose page no longer exists
- **WHEN** it is opened
- **THEN** the editor SHALL state that the page was not found
- **AND** the address bar SHALL NOT be silently rewritten to another location

#### Scenario: Listing screen is not replaced by some page
- **GIVEN** a graph with at least one page and an address that does not address any page
- **WHEN** that address is opened
- **THEN** the listing of the addressed section SHALL be displayed
- **AND** no other page SHALL be substituted for the missing addressed page

### Requirement: Ordinary pages have a dedicated navigator
The editor SHALL offer a first-party ordinary-page navigator whose tree lists ordinary pages by
their stored titles and exposes their blocks as descendants, addressing each page by its own
address. Journal day pages SHALL NOT appear in this navigator. Creating a page from the editor
SHALL land on the created page's own address.

#### Scenario: Navigator lists real titles only
- **GIVEN** ordinary pages titled `Проект А` and `2026-10-26` plus a journal day for `2026-10-26`
- **WHEN** the ordinary-page navigator is opened
- **THEN** both ordinary titles SHALL be listed verbatim
- **AND** the journal day SHALL NOT be listed

#### Scenario: Blocks appear as descendants of their page
- **GIVEN** an ordinary page with a root block that has a child block
- **WHEN** the ordinary-page navigator is opened
- **THEN** the child block SHALL be presented under its parent block under the page

#### Scenario: Opening a page from the navigator
- **GIVEN** the ordinary-page navigator is open
- **WHEN** the user activates a listed page
- **THEN** that page's editable content SHALL be shown at the page's own address
- **AND** its title SHALL remain editable

#### Scenario: Creation lands on the new address
- **GIVEN** the editor is showing the journal feed
- **WHEN** the user creates a page named `Проект Б`
- **THEN** the created page SHALL be displayed at its own address
- **AND** the graph revision SHALL have advanced by that one creation operation

### Requirement: Application navigation bar spans the shell
The web shell SHALL render one horizontal navigation bar across the full application width ABOVE the
left sidebar as a left-pinned icon group (Toggle left sidebar, Go back, Go forward, Search — in that
order) and a right-pinned icon group (More, Toggle right sidebar — in that order). The bar hosts no
breadcrumbs and no persistent saved-state label: once every write is acknowledged the bar is silent,
and only transient activity («Сохранение…» while unacknowledged writes exist, «Загрузка…» before the
graph first answers) is announced there. The bar has no fixed height of its own — its height follows
from its buttons plus 2px vertical and 16px horizontal padding plus its own 1px bottom border
(add-sidebar-resize S16 superseded the former 8px vertical padding).

#### Scenario: Placement above the sidebar
- **GIVEN** the app shell is rendered
- **WHEN** the navigation bar and the sidebar are measured
- **THEN** the bar spans the viewport width at the top of the content area, and the sidebar begins no
  higher than the bar's bottom edge

#### Scenario: Group composition and order
- **GIVEN** the navigation bar is rendered
- **WHEN** its buttons are enumerated
- **THEN** the left group reads Toggle left sidebar, Go back, Go forward, Search, and the right group
  reads More, Toggle right sidebar

#### Scenario: Inert reserved controls
- **GIVEN** the right sidebar cycle has not started
- **WHEN** the shell renders the right group
- **THEN** Toggle right sidebar is visible but disabled

#### Scenario: The idle bar stays silent about saving
- **GIVEN** a page whose every draft has been committed to the graph
- **WHEN** the navigation bar is inspected
- **THEN** it holds no saved-state text such as «Все изменения сохранены»

#### Scenario: Bar height follows its content
- **GIVEN** the shell is rendered on a desktop viewport
- **WHEN** the navigation bar's box and its buttons are measured
- **THEN** the bar's height equals the button height plus 2px of vertical padding plus the 1px
  bottom border, with no fixed height applied

### Requirement: Document header carries the breadcrumbs
An open page or journal day SHALL show the navigation breadcrumbs in the document header, directly
above the page title, in the place of the former «СТРАНИЦА» eyebrow: a link to the namespace root
(«Страницы» for ordinary pages, «Журнал» for journal days) followed by the open document's display
title. The navigation bar hosts no breadcrumbs.

#### Scenario: Breadcrumbs on a page
- **GIVEN** an ordinary page is open
- **WHEN** its document header is inspected
- **THEN** it shows a link to the pages index followed by the page title, and the navigation bar
  contains no breadcrumb element

#### Scenario: Breadcrumbs on a journal day
- **GIVEN** a journal day is open
- **WHEN** its document header is inspected
- **THEN** it shows a link to the journal feed followed by the day's display title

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

### Requirement: Shell panes scroll independently
The shell SHALL lock itself to the viewport height and give the left sidebar and the main pane each
their own scrolling context with its own scrollbar, so that scrolling one pane never scrolls the other.

#### Scenario: Main pane scrolls alone
- **GIVEN** a page whose content exceeds the pane height
- **WHEN** the person scrolls inside the main pane
- **THEN** the main pane scrolls and the sidebar's scroll position does not change

#### Scenario: Sidebar scrolls alone
- **GIVEN** a sidebar whose content exceeds the pane height
- **WHEN** the person scrolls inside the sidebar
- **THEN** the sidebar scrolls and the main pane's scroll position does not change

### Requirement: Page export lives in the More menu
The More control SHALL open a dropdown menu of two groups separated by a horizontal divider — page
export in the upper group and a settings entry in the lower group — with export performing the same
markdown export the article toolbar button performed, and the menu closing on Escape and outside
presses. The article toolbar no longer hosts the export control.

#### Scenario: Menu structure
- **GIVEN** the navigation bar is rendered
- **WHEN** More is pressed
- **THEN** the menu opens with an upper group containing «Экспорт страницы» and a lower group
  containing «Настройки», separated by a divider, and More reports the expanded state

#### Scenario: Export from the menu
- **GIVEN** an open page and the More menu open
- **WHEN** «Экспорт страницы» is chosen
- **THEN** the markdown file download for the page is offered exactly as the former toolbar button did,
  and the menu closes

#### Scenario: Menu dismissal
- **GIVEN** the More menu is open
- **WHEN** the person presses Escape or clicks outside the menu
- **THEN** the menu closes without performing any action

#### Scenario: Settings entry opens the settings screen
- **GIVEN** the More menu is open
- **WHEN** the lower group is inspected
- **THEN** «Настройки» is an enabled anchor carrying the first-party /settings address
- **AND** pressing it addresses /settings and shows the settings screen (add-sidebar-resize S14
  superseded the former inert placeholder)

### Requirement: Zoom relayouts the whole shell at every level
The pinned renderer zoom contract is unchanged (CSS `zoom` on `<html>`, persisted 0.1-grid level in
[0.5..2.0]). At every stored level the shell SHALL recalculate its dimensions from the real window:
viewport-height rules are compensated by the same level so no shell part is clipped above level one
and no dead band appears below it, fixed overlays keep clear of the navigation bar, and ctrl+wheel
deltas SHALL accumulate so one classic wheel notch moves the level by exactly one 0.1 step.

#### Scenario: Shell fills the viewport at zoom above one
- **WHEN** the zoom level is raised to 1.3
- **THEN** the app shell's rendered height equals the window inner height within 2px
- **AND** the document element reports no vertical overflow beyond the window

#### Scenario: No dead band at zoom below one
- **WHEN** the zoom level is lowered to 0.7
- **THEN** the app shell's rendered height still equals the window inner height within 2px

#### Scenario: Trackpad wheel deltas accumulate into grid steps
- **WHEN** twelve ctrl+wheel events with deltaY 25 arrive over the content
- **THEN** the level moved by exactly two 0.1 steps, not by twelve

#### Scenario: Pointer-to-caret mapping stays exact under zoom
- **WHEN** a text block is activated by clicking the middle of its rendered text at zoom 1.3
- **THEN** the editor caret lands within two logical characters of the clicked position

### Requirement: The journal feed owns the pane with operator geometry
The `/journal` screen SHALL span the full width and height of the main pane (no max-width constraint
and no right-side void) and SHALL be padded 20px on top, right and bottom with 28px on the left.
Ordinary-page listings are not affected by this geometry change.

#### Scenario: Feed pane spans the whole main width
- **WHEN** the journal feed is open
- **THEN** the feed container's horizontal padding is 28px left and 20px elsewhere
- **AND** the feed's right edge reaches the main pane's right padding boundary with no empty column behind it

### Requirement: Journal feed entries collapse behind chevron controls
Feed entries SHALL reveal their content only on request: every entry starts collapsed, a22px button left of the date toggles that single entry, and the expand-all control directly under the «Журнал» title expands every entry at once, flipping to a collapse-all affordance while everything is open. Both controls SHALL use the same filled directional arrow as other navigation/disclosure buttons, rotated for their state. Expansion is renderer view state and never produces a graph transaction.

#### Scenario: Entries start collapsed and unfold individually
- **WHEN** the journal feed lists days with blocks
- **THEN** no entry shows block content before its fold button is pressed
- **AND** pressing one entry's fold reveals exactly that entry's block list

#### Scenario: Раскрыть всё opens every entry at once
- **WHEN** the «Раскрыть всё» control under the screen title is pressed
- **THEN** every listed entry shows its block content and the control reads «Свернуть всё»
- **AND** pressing it again collapses every entry back

### Requirement: Journal dates carry the calendar glyph
A decorative calendar icon SHALL precede each feed entry's date link and the static date title on a
journal day page, matching the Logseq journal identity; the date text remains the accessible name
and the link href semantics do not change.

#### Scenario: Calendar glyph precedes the feed date
- **WHEN** the journal feed lists an entry
- **THEN** the date link renders a calendar icon before the formatted date text

#### Scenario: Calendar glyph precedes the day title
- **WHEN** a journal day page is open
- **THEN** the static date heading renders a calendar icon before the formatted date text

### Requirement: The block gutter aligns bullets to the left edge
On ordinary-page and event-field document canvases (canonical journal-day basic blocks use the Unit Card interaction surface below) the bullet button of a top-level block SHALL start exactly at the 28px left
content edge, nested rows keep their relative indent, and a parent block's fold chevron SHALL be a
22px control hanging in the left margin strictly before the bullet boundary at every depth.

#### Scenario: Bullet column starts at the document's left edge
- **GIVEN** an ordinary page
- **WHEN** that page shows its top-level blocks
- **THEN** the first bullet button's left edge sits within 1px of the 28px content boundary

#### Scenario: Fold chevron hangs left of the bullet boundary
- **GIVEN** an ordinary page
- **WHEN** a block holds children
- **THEN** its fold button is 22px wide and its right edge stays before that row's bullet's left edge

### Requirement: Read-only blocks render the same formatting as the editor
A block outside the editing pass SHALL render its canonical rich document — marks, headings, hard
breaks, editor-native lists and quotes, domain tables/columns/details — with the same visual
vocabulary the open editor uses, through element rendering only (no HTML string enters the DOM).
Full view SHALL preserve all formatting and visible content; an explicitly folded view SHALL use
the safe first-row projection defined by individual content folding. The read-only surface keeps
its wrapper contract so activation and logical caret translation remain correct in either view.

#### Scenario: Bold survives leaving the block
- **GIVEN** the block's individual content preference is full view
- **WHEN** bold formatting is applied to a selection and the editing pass ends
- **THEN** the read-only surface renders that run with computed font-weight of at least 600

#### Scenario: Line breaks survive leaving the block
- **GIVEN** the block's individual content preference is full view
- **WHEN** a multi-line block leaves the editing pass
- **THEN** the read-only surface renders the same number of visible lines with a hard break

#### Scenario: Markup typed into a block stays literal text
- **GIVEN** a block in either individual content view
- **WHEN** a block's content contains script-tag markup
- **THEN** the read-only surface presents it as inert text without creating elements from it

#### Scenario: Compact viewing never changes the rich document
- **GIVEN** a multi-line rich block in full view
- **WHEN** it is folded, expanded and re-activated without an edit
- **THEN** the persisted document SHALL remain byte-for-byte unchanged
- **AND** full view SHALL recover every line and supported mark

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

### Requirement: The calendar strip shows as many months as fit
The journal calendar area SHALL render a strip of month boxes driven by the sidebar's width: one
month when only one fits, current plus next when two fit, previous, current and next when three
fit. All months share ONE header — the singular cursor label and the same previous/next buttons —
and each box keeps its full content visible (no clipped stationary months). At the default sidebar
width this renders exactly today's single full-width calendar.

#### Scenario: One month at the default width
- **WHEN** the sidebar sits at its default width
- **THEN** exactly one calendar month renders, filling the panel content width like before the
  strip existed

#### Scenario: Two months once the width allows it
- **WHEN** the sidebar is dragged wide enough for two months but not three
- **THEN** exactly the current and the next month render side by side

#### Scenario: Three months at wide widths
- **WHEN** the sidebar is dragged wide enough for three months
- **THEN** exactly the previous, current and next month render side by side

#### Scenario: Navigation stays a single shared header
- **WHEN** several months are visible at once
- **THEN** there is still exactly one cursor label and exactly one pair of previous/next month
  buttons, and they shift every visible month together

#### Scenario: Every visible month carries its own title
- **WHEN** the strip shows one or more month boxes
- **THEN** each box shows a visible title naming that box's own month in the journal month format,
  so no visible month is left unlabelled

### Requirement: Settings gathers view preferences and storage facts
A settings screen lives at the first-party `/settings` address and SHALL open from the More menu's
«Настройки» entry. It stacks the journal date format control (with the same behavior it had in the
sidebar: choices restyle day pages through the display setting, persist locally, and never touch
the graph) and the local-storage facts that used to sit in the sidebar footer.

#### Scenario: The More menu opens the settings screen
- **WHEN** the user opens the More menu and presses «Настройки»
- **THEN** the shell addresses `/settings` and shows the settings screen

#### Scenario: The journal date format is chosen in Settings
- **WHEN** a journal day is open and the user switches the date format on the settings screen
- **THEN** returning to the day shows the new presentation while the stored page keeps its
  canonical ISO title, no graph revision is produced, and the choice survives a reload

#### Scenario: Storage facts live on the settings screen, not in the sidebar
- **WHEN** the settings screen is shown
- **THEN** it carries the local-graph line with its status dot and the «данные хранятся на этом
  компьютере» note, and the sidebar footer no longer shows them

### Requirement: The top bar hugs its content
The navigation bar SHALL keep a 2px vertical padding, so its rendered height follows its content — the
buttons it wraps plus that padding and its bottom border — and the height variable the
expanded-block overlay anchors to stays in step with the real bar height.

#### Scenario: A 2px vertical padding with the height variable in step
- **WHEN** the shell renders at desktop width
- **THEN** the bar's computed vertical padding is exactly 2px, its rendered height equals its
  buttons plus that padding plus its bottom border, and the height variable reports the same number

### Requirement: The main pane never scrolls horizontally
The main pane SHALL never present a horizontal scrollbar, whatever its content does: content wider
than the pane is clipped, and horizontal wheel input cannot scroll it.

#### Scenario: An unbreakable token cannot widen the pane
- **WHEN** a committed block contains one very long unbroken token
- **THEN** the main pane's computed horizontal overflow is hidden and horizontal wheel input leaves
  its scroll position at zero

### Requirement: Block contour is invisible in view mode and sage in edit mode

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
Every block carries a 1px outline at all times. Outside an editing pass the outline SHALL be
painted in the page background color, so it is effectively invisible while still reserving its
space. Entering an editing pass SHALL repaint that same 1px contour in rgb(89, 122, 97).

#### Scenario: View mode contour matches the background
- **WHEN** a committed block is displayed outside any editing pass
- **THEN** the editor menu is not rendered anywhere for that block
- **AND** the block's computed outline width is 1px and its color equals the page background color

#### Scenario: Editing pass repaints the contour
- **WHEN** a block enters its editing pass
- **THEN** its computed outline width stays 1px and its color becomes exactly rgb(89, 122, 97)

### Requirement: The editor menu is hidden by default and toggled layout-independently
A block that enters its editing pass SHALL show no editor menu until the user asks for it.
Ctrl+Shift+P SHALL toggle the menu for the block being edited, recognized by the physical key
position of P, so the shortcut works identically on any installed keyboard layout.

#### Scenario: Entering a block leaves the menu closed
- **WHEN** a read-only block is activated into its editing pass
- **THEN** no editor menu is visible for that block

#### Scenario: Ctrl+Shift+P shows and hides the menu
- **GIVEN** a block is being edited
- **WHEN** Ctrl+Shift+P is pressed twice
- **THEN** the menu appears after the first press and disappears after the second

#### Scenario: The shortcut ignores the character layer
- **GIVEN** a block is being edited
- **WHEN** a key event arrives whose physical code is KeyP with Ctrl and Shift held but whose
  produced character belongs to a non-English layout (for example «З»)
- **THEN** the menu toggles exactly as with the English layout

### Requirement: The shown menu owns the top of the edited block

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
When shown, the menu SHALL sit inside the top of the edited block, horizontally centered: its
top edge SHALL be offset from the block's outer top edge by exactly the block's corner radius
plus the contour width, placing it directly beneath the block's rounded corners; its width SHALL
equal the block's width minus the two contour widths, so its side edges touch the contour's
inner edge without covering the contour line. The menu is one text line tall — the edited
block's own line height — and occupies flow space: showing it SHALL shift the block's first line
down by exactly the menu height plus the menu's top offset from the block, and hiding it SHALL
return that line to its former position.

#### Scenario: Geometry of the open menu
- **WHEN** the menu is shown for a block being edited
- **THEN** its top edge sits the block's corner radius plus the contour width below the block's
  outer top edge, directly beneath the block's corner curvature
- **AND** its width equals the block's width minus the two contour widths, its left and right
  edges flush with the contour's inner edges — horizontally centered
- **AND** its height differs from the edited block's computed line height by no more than 1px
- **AND** its bottom edge sits directly above the block's first text line

#### Scenario: Showing the menu pushes the first line down
- **GIVEN** the caret sits on the first line of a block being edited
- **WHEN** the menu is shown
- **THEN** that line's vertical position increases by exactly the menu height plus the menu's
  top offset from the block
- **AND** hiding the menu restores the line to its former position

### Requirement: Text never hides beneath the shown menu
If the edited content has scrolled past the top of the visible pane area, the shown menu SHALL pin
to that visible boundary and remain visible. While the menu is shown, caret movement SHALL never
place the caret or its current line under the menu: the text scrolls down by whole lines just
enough to keep the caret at or below the menu's bottom edge.

#### Scenario: The menu pins to the visible boundary
- **GIVEN** a block taller than the visible pane area with its menu shown
- **WHEN** the pane is scrolled so the block's top edge is above the visible boundary
- **THEN** the menu remains fully visible with its top edge at the pane's visible boundary

#### Scenario: Moving the caret up under the menu keeps it visible
- **GIVEN** the menu is pinned at the visible boundary over a tall block
- **WHEN** the caret is moved upward toward and past the region beneath the menu
- **THEN** the text scrolls down just enough that the caret's line stays entirely below the menu's
  bottom edge
- **AND** at no moment does the caret rest underneath the menu

### Requirement: The menu lives only inside the editing pass

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
An editing pass ends when the user commits it or when focus leaves the edited surface for an
element outside that block. When a pass ends, the editor menu SHALL not remain rendered; any
later entry into an editing pass — including re-entering the very block that was left with the
menu shown — SHALL start with the menu closed. Focus landing within the edited block's own wrap
(the menu's buttons) SHALL NOT end the pass.

#### Scenario: Clicking another element closes the menu and ends the pass
- **GIVEN** a block is being edited with the menu shown
- **WHEN** focus moves to an element outside the block (for example the page search field)
- **THEN** the menu is not rendered anymore
- **AND** the block has left its editing pass: the surface is read-only again and its contour is
  repainted in the page background color

#### Scenario: Re-entering the same block starts with the menu closed
- **GIVEN** an editing pass ended while the menu was shown
- **WHEN** that same block is activated into a new editing pass
- **THEN** no editor menu is visible for it

#### Scenario: Using the menu's own buttons does not end the pass
- **GIVEN** a block is being edited with the menu shown
- **WHEN** one of the menu's buttons is pressed
- **THEN** the block is still in its editing pass and the menu remains available

### Requirement: Focus survives application switches and follows in-app navigation

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
While the user navigates between the application's own elements, the focus styles SHALL move off
the previously focused element onto the newly focused one. Switching to another application SHALL
NOT change anything inside the application: the editing pass, the shown menu, the element states
and the focus styles SHALL stay untouched — a focus loss that carries no new in-application
target (a window deactivation, which is also how the Electron developer tools take focus) SHALL
be treated as an application switch, never as the end of the editing pass. Returning to the
application SHALL restore focus to the element that owned it before the switch whenever that
element is still available and focus has not been taken by another control. The switch contract
SHALL hold for every focusable element of the application, with the editor menu shown or hidden:
across the whole switched-away interval the held element's focus styles SHALL keep painting
exactly as before the switch — a real deactivation stops the browser's own :focus matching, and
the element regains real focus on return under the same availability and not-taken conditions.

#### Scenario: Navigating between elements moves the focus styles
- **GIVEN** an element holds the focus styles (an active editing pass)
- **WHEN** the user navigates to another element of the application
- **THEN** the previous element loses its focus styles and the new element gains them

#### Scenario: Switching to another application changes nothing
- **GIVEN** a block is being edited with the menu shown
- **WHEN** the application window is deactivated — a focus loss with no in-application target,
  whether by switching to another application or to the Electron developer tools
- **THEN** the editing pass continues, the menu stays shown, and the block keeps its focus styles

#### Scenario: Returning restores focus to the still-available element
- **GIVEN** a pass was active before the switch and the window focus dropped while inactive
- **WHEN** the application window is activated again
- **THEN** focus returns to the edited surface while it is still available and the menu stays
  shown
- **AND** focus is never stolen from another control that holds it at that moment

#### Scenario: Switching with the menu closed keeps the block's contour and background
- **GIVEN** a block is being edited with the menu hidden
- **WHEN** the application window is deactivated — the same targetless focus loss
- **THEN** the block's contour stays painted rgb(89, 122, 97) and its background stays
  rgb(242, 245, 238) through the whole switched-away interval, exactly as when the menu is shown

#### Scenario: Every focused element keeps its styles and regains focus on return
- **GIVEN** any focusable element of the application holds focus (for example the page search
  field)
- **WHEN** the application window is deactivated and activated again
- **THEN** the element's focus styles stay painted unchanged through the switched-away interval
- **AND** focus returns to that element while it is still available and has not been taken by
  another control

### Requirement: The shown menu is an integral element of the edited block

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
While shown, the menu SHALL render inside the edited block's own visual box: the block's 1px
contour wraps the menu together with the text surface as one outline, the menu SHALL never paint
over that contour line — its side edges touch the contour's inner edge from inside — and all four
of the menu's corners SHALL be square, because the panel begins exactly where the block's rounded
corners end. The menu row SHALL keep the push-down contract of the flow geometry requirement.
Pressing menu background SHALL retain the text surface's DOM focus. Labelled keyboard-accessible
formatting/section controls SHALL be allowed to receive DOM focus without ending the editing pass,
losing the logical text selection or changing another block's target. Applying their action SHALL
return focus to the mapped text selection. This narrow TESSERA-FOCUSABLE-RICH-MENU decision
supersedes the former blanket prohibition on menu DOM focus; all geometry and other focus rules remain.

#### Scenario: One contour wraps the menu and the text
- **GIVEN** a block is being edited with the menu shown
- **THEN** the block's editing container carries the 1px contour painted rgb(89, 122, 97)
- **AND** the text surface paints no outline of its own — computed outline-style none, not an
  outline merely repainted into the background color: the surface spans the container's full
  interior, so any positive-width outline of its own coincides with the container's border box
  on the sides beneath the menu row and on the bottom edge, painting over the contour there

#### Scenario: The menu's corners are square beneath the block's rounded corners
- **GIVEN** a block is being edited with the menu shown
- **WHEN** the computed corner radii are compared
- **THEN** all four of the menu's corner radii are 0 while the edited block's radius stays 5px
- **AND** the menu's top edge lies exactly one block-radius below the contour's inner top edge,
  clear of the block's corner-curvature zone

#### Scenario: The contour line is never covered
- **GIVEN** a block is being edited with the menu shown
- **THEN** the menu's bounding box lies within the editing container's border box on every side,
  so the 1px contour drawn outside that box stays fully visible around the menu row too
- **AND** the menu's left and right edges are flush with that box's edges — the horizontal
  clearance on each side is below 1px — so the panel spans the full interior between the
  contour lines

#### Scenario: Pressing the menu row itself keeps the editing pass intact
- **GIVEN** a block is being edited with the menu shown
- **WHEN** the user presses the menu row's background (not one of its buttons)
- **THEN** the edited surface keeps DOM focus, the pass continues, and the menu stays shown

#### Scenario: Escape closes only the menu
- **GIVEN** a block is being edited with the menu shown
- **WHEN** Escape is pressed
- **THEN** the menu hides while the block remains in its editing pass
- **AND** Ctrl+Shift+P shows the menu again in the same pass

### Requirement: Escape removes an empty childless block and releases focus
With no inner table popup/range selection and the block menu closed, Escape in an editing pass without content SHALL end the pass and release focus; a childless block SHALL be removed by reversible empty-leaf settlement unless it contains a validated rich table or an existing meaningful-metadata exception. A block with children SHALL remain. A table SHALL count as content even when its cells have no text. With the block menu shown, Escape SHALL close only that menu and retain the pass. A block with content SHALL NOT change structurally merely from Escape.

#### Scenario: Escape removes an empty childless block
- **GIVEN** an edited block with no content, table, children or meaningful metadata and closed menus
- **WHEN** Escape is pressed
- **THEN** the pass SHALL end, focus SHALL release, the block SHALL be removed and one undo SHALL restore it

#### Scenario: Escape keeps an emptied block that still has children
- **GIVEN** an edited text-empty block has children and closed menus
- **WHEN** Escape is pressed
- **THEN** the pass SHALL end with children and parent/order retained

#### Scenario: Escape with the open menu closes only the menu
- **GIVEN** an open block editing menu
- **WHEN** Escape is pressed
- **THEN** only the menu SHALL close and the block SHALL not be deleted

#### Scenario: Escape leaves a non-empty block intact
- **GIVEN** a block contains text or a validated empty table and no open popup/range/menu
- **WHEN** Escape is pressed
- **THEN** the block SHALL remain without a structural removal

### Requirement: A click outside the block ends the editing pass
While an editing pass is open, pressing the primary pointer button anywhere inside the
application outside the edited block's wrap SHALL end the pass and return the block to reading
mode through the ordinary commit-loss path, so an uncommitted draft travels the save queue; no
limbo state without a caret SHALL remain. The menu row and its buttons live inside the wrap and
keep the pass. Switching away from the application without a pointer press inside it SHALL NOT
end the pass — the standing application-switch focus contract is untouched.

#### Scenario: A click on empty page space ends the pass
- **GIVEN** an editing pass over a block with content
- **WHEN** the primary pointer button is pressed on a non-focusable area of the page outside the
  block's wrap
- **THEN** the pass ends and the block renders read-only with its content, no longer holding an
  editing surface or a held-focus mirror

#### Scenario: A click outside with the menu shown closes the menu together with the pass
- **GIVEN** an editing pass with the editor menu shown
- **WHEN** the primary pointer button is pressed outside the block's wrap
- **THEN** the menu hides as the pass ends, leaving the block in reading mode

#### Scenario: An uncommitted draft survives the outside click
- **GIVEN** an editing pass over a block where text was typed without committing
- **WHEN** the primary pointer button is pressed on a non-focusable area of the page outside the
  block's wrap
- **THEN** the read-only block shows the typed content — the draft committed through the save
  queue exactly like a commit-loss exit

### Requirement: Pass switches keep block geometry at any nesting depth

Scope clarification: the existing visual gutter, contour and menu-container geometry scenarios below apply to ordinary pages and event fields. For the plain block list of a canonical journal day, TESSERA-BASIC-JOURNAL-BLOCKS explicitly replaces those visual details with the basic journal requirements below. Editing, menu/caret identity, lossless content, save/focus behavior and non-overlapping row geometry remain mandatory in both presentations. A journal chosen-height preview clips only its own read surface and occupies that chosen height; full and editing modes retain complete content height.
When an editing pass ends — by clicking another block, by the outside-click exit, or otherwise —
the former block's read-only surface SHALL render every visual line of its content inside its
own row box: no imperative or leftover style may clip it, and its row SHALL occupy the full
height of that content so that following rows (children included, at any nesting depth) never
paint over it. Within an open pass, showing or hiding the editor menu SHALL NOT rebuild the
editing surface — the element owning the caret keeps its DOM identity across the menu toggle.

#### Scenario: Entering a child from a parent pass with the shown menu keeps the parent's height
- **GIVEN** an editing pass over a multi-line parent block with children and the editor menu
  shown
- **WHEN** the primary button clicks one of its child blocks below
- **THEN** the parent renders read-only at the full height of all its lines — its read surface
  is not clipped to one line height
- **AND** every child row sits entirely below the parent's painted content, covering nothing

#### Scenario: The outside-click exit with the shown menu keeps the same geometry
- **GIVEN** an editing pass over a multi-line block with the editor menu shown
- **WHEN** the primary pointer button is pressed on empty page space outside the block's wrap
- **THEN** the read-only block keeps the full height of all its lines after the pass ends

#### Scenario: No clipped read surface remains anywhere on the page after a pass switch
- **GIVEN** nested blocks several levels deep where an ancestor holds the editor menu shown
- **WHEN** the primary button clicks a block in another branch of the tree
- **THEN** every row on the page satisfies its own content height — no read surface reports
  content taller than its visible box, and no two rows overlap vertically

#### Scenario: Toggling the menu inside a pass keeps the editing surface
- **GIVEN** an editing pass over a block with the caret placed in typed text
- **WHEN** Ctrl+Shift+P shows the menu and then hides it again
- **THEN** the editing surface keeps the same DOM element and the caret stays where it was

#### Scenario: Returning to a folded preference keeps children below the preview
- **GIVEN** a multi-line parent with a folded viewing preference and visible children
- **WHEN** its editing pass ends by activating one of those children
- **THEN** the parent's own read surface SHALL occupy one preview row
- **AND** every visible child SHALL start below that row with no overlap
- **AND** expanding the parent SHALL restore full height without clipping or covering children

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

### Requirement: Navigation and disclosure buttons share one rotated arrow
Application navigation/disclosure buttons SHALL render the operator-supplied filled right-arrow SVG geometry, with viewBox0 0 192 512, currentColor fill and evenodd path rule. Left/down/up states SHALL rotate that same geometry rather than replace it. This covers history, previous/next month, feed entry/all, block descendants, individual block content, project tree and universal fields. Buttons SHALL retain their accessible names, keyboard activation, actions, disabled states and existing slot geometry. Native browser dropdown arrows and native disclosure markers are excluded by explicit operator decision. The icon SHALL be decorative and SHALL NOT add a focus stop or change graph state.

#### Scenario: Direction changes retain the arrow geometry
- **GIVEN** a directional navigation or disclosure button
- **WHEN** its direction is right, down, left or up
- **THEN** the same SVG path SHALL be used with rotation0,90,180 or270 degrees respectively
- **AND** the SVG SHALL be decorative and inherit currentColor

#### Scenario: Disclosure changes rotate without replacing the icon
- **GIVEN** project, field, content and journal disclosure controls
- **WHEN** the user toggles them with pointer or keyboard
- **THEN** their existing visibility actions SHALL occur and the same arrow geometry SHALL rotate
- **AND** the graph revision, UUIDs and documents SHALL remain unchanged

### Requirement: Individual content folding is independent of the block tree
The DB-graph editor SHALL fold only the addressed block's own content. Descendant visibility, order and individual view preferences SHALL remain unchanged. Existing tree controls SHALL retain their behavior. This is the explicit product extension `TESSERA-INDIVIDUAL-BLOCK-FOLDING`, not a legacy file-graph compatibility claim.

#### Scenario: Folding a parent leaves descendants visible
- **GIVEN** a multi-line parent with a visible expanded child, a folded child and a visible grandchild
- **WHEN** the parent's individual content control is activated
- **THEN** only the parent's own surface SHALL become a one-row preview
- **AND** every previously visible descendant SHALL remain visible with its previous content view preference
- **AND** parentage, order and UUIDs SHALL remain unchanged

#### Scenario: Revealing a tree retains individual content preferences
- **GIVEN** the existing tree control hides descendants with different individual content preferences
- **WHEN** that existing tree control reveals the descendants again
- **THEN** those preferences SHALL still apply
- **AND** no individual content preference SHALL have changed merely because of tree visibility

### Requirement: Content determines whether an individual folding control exists
An empty or single-row text block that fits the available width SHALL have no individual folding control, even if it has children. A single logical text row that overflows SHALL be foldable. Multiple logical rows or non-inline rich content SHALL be foldable irrespective of first-row width. Soft wrapping SHALL NOT turn one logical row into multiple logical rows.

#### Scenario: Short leaf has only one presentation
- **GIVEN** a short single-row leaf that fits its available width
- **WHEN** the block is viewed
- **THEN** its whole content SHALL be shown without an individual folding control

#### Scenario: Short parent still has no content folding control
- **GIVEN** a short parent row that fits its width and has children
- **WHEN** the parent is viewed
- **THEN** no individual content folding control SHALL appear
- **AND** the existing left tree control SHALL remain available independently

#### Scenario: Long single row is foldable
- **GIVEN** one paragraph without an explicit break whose text exceeds the available width
- **WHEN** the block is viewed in its folded preference
- **THEN** one visual row SHALL be shown with a right-edge `arrow-right` control
- **AND** activating that control SHALL show all text with wrapping in the available width

#### Scenario: Multi-row content takes priority over horizontal overflow
- **GIVEN** a block with multiple paragraphs or a hard break and a first row that also exceeds the width
- **WHEN** the block is viewed folded
- **THEN** its right-edge control SHALL use `chevron-down`
- **AND** no second horizontal expansion control SHALL appear

#### Scenario: Internal rich containers are content rather than graph children
- **GIVEN** a block with an internal list, quote, code block, table, columns, details, image or attachment
- **WHEN** its content is classified for individual folding
- **THEN** that content SHALL be foldable without requiring any graph child block
- **AND** no structural block SHALL be created by folding

### Requirement: Folded previews preserve a safe first-row projection
A folded surface SHALL show the first logical row, keeping supported inline formatting, clipped to one visual row with space reserved for its control. Structural content and opaque nodes SHALL use a readable first-row text or node-label projection. Empty leading rows SHALL remain empty. Previewing SHALL NOT change the canonical document or insert document strings as HTML.

#### Scenario: Marked first row remains marked
- **GIVEN** a multi-line document beginning with supported bold, italic, highlight and styled text runs
- **WHEN** it is folded
- **THEN** those first-row runs SHALL retain their supported formatting
- **AND** expanding SHALL restore the full original content and formatting

#### Scenario: Opaque and nontext content remain identifiable
- **GIVEN** a block starting with an unknown rich node, image or attachment
- **WHEN** it is folded
- **THEN** a readable first-row projection or an accessible node label SHALL identify its content
- **AND** expanding and saving SHALL preserve the original node

#### Scenario: Initial empty row is not silently removed
- **GIVEN** a document with an empty first paragraph followed by non-empty content
- **WHEN** it is folded
- **THEN** its preview SHALL retain the empty first row and a visible expansion control
- **AND** expanding SHALL show the original empty row and following content

#### Scenario: Markup stays inert in the compact surface
- **GIVEN** content containing script-tag text
- **WHEN** its compact preview is rendered
- **THEN** that text SHALL remain inert and SHALL NOT create script or markup elements

### Requirement: Folding controls are stable and accessible
A foldable block SHALL expose a labeled right-edge button for its own content: `arrow-right` for folded single-row overflow, `chevron-down` for folded multi-row content, and `chevron-up` for the expanded view. The button SHALL expose current expansion and control only the content surface. It SHALL remain available without hover and SHALL NOT activate text editing when used.

#### Scenario: Pointer expansion does not open the editor
- **GIVEN** a folded block outside editing
- **WHEN** its right-edge button is clicked
- **THEN** the full content SHALL appear with `chevron-up` and current expanded accessibility state
- **AND** no editing pass, caret activation or content save SHALL be initiated

#### Scenario: Keyboard activation targets the same button
- **GIVEN** keyboard focus on the individual folding button
- **WHEN** Enter or Space is pressed
- **THEN** only that block's own content preference SHALL toggle
- **AND** keyboard focus SHALL remain on its control

### Requirement: Individual content controls and editor menu use separate contexts
The individual content button SHALL be available only in read-only view. Activating editing SHALL reveal all content and hide that button. Ctrl+Shift+P SHALL toggle the existing full-width top editor menu only within the editing pass. Closing the menu SHALL keep the pass fully expanded. Ending the pass SHALL close the menu and restore the prior content preference and its applicable control.

#### Scenario: Editing without the menu has no folding button
- **GIVEN** a folded read-only block with a right-edge content button
- **WHEN** its text is activated for editing
- **THEN** its entire content SHALL become editable and the content folding button SHALL be absent
- **AND** the editor menu SHALL initially be hidden

#### Scenario: Opening the menu preserves the full editing surface
- **GIVEN** an editing pass over a block with a folded viewing preference
- **WHEN** Ctrl+Shift+P opens the editor menu
- **THEN** the menu SHALL occupy the existing full-width top row inside the block and retain its sticky behavior
- **AND** editable text SHALL be laid out below the menu with its caret reachable
- **AND** the content folding button SHALL remain absent

#### Scenario: Closing the menu does not end the expansion override
- **GIVEN** an active pass with the editor menu open
- **WHEN** Ctrl+Shift+P closes the menu
- **THEN** the entire content SHALL remain expanded and editable with its caret and DOM identity preserved
- **AND** no content folding button SHALL appear until the pass ends

#### Scenario: Leaving editing closes the menu and restores the content control
- **GIVEN** a folded viewing preference and an editing pass with its menu open
- **WHEN** the pass ends by commit or an outside click
- **THEN** the menu SHALL disappear and the own-content preview SHALL return with its right-edge control
- **AND** visible children SHALL retain their independent states and stay below the preview

### Requirement: The individual folding shortcut acts only in view context
`Ctrl+Shift+Space` SHALL toggle own-content viewing for one selected foldable block or the focused individual folding button, with the button target taking precedence. It SHALL NOT handle the shortcut inside editable text, for an ambiguous selection, or for a non-foldable block. Native shortcut behavior outside a valid view target SHALL remain untouched.

#### Scenario: One selected parent toggles only its own content
- **GIVEN** one selected multi-line parent outside editing
- **WHEN** Ctrl+Shift+Space is pressed
- **THEN** its own content preference SHALL toggle
- **AND** visible children SHALL retain their view preferences

#### Scenario: Editing and ambiguous selection do not receive the view shortcut
- **GIVEN** editable text owns focus, or several blocks are selected, or the sole target is not foldable
- **WHEN** Ctrl+Shift+Space is pressed
- **THEN** no content or tree view preference SHALL be changed
- **AND** the folding command SHALL NOT cancel the keyboard event

### Requirement: Editing temporarily overrides individual folding
Activating a block for editing SHALL reveal its complete content without changing its stored view preference. Content folding SHALL be unavailable during the editing pass. Autosave SHALL NOT end this override. Leaving the pass SHALL apply the prior preference to the final draft or committed content using the existing save and failure contract.

#### Scenario: A folded block opens fully for editing and folds back afterwards
- **GIVEN** a folded multi-line block
- **WHEN** its text surface is activated, edited and the pass is ended
- **THEN** editing SHALL show the entire content and preserve logical caret addressing
- **AND** the resulting read-only surface SHALL return to its folded preference
- **AND** any visible children SHALL remain in their own previous states

#### Scenario: Autosave does not refold the editor
- **GIVEN** an active editing pass over a block whose viewing preference is folded
- **WHEN** automatic persistence succeeds while the pass remains open
- **THEN** the whole editing surface SHALL remain open with its caret preserved

#### Scenario: A rejected save retains the recoverable draft
- **GIVEN** a folded preference and an editing draft rejected by the worker
- **WHEN** that editing pass ends
- **THEN** the failure and recovery path SHALL remain visible through the existing save-status channel
- **AND** any read-only preview SHALL use the retained draft without claiming it was saved

#### Scenario: Untouched confirmation reveals a newer canonical document
- **GIVEN** a folded multi-line block opened for editing without local content changes
- **WHEN** a newer foreign canonical document reaches that renderer and Ctrl+Enter ends the pass
- **THEN** the newer canonical document SHALL remain unchanged
- **AND** the folded preview SHALL show the newer first row with the stored preference retained
- **AND** the editor DOM and caret SHALL remain unchanged until the pass ends

### Requirement: Individual content preferences are local and durable across navigation
Own-content preferences SHALL be local view state keyed by block UUID and independent of tree and fullscreen state. Unconfigured blocks SHALL default to full view. Navigation, reload and supported session restoration SHALL preserve preferences for live blocks. Toggling SHALL NOT issue a graph command, change the graph revision, enter graph undo history, or synchronize a graph transaction.

#### Scenario: Toggling never writes the graph
- **GIVEN** a saved block and a captured graph revision, content and structure
- **WHEN** its own-content view is toggled twice
- **THEN** those graph values SHALL remain identical
- **AND** zero graph commands or graph undo operations SHALL be emitted

#### Scenario: Old sessions and newly created blocks open fully
- **GIVEN** a session without individual folding preferences or a newly created block
- **WHEN** the page is opened
- **THEN** those blocks SHALL default to full-content view
- **AND** existing tree-collapse preferences SHALL retain their meaning

#### Scenario: Reload restores live preferences independently
- **GIVEN** folded and expanded content preferences, a separate collapsed tree and a fullscreen preference
- **WHEN** the session is restored after navigation or reload
- **THEN** live blocks SHALL recover those independent preferences
- **AND** a restored editing pass SHALL still reveal its complete content
- **AND** deleted block identities SHALL NOT prevent opening the page

#### Scenario: Fullscreen temporarily reveals all own content
- **GIVEN** a folded individual preference
- **WHEN** the existing fullscreen control is opened and then closed
- **THEN** fullscreen SHALL show the whole content with its existing scrolling behavior
- **AND** closing SHALL restore the previous individual preference without changing tree state

#### Scenario: Unavailable local storage does not block use
- **GIVEN** local preference storage rejects a write
- **WHEN** a block's individual content view is toggled
- **THEN** the in-memory preference SHALL still apply and editing SHALL remain available
- **AND** no graph write SHALL be used to persist that preference

#### Scenario: Invalid restored preferences fall back safely
- **GIVEN** a stored session with malformed individual preference data
- **WHEN** restoration validates it
- **THEN** the editor SHALL open with safe default view state
- **AND** stored graph content SHALL NOT be changed or removed

### Requirement: Content classification follows current layout and authoritative data
Classification SHALL update when content, available width, nesting indentation, sidebar size, UI zoom or fonts change, without changing the stored preference. One-row overflow SHALL be measured without a control taking its own reserved width. Full text SHALL wrap within the page width. Stale resources SHALL retain the existing authoritative reload rules; folding SHALL NOT speculate about children or change their order.

#### Scenario: A short row becomes long after a resize
- **GIVEN** a folded preference for one logical row that currently fits
- **WHEN** the available width shrinks until the text no longer fits
- **THEN** its `arrow-right` control SHALL appear and the folded preference SHALL apply
- **AND** widening until it fits SHALL show the whole row without a control

#### Scenario: Zoom and indentation remeasure rather than truncate by character count
- **GIVEN** rich first-row runs with different widths and font sizes
- **WHEN** UI zoom, nesting depth or sidebar width changes
- **THEN** control availability SHALL follow the actual resulting content width
- **AND** a fully fitting row SHALL NOT become foldable solely because a button occupied space

#### Scenario: A remote edit refreshes the existing preview
- **GIVEN** a folded block receiving a newer authoritative content snapshot
- **WHEN** the renderer applies that snapshot through its existing revision-aware path
- **THEN** the preview and classification SHALL reflect the new content without changing its preference
- **AND** any stale children resource SHALL follow authoritative reload before displaying a new order

#### Scenario: Long unbroken text stays reachable
- **GIVEN** one long URL or unbroken token wider than the page
- **WHEN** its own content is expanded
- **THEN** the complete text SHALL wrap and remain readable
- **AND** the document pane SHALL NOT acquire a horizontal scrollbar

### Requirement: Basic journal blocks have three independent content views
The plain block list of every canonical journal day SHALL use the operator-approved TESSERA-BASIC-JOURNAL-BLOCKS presentation, initially showing one visual row per valid block. A fitting single logical row SHALL have no right-side content or fullscreen arrow. A single logical row exceeding available width SHALL show the shared right arrow; multiple logical rows or structural rich content SHALL show the same arrow rotated down. Soft wrapping SHALL NOT change the logical classification. Activation SHALL cycle line, chosen-height preview (initially 84 CSS pixels), full, and line. Preview SHALL show the full wrapping document clipped at the chosen height; full SHALL show all content and an upward arrow. The preview arrow SHALL point down. View preferences SHALL be local and keyed by UUID, survive editing, fullscreen and subtree collapse in this session, and SHALL NOT change canonical content, identity, hierarchy, graph revision or undo. Optional new height preferences MAY reset on reload. Invalid rich input SHALL stay readable without clipping. Width, fonts, indentation and UI zoom SHALL trigger actual overflow remeasurement without changing the preference.

#### Scenario: Three types at the requested date
- **GIVEN** journal 2026-10-14 contains a short row, a long logical row and a multi-paragraph block
- **WHEN** the day is opened
- **THEN** their initial controls SHALL be absent, right and down respectively
- **AND** each valid block SHALL occupy one visual row

#### Scenario: Chosen height survives the view cycle
- **GIVEN** a multiline block manually sized to height H
- **WHEN** its control cycles preview to full to line to preview
- **THEN** the preview SHALL return to H and full SHALL reveal all content
- **AND** the graph snapshot and revision SHALL remain identical

#### Scenario: Editing reveals full content and keeps the preference
- **GIVEN** a journal block in line or chosen-height preview
- **WHEN** its text is activated, edited, saved and the editing pass ends
- **THEN** the editing pass SHALL show the entire document
- **AND** the read surface SHALL return to its prior preference with the final content
- **AND** existing recoverable-draft and rejected-save behavior SHALL remain intact

#### Scenario: Shortcut shares the view transition
- **GIVEN** one selected foldable journal block outside editable text
- **WHEN** Ctrl+Shift+Space is pressed
- **THEN** the same content-view cycle SHALL run for that UUID alone
- **AND** ambiguous selection or editable focus SHALL retain native shortcut behavior

### Requirement: Journal descendant controls and guides reflect the authoritative tree
Only journal blocks with actual graph children SHALL show the native triangular details/summary marker frozen from Unit Card. No journal block SHALL show a circular bullet; the existing semantic selection and drag affordance SHALL remain accessible as a non-circular gutter handle. Descendant visibility SHALL remain independent of own-content state. Nested rows SHALL use existing 26 CSS pixel indentation and 1px vertical ancestor guides. Leaves and parents at every depth SHALL share the same row hover color. No duplicate hierarchy or child-count expansion arrow SHALL be introduced.

#### Scenario: Parent and leaf controls
- **GIVEN** a parent, child and grandchild in a journal day
- **WHEN** the day is displayed and the parent's descendant control is toggled twice
- **THEN** only blocks with children SHALL show the native left triangle
- **AND** descendants SHALL return with their UUIDs and individual view preferences unchanged
- **AND** no circular bullet SHALL be visible at any level

#### Scenario: Uniform leaf hover and semantic selection
- **GIVEN** visible parent and leaf rows at different depths
- **WHEN** each is hovered or its gutter handle is used
- **THEN** each content wrapper SHALL use the same pale blue hover
- **AND** selection and drag SHALL retain the existing semantic operation path
- **AND** guides SHALL follow derived depth rather than becoming stored graph entities

### Requirement: Journal block height is resized through its bottom underline
Each basic journal content wrapper SHALL show only a 1px gray bottom line matching the ancestor-guide thickness, including during editing. It SHALL NOT show a top or side contour or a corner resize grip. Hovering or keyboard focusing its full-width bottom-edge handle SHALL paint a 4px blue underline without layout movement and use ns-resize. Reading-mode drag SHALL resize in CSS pixels with measured rendering scale, bounded between one row and 6000 CSS pixels. Pointer capture SHALL continue the gesture outside the row and SHALL be cleaned up on release, cancellation, lost capture, window blur and unmount. Up/Down SHALL resize by one measured line, Shift triples that step, Home chooses line and End full. Resizing SHALL NOT activate editing, settle another draft, issue a graph command or alter selection. The main panel SHALL scroll when needed, with no nested block scrollbar or horizontal panel overflow.

#### Scenario: Bottom edge drag is local and scale aware
- **GIVEN** a saved journal block at a non-default UI zoom
- **WHEN** its lower edge is dragged and released outside the row
- **THEN** its chosen height SHALL follow pointer distance divided by measured scale
- **AND** all content, revisions, UUIDs, selection and tree relationships SHALL remain unchanged

#### Scenario: Cancellation leaves a usable interface
- **GIVEN** an active bottom-edge drag
- **WHEN** pointercancel, lost capture or window blur occurs
- **THEN** the drag and blue active state SHALL end
- **AND** subsequent normal text activation and resizing SHALL remain available

#### Scenario: Keyboard sizing and large content
- **GIVEN** the bottom-edge handle is focused on a multiline journal block
- **WHEN** Down, Shift+Down, Home and End are used
- **THEN** the handle SHALL perform the documented bounded transitions
- **AND** tall full content SHALL scroll within the main panel with following rows entirely below it
- **AND** no corner grip or full contour SHALL appear

### Requirement: Journal blocks use the Unit Card interaction surface
Canonical journal-day basic blocks SHALL expose no choose-block button/tooltip, two-stroke handle, separate left gutter, journal selection bar/highlight, renderer row drag/drop target or selection-driven content shortcut. Previously restored selected UUIDs SHALL NOT activate those journal behaviors. Native text selection and actual editing SHALL remain available. Only parents SHALL show the existing Unit Card native triangle, inside the same hover/underline block surface in both read and edit modes, with no replacement handle or reserved marker column on leaves. A shown editor menu SHALL remain above marker and text. Existing indentation/guides, content controls (including keyboard on their own button), manual height, formatting and saving SHALL remain unchanged. This latest explicit operator decision supersedes journal selection-preservation scenarios in refine-basic-editing-blocks; its other behavior remains unchanged.

#### Scenario: Journal has no legacy selection surface
- **GIVEN** the day2026-10-14 with short, long, multiline and nested blocks
- **WHEN** those blocks are displayed and hovered
- **THEN** no choose-block control, two-stroke handle, separate gutter or selection/drag hint SHALL appear
- **AND** no replacement affordance SHALL be added

#### Scenario: Parent triangle is part of the block
- **GIVEN** a journal parent with visible children and a leaf
- **WHEN** the parent's native triangle is clicked or keyboard-activated
- **THEN** that control SHALL sit inside the parent's shared hover/underline boundary and toggle only descendants
- **AND** the leaf SHALL have no triangle or empty left column
- **AND** content mode, UUIDs, documents, hierarchy and graph revision SHALL remain unchanged

#### Scenario: Editing keeps the triangle inside
- **GIVEN** an editing pass on a journal parent
- **WHEN** the editor menu is shown and hidden
- **THEN** the native triangle SHALL remain inside the block alongside text, below any shown menu
- **AND** editing, full content, caret and save behavior SHALL retain their existing contracts

#### Scenario: Restored selection is inert in the journal
- **GIVEN** stored selection from an earlier renderer session
- **WHEN** the journal day opens and Ctrl+Shift+Space is pressed outside its content button
- **THEN** no journal selection UI/highlight or selection-driven action SHALL occur
- **AND** the graph and content presentation SHALL stay unchanged

#### Scenario: Ordinary page controls stay as before
- **GIVEN** an ordinary page with blocks
- **WHEN** its existing choose/drag and descendant controls are used
- **THEN** their prior selection, geometry and semantic command behavior SHALL remain unchanged

### Requirement: Journal block chosen height persists independently of editing
Journal-day basic blocks SHALL keep their chosen text viewport height across entering/leaving editing, focus switches, navigation and local reload. Preferences SHALL be graph-scoped local view state, validated without changing graph content or revision.

#### Scenario: Retain height after leaving and returning
- **GIVEN** a block resized to five visible lines
- **WHEN** the user edits it, leaves it, navigates away and returns or reloads
- **THEN** its chosen height SHALL remain unchanged and editing SHALL use that height

#### Scenario: Invalid or unavailable preferences
- **WHEN** saved preferences are malformed or local storage is unavailable
- **THEN** editing SHALL remain usable with valid in-memory defaults and another graph's preferences SHALL not apply

### Requirement: Journal disclosure follows visible text
Journal blocks SHALL have no former right-side fold/fullscreen buttons. A pale native Unit Card right triangle SHALL follow the last visible text fragment only if content is clipped by current height. Its single click SHALL reveal all text at natural height. In full editing a pale left triangle SHALL follow the final text line and restore remembered height. Controls SHALL be excluded from editable content.

#### Scenario: Short and clipped text
- **WHEN** short, wrapped-long and multiline blocks are resized
- **THEN** text that fits SHALL have no extra right control and clipped text SHALL have its triangle at the visible text end

#### Scenario: Full text and return while editing
- **GIVEN** content taller than the main pane and a remembered height
- **WHEN** the right triangle is clicked and the block enters editing
- **THEN** all text SHALL be reachable by main-pane scrolling and a left triangle SHALL follow the final line
- **AND** clicking it SHALL restore remembered height without changing the rich document or losing the editing pass

#### Scenario: Geometry adapts without graph mutations
- **WHEN** content, fonts, available width or zoom changes
- **THEN** overflow and triangle position SHALL be recomputed from layout
- **AND** presentation gestures SHALL not issue graph mutations, replace the active editor or change caret/selection

#### Scenario: Existing hierarchy and other editors
- **WHEN** a journal parent is collapsed or an ordinary page or inline event field is edited
- **THEN** hierarchy identity and existing ordinary/event controls SHALL retain their behavior

### Requirement: Journal rules share document separator styling
Journal guides and straight inset underlines SHALL use the page-heading separator color. Underlines SHALL not follow rounded corners. The resize hover SHALL begin after500ms, fade in over160ms and fade out without hover delay; active resizing and keyboard focus SHALL give immediate feedback.

#### Scenario: Pointer crossing does not flash
- **WHEN** the pointer crosses the lower edge for less than500ms
- **THEN** its blue highlight SHALL not appear
- **AND** a sustained hover SHALL smoothly highlight an inset straight segment in both read and edit

### Requirement: Descendant triangle belongs to the bottom of the parent
The native descendant triangle SHALL align to the bottom of the parent's content row at each chosen/full height, remain inside the block and preserve collapse/expand keyboard and pointer behavior.

#### Scenario: Resized parent and descendants
- **WHEN** a parent is resized, edited or shown with its menu
- **THEN** its descendant marker SHALL remain at the content-row bottom
- **AND** toggling it SHALL affect only descendant visibility

### Requirement: Last visible line and text triangle transition together
Journal geometry SHALL use each rendered visual line's midpoint as the clipping threshold. At/below that midpoint the line SHALL be retained; once the bottom edge rises above it the entire line SHALL disappear and the pale right triangle SHALL move to the preceding retained line. No later text SHALL paint after the triangle line. All behavior SHALL preserve chosen height, rich content, editor identity and graph revision, adapt to fonts/wrapping/zoom, and clear clipping at natural full height.

#### Scenario: Slowly raising the lower edge
- **GIVEN** a chosen-height multiline block with further content
- **WHEN** its edge is raised across a line's midpoint
- **THEN** that line and its triangle SHALL remain together until the threshold
- **AND** both SHALL switch to the preceding line at the threshold crossing with no later line visible

#### Scenario: Rich text, editing and zoom
- **WHEN** the block has formatted wrapped text or enters editing or changes zoom
- **THEN** the same rendered-line rule SHALL apply without document changes or editor replacement
- **AND** full disclosure and chosen-height restoration SHALL keep their existing actions

### Requirement: Basic blocks use upper brush hover
Basic journal blocks SHALL have square frame/content corners, a full-width straight bottom line in idle and resize-highlight states, and a light upper-right radial brush on hover. The brush SHALL fade downward/left over a fixed210px extent at10% peak tint, identically for read/edit and all depths. Other editor surfaces SHALL keep their appearance and mechanics.

#### Scenario: Short and tall blocks under the pointer
- **GIVEN** basic blocks containing1,5or30lines
- **WHEN** each is hovered
- **THEN** the square surface SHALL show the selected upper brush and full-width underline
- **AND** its dimensions SHALL not change and the brush SHALL disappear when hover ends

#### Scenario: Existing mechanics remain stable
- **WHEN** the user edits, resizes, double-clicks the lower edge or activates a descendant/text triangle
- **THEN** height retention,500ms edge delay/160ms fade, caret and midpoint clipping SHALL preserve existing behavior
- **AND** appearance-only actions SHALL not change graph content, identity or revision

### Requirement: Journal blocks have automatic and fixed height modes
Basic journal blocks SHALL default to automatic mode: one rendered line while reading and natural full height while editing. Typing, Enter/Shift+Enter, wrapping, paste, composition and deletion SHALL update natural editing height without replacing the editor, caret or UUID. Leaving editing SHALL return automatic blocks to one line. Dragging the lower edge SHALL select fixed mode at chosen height, which SHALL remain fixed in reading and editing including subsequent input.

#### Scenario: Automatic editing and reading
- **GIVEN** a new empty journal block at one line
- **WHEN** the user types, inserts line breaks or wrapped content and leaves editing
- **THEN** all content SHALL fit during editing and reading SHALL return to one line
- **AND** re-entering SHALL reveal full text without a content mutation caused by activation

#### Scenario: Fix height by dragging
- **WHEN** the user drags the lower edge in reading or editing
- **THEN** chosen bounded CSS height SHALL remain fixed across input and editing-pass changes
- **AND** rich content, caret and existing clipping behavior SHALL remain intact

### Requirement: Journal sizing modes retain the last fixed height
Double-click on the lower edge SHALL toggle automatic/fixed and retain last fixed height. Keyboard Enter/Space SHALL perform the same toggle; Up/Down SHALL resize into fixed, Home SHALL select automatic and End SHALL temporarily reveal full text. Full disclosure SHALL retain preference and height, reset on edit exit/navigation and allow restoration within editing. Graph-scoped renderer preferences SHALL migrate validated v1 line to automatic and preview/full to fixed, survive reload and fail safely on bad/unavailable storage.

#### Scenario: Toggle in reading and editing
- **GIVEN** a block fixed at chosen height
- **WHEN** the edge is double-clicked twice in reading or editing
- **THEN** it SHALL first use automatic behavior and then restore exactly chosen fixed height
- **AND** toggling SHALL not change graph revision, UUID or rich document

#### Scenario: Temporary full disclosure preserves preference
- **GIVEN** fixed content clipped at chosen height
- **WHEN** its text-end triangle reveals all content and the user returns from full editing
- **THEN** chosen fixed height SHALL be restored with the same editor and caret
- **AND** ending the editing pass SHALL restore preferred mode even if full reveal was active

#### Scenario: Reload and legacy preferences
- **WHEN** a block is reopened or valid v1 preferences are read
- **THEN** preferred mode and remembered height SHALL be restored with graph isolation
- **AND** malformed or unavailable preferences SHALL leave editing usable

### Requirement: Fixed journal height has a short neutral stroke
A fixed block SHALL display a centered24px by3px neutral stroke on the existing thin full-width bottom underline in reading/editing, including temporary full reveal. Automatic SHALL have no stroke. The edge accessible description SHALL identify the mode. The stroke SHALL add no control/focus stop and SHALL follow delayed blue hover/immediate resize and keyboard feedback. Square corners, upper brush, guides and native triangles SHALL remain unchanged.

#### Scenario: Fixed state remains recognizable
- **WHEN** the user fixes height, changes focus, reveals full content or reloads
- **THEN** the stroke SHALL remain visible while preferred mode is fixed
- **AND** automatic SHALL remove it without changing the ordinary underline

#### Scenario: Other editors and graph state remain unchanged
- **WHEN** journal sizing controls operate or ordinary/event content is edited
- **THEN** sizing gestures SHALL create no graph command and ordinary/event behavior SHALL retain its contract
- **AND** tall automatic content SHALL scroll the main pane without document horizontal overflow

### Requirement: Sage journal appearance and bundled Inter
The renderer SHALL locally bundle normal/italic variable Inter and its OFL notice for offline web/desktop use. Default family SHALL be only Inter and default block size14px, retaining explicit rich/code styles. Basic journal brush SHALL peak at rgb(231,236,228) with existing upper-right geometry. Underline/fixed-stroke interaction accent SHALL equal divider rgb(89,122,97), retaining500ms hover delay/160ms fade and immediate active feedback. Other block mechanics SHALL remain unchanged.

#### Scenario: Offline read and edit typography
- **GIVEN** Cyrillic normal and italic blocks and locally packaged assets
- **WHEN** they render and enter editing offline
- **THEN** loaded Inter SHALL render at14px without a CSS fallback list
- **AND** automatic/fixed heights and clipping SHALL remain correct

#### Scenario: Brush and edge consistency
- **WHEN** short/tall/nested blocks and their bottom edges are hovered
- **THEN** pale sage brush and delayed sage edge SHALL match specified colors
- **AND** corners, full-width lines, fixed stroke and graph state SHALL retain their contracts

### Requirement: Divider double-click toggles navigator
Side-by-side separator SHALL stay reachable when navigator is closed. Double-click SHALL toggle persisted global visibility and restore remembered per-section session width. Single click and closed pointer-down SHALL not change width. Keyboard Enter/Space SHALL provide equivalent toggle. Overlay behavior, drag limits/zoom and section memories SHALL remain unchanged.

#### Scenario: Collapse and restore chosen width
- **GIVEN** a resized navigator
- **WHEN** divider is double-clicked twice
- **THEN** it SHALL collapse and restore exactly chosen width with activity links reachable
- **AND** content, UUIDs and revision SHALL not change

#### Scenario: Reload and storage failure
- **WHEN** visibility is toggled, sections switched or page reloaded
- **THEN** existing persisted global visibility and session width behavior SHALL apply
- **AND** unavailable optional storage SHALL leave toggling usable

#### Scenario: Keyboard and overlay
- **WHEN** separator is activated by keyboard in side-by-side mode
- **THEN** it SHALL toggle without a graph mutation
- **AND** narrow overlay SHALL omit separator and retain existing controls

### Requirement: Editor menu uses a flush sage surface
The Ctrl+Shift+P editor menu SHALL use background rgb(231,236,228) and a1px solid bottom border rgb(220,228,215). It SHALL start at the editing container's interior top with zero gap, replacing previous corner-clearance offsets. These values SHALL apply to ordinary and basic journal blocks, including nested blocks and sticky presentation. The border SHALL be included in the existing measured one-line row height. Other block contours/radii and editing behavior SHALL remain unchanged.

#### Scenario: Ordinary menu appearance
- **GIVEN** an ordinary block in its editing pass
- **WHEN** Ctrl+Shift+P shows the menu
- **THEN** the requested background and1px sage underline SHALL be rendered with zero top inset
- **AND** full width and measured row height SHALL remain unchanged, shifting text only by menu height

#### Scenario: Nested journal menu appearance and sticky behavior
- **GIVEN** a nested journal block with text taller than the main pane
- **WHEN** Ctrl+Shift+P shows the menu and the pane scrolls
- **THEN** the same sage surface SHALL stay flush at the block top or pinned pane boundary
- **AND** focus, caret, sizing mode, UUIDs, content and graph revision SHALL preserve their existing contracts

### Requirement: Journal descendant triangle points toward its toggle action
Basic journal blocks with children SHALL show one11px decorative triangle in their existing lower-left disclosure slot: down when children are hidden and up when revealed. The same shape SHALL rotate between states at every nesting depth in reading and editing. Native details/summary activation, accessible name and expanded state SHALL remain intact. Leaves SHALL have no descendant triangle; text overflow indicators and other navigation arrows SHALL retain their behavior.

#### Scenario: Nested descendants toggle with pointer and keyboard
- **GIVEN** a journal parent, child and leaf with descendants visible
- **WHEN** descendants are hidden and revealed using click, Enter and Space in reading and editing
- **THEN** each descendant marker SHALL point down while hidden and up while revealed using the same triangle
- **AND** its position, leaf absence, content overflow indicator, editor identity, UUIDs, documents and graph revision SHALL remain unchanged

### Requirement: Journal basic blocks have a bottom control panel
Every canonical journal basic block SHALL show a20px-high noneditable panel below its text in reading and editing. Its right side SHALL display Создан: YY.MM.DD HH:mm and Изменен: YY.MM.DD HH:mm in local24-hour time, font10px and the same gray as the document Журнал breadcrumb. Dates SHALL come from committed block metadata; absent legacy values SHALL show —. The panel SHALL not add a text focus stop, alter the document or advance graph revision.

#### Scenario: Metadata at every text height and level
- **GIVEN** short, long, multiline and nested blocks on2026-10-14
- **WHEN** they are read, edited, resized, collapsed or shown with the editor menu
- **THEN** each panel SHALL remain20px below its text with timestamps on the right
- **AND** chosen text height, caret, content indicator, editor identity and autosave SHALL retain their contracts

### Requirement: Descendant control belongs to the footer left side
Only blocks with children SHALL show the same descendant triangle in the panel's left side, pointing down when hidden and up when revealed. Pointer/Enter/Space activation SHALL toggle descendants without graph mutations. Text SHALL span the block width without the former parent-only marker column. This operator decision supersedes the previous descendant-in-content-row placement only.

#### Scenario: Parent and leaf controls
- **GIVEN** a journal parent, child and leaf in reading or editing
- **WHEN** the footer triangle toggles descendants with pointer or keyboard
- **THEN** the triangle SHALL stay inside the left of its panel and dates SHALL remain on its right
- **AND** leaves SHALL have no descendant triangle while retaining the same20px panel and metadata

### Requirement: Footer descendant triangle shares its guide centerline
The painted horizontal center of a journal parent's footer triangle SHALL coincide with the centerline of the vertical guide continuing through its immediate children, at every depth. This SHALL hold for open/closed descendants, reading/editing, resized content, shown editor menu and UI zoom. Existing triangle shape, direction, vertical placement, footer height, timestamp alignment, indentation, native activation and graph state SHALL remain unchanged. Leaves SHALL not acquire a marker.

#### Scenario: Nested marker and guide centers coincide
- **GIVEN** journal blocks nested at least three parent levels with visible child guides
- **WHEN** they are read, edited, resized, toggled by pointer/keyboard or zoomed
- **THEN** each parent's triangle SHALL stay centered on its own descendant guide axis
- **AND** footer metadata, text, editor identity, graph revision and timestamps SHALL remain unchanged by these presentation actions

### Requirement: Footer decoration uses the readable journal breadcrumb color
The footer descendant triangle fill and Created/Modified metadata labels and date/time SHALL use the same computed color as the Journal breadcrumb through --document-muted (currently rgb(124,139,113)). Metadata SHALL use8px font. Footer height20px, marker guide-center alignment, directions, timestamp values, breadcrumb style and all editing/resize/toggle behavior SHALL remain unchanged. This operator decision supersedes the pale rule-color choice, while retaining8px metadata and unchanged normal block rules.

#### Scenario: Readable footer color at every block level
- **GIVEN** a journal parent with descendants and leaf blocks with real creation/modification timestamps
- **WHEN** their footers are read, edited, resized or descendants toggled
- **THEN** the marker fill and all metadata labels and dates match the journal breadcrumb color
- **AND** metadata font is8px and presentation actions do not mutate graph data

### Requirement: Journal footer selects type and exposes compact metadata
Each canonical journal block footer SHALL reserve the existing12px marker slot, including leaves, and show a native selector for Заметка, Встреча and Задача immediately to its right at the same horizontal alignment. The20px footer and right timestamps at8px/breadcrumb-muted color SHALL remain. A note SHALL show no additional fields. A meeting SHALL show a compact time summary or empty prompt; a task SHALL show a compact date summary or empty prompt. Clicking the summary SHALL open an opaque popover with two labelled optional native inputs and Готово, without extra page navigation. Meeting date SHALL be implicit in the enclosing journal day. Project links are excluded in this slice.

#### Scenario: Parent and leaf align
- **GIVEN** note, meeting and task blocks with and without descendants
- **WHEN** the journal is displayed
- **THEN** all type selectors align after the reserved marker slot and only parents show the unchanged down/up triangle
- **AND** summaries reflect saved values and missing bounds without inventing defaults

### Requirement: Metadata interaction preserves edits and handles failure
The selector and popover SHALL work in reading/editing with keyboard and pointer. Valid entered popover values SHALL save on Готово or dismissal (outside click/Escape) and before changing type; failed/invalid saves SHALL retain the popover and values with a retry action. Hidden attributes SHALL not be cleared by changing type. Existing pending text SHALL be flushed through the existing semantic save queue before metadata edits. Controls SHALL not serialize into rich text, alter caret/editor identity unnecessarily or change preferred height. Popovers SHALL stay in the viewport, escape clipping, and fit narrow screens/zoom. No project/event-page UI SHALL change.

#### Scenario: Text and metadata save together without loss
- **GIVEN** a block has an active rich editing pass with unsaved text
- **WHEN** its type or popover attributes are changed
- **THEN** the text is saved before the metadata command without replacing the block or descendants
- **AND** subsequent height/menu/toggle operations retain their contracts

#### Scenario: Refused save can be retried
- **GIVEN** metadata saving is refused or the graph revision became stale
- **WHEN** Готово is pressed
- **THEN** fields and source block remain available with an error
- **AND** retry uses the reloaded authoritative state without clearing unrelated attributes

### Requirement: Time-of-day fields use locale-independent24-hour presentation
All time-of-day inputs SHALL present editable HH:mm text using00:00 through23:59 without AM/PM, including journal meeting start/end and event local time, regardless of browser/OS hour cycle. Empty fields SHALL remain optional. Invalid/intermediate drafts SHALL remain editable with an accessible format indication and SHALL NOT be committed. Midnight SHALL use00:00;24:00 SHALL be invalid. Date controls, semantic save/retry, persisted values, hidden attributes, content and hierarchy SHALL remain intact. Summaries, journal rows and creation/modification timestamps SHALL retain24-hour display.

#### Scenario: US browser edits afternoon and midnight
- **GIVEN** browser locale en-US with journal and event-card time fields
- **WHEN** the user enters00:00,13:05 or23:59
- **THEN** inputs and saved displays SHALL use that exact24-hour text without AM/PM after reload

#### Scenario: Invalid and partial time remains a draft
- **GIVEN** saved time13:05
- **WHEN** the user enters1,13:,24:00 or12:60
- **THEN** the draft SHALL remain editable with a format indication and saved graph time SHALL stay13:05
- **AND** clearing SHALL remove the optional time through the existing semantic save

#### Scenario: Other data survives presentation changes
- **GIVEN** a meeting block with children and retained task dates
- **WHEN** times are edited and block types switched
- **THEN** UUID, content, descendants and hidden dates SHALL remain unchanged
- **AND** task date controls SHALL keep existing behavior

### Requirement: First-party time selection replaces library integration
Meeting time controls SHALL be independently implemented with React/native HTML and Tessera CSS, without Ant Design, rc-picker or Day.js runtime dependencies. The actual two equal-width labelled hour/minute columns SHALL fill their panel, use Inter/sage styling, remain scrollable/visible inside the native top layer and fit320px/zoom and desktop without an empty gutter or event form layout shift. First-open lazy loading, editable fallback/retry and module reuse SHALL remain; hidden controls and task dates SHALL not load the picker. The operator's first-party decision supersedes the Ant-specific dependency/presentation requirements while preserving the prior observable capture contracts.

#### Scenario: Lightweight consistent picker
- **WHEN** the time surface is opened on a narrow or desktop journal
- **THEN** equal hour/minute columns SHALL occupy the available panel with labelled options and no clipping
- **AND** initial rendering SHALL not request the picker, whose built chunk SHALL contain no removed library runtime

#### Scenario: Delay or failed load retains capture
- **WHEN** the first-open import is delayed or fails while capture continues
- **THEN** raw draft text SHALL remain available with status/retry and no load-driven graph mutation or late reopening

### Requirement: First-party picker preserves optional strict time and semantic capture
Keyboard text SHALL remain exact optional HH:mm within00:00–23:59. Either/both journal bounds MAY be empty; clear/quick choice SHALL change only the addressed endpoint. A chosen hour/minute SHALL retain its valid companion; missing companion00 SHALL be introduced only by explicit quick selection. Listbox arrows/Home/End SHALL navigate without changing the draft or graph; Enter/Space/pointer SHALL activate the option. Invalid/intermediate/reversed ranges SHALL remain editable and saved graph state unchanged. Existing save/dismiss/stale retry, type switching, hidden dates, rich content, tree/UUIDs and editor sizing SHALL remain intact. The event card SHALL retain one optional literal localTime and existing valid-input autosave, without an end field or extra graph authority.

#### Scenario: Independent selection and keyboard navigation
- **GIVEN** start13:05 and optional end
- **WHEN** the user navigates hour options then activates23
- **THEN** navigation alone SHALL change no value and activation SHALL produce23:05 only at the active endpoint
- **AND** clearing one endpoint SHALL preserve the other

#### Scenario: Lossless invalid draft and type switching
- **WHEN** invalid/intermediate/reversed input is submitted
- **THEN** its exact draft SHALL remain and no graph change SHALL occur
- **WHEN** valid times are saved, kinds cycled and the journal reloaded
- **THEN** times, retained task dates, text/rich document, descendants and UUIDs SHALL remain intact

### Requirement: Meeting time window is movable without changing content
The meeting range popover SHALL move by a primary-pointer drag on its title, retain that position for its current opening and remain reachable after resizing/zooming. Dragging SHALL NOT submit, close, select text or change graph revision. A new opening SHALL anchor at its trigger. Inputs, lists and buttons SHALL keep their own actions rather than act as drag handles.

#### Scenario: MR01 Move and resize the window
- **GIVEN** an open meeting time popover with unsaved input
- **WHEN** its title is dragged and the viewport resized
- **THEN** the window SHALL follow the pointer and be clamped within the viewport while keeping its draft
- **AND** the graph SHALL not change until the existing save action

### Requirement: Time selection uses compact quarter-hour shortcuts
Range fields SHALL be labelled Начало and Завершение, including fallback inputs. The hour panel SHALL offer00–23; an unset hour SHALL initially have08 at its upper edge and navigation cursor09 without assigning a value or stealing focus from keyboard entry. The minute panel SHALL show only00,15,30,45; arbitrary00–59 minutes SHALL remain enterable from the keyboard and retain exact HH24 text. A non-quarter minute SHALL have no selected quick option. Arrow/Home/End navigation SHALL change no value until activation. The single-time event field SHALL retain its one-value semantic save contract.

#### Scenario: MR02 Initial hours and quick minutes
- **GIVEN** a meeting has no times
- **WHEN** the time window opens and the user first tabs to the hour list
- **THEN**08 SHALL be the top visible hour and09 the focused navigation option, with both fields still empty
- **WHEN** the user chooses09 then45 minutes
- **THEN** the active time SHALL be09:45, while keyboard09:17 SHALL remain supported without inventing a quick17 option

### Requirement: Duration assists entering an empty opposite time
The range footer SHALL show an editable Длительность in minutes on the left opposite Готово, with a keyboard/pointer selectable list10,15,30,45,60,90,120 and default30. Manual positive integer values1–1439 SHALL be accepted; invalid/intermediate duration drafts SHALL stay editable and block submission with a visible reason. Opening an existing valid pair SHALL show its actual minute difference, including zero for an existing equal pair, without a graph mutation. Duration is a UI calculation preference, not a new authoritative graph field. Valid explicit time entry SHALL fill an empty opposite endpoint by adding/subtracting duration; an automatically derived opposite bound SHALL follow that anchor on further valid edits and duration changes until explicitly edited. A prefilled or manually entered opposite endpoint, including an invalid draft, SHALL never be overwritten. Clearing SHALL keep the other endpoint unchanged and SHALL not immediately refill the cleared endpoint. Crossing midnight SHALL keep HH24 clocks and show «следующий день» or «предыдущий день» with the respective bound. Save/dismiss/type-change/retry SHALL use the existing semantic metadata command for the resulting pair and offsets together, retaining hidden attributes/content/tree/identity.

#### Scenario: MR03 Preset and manual duration
- **GIVEN** a new empty range
- **WHEN** the user opens duration choices
- **THEN**30 SHALL be the default and the seven specified values SHALL be selectable
- **WHEN**45 is selected then start10:00 entered
- **THEN** end SHALL be10:45
- **WHEN** the range is cleared, duration37 entered and end11:00 entered
- **THEN** start SHALL be10:23

#### Scenario: MR04 Existing and invalid drafts are preserved
- **GIVEN** a prefilled/manually entered opposite bound or an intermediate invalid time draft
- **WHEN** the other time is entered, cleared or duration is changed
- **THEN** the previously non-empty bound SHALL not be overwritten
- **AND** invalid duration SHALL block save with both time drafts intact

#### Scenario: MR05 Overnight calculation and lossless save
- **GIVEN** empty bounds and duration30
- **WHEN** start23:45 or end00:15 is entered
- **THEN** the opposite bound SHALL be00:15 next day or23:45 previous day respectively
- **WHEN** a valid pair is saved, block kinds cycled and the journal reloaded
- **THEN** both clocks and day offsets, hidden task dates, text and descendants SHALL remain unchanged and reopened duration SHALL be30

#### Scenario: MR06 Duration changes only a previously unfilled opposite value
- **GIVEN** start10:00 was entered and end10:30 was automatically derived
- **WHEN** duration changes to45
- **THEN** end SHALL become10:45
- **WHEN** end11:00 is entered manually and duration changes to60
- **THEN** start10:00 and end11:00 SHALL remain

### Requirement: Overnight journal metadata is typed atomic and compatible with existing graphs
Journal-block metadata SHALL support optional integer meetingStartDayOffset and meetingEndDayOffset in[-1,0,1], with absent offsets meaning0. Nonzero offsets SHALL require the matching time. The worker SHALL reject negative elapsed ranges, spans1440 minutes or longer, malformed offsets and stale writes without partial graph changes. A reversed same-day range without explicit offsets SHALL remain invalid. Both clocks and offsets SHALL commit in one operation through the existing semantic command, retain UUID/content/descendants and inactive attributes, support undo/redo and survive persistent restart. Bootstrap SHALL add collision-checked typed numeric definitions without replacing old ones. Old saved metadata without offsets SHALL remain unchanged and readable without a passive migration.

#### Scenario: MR07 Overnight semantic persistence and rejection
- **GIVEN** existing same-day metadata and a block with children
- **WHEN** the worker receives23:45 day0 to00:15 day1 in one semantic operation
- **THEN** the full range SHALL appear in one revision and survive undo/redo, kind changes and restart
- **WHEN** a fractional/unsupported/dangling offset or reversed unmarked range is submitted
- **THEN** no metadata or graph revision SHALL change

### Requirement: Meeting popover padding participates in dragging
The meeting window SHALL drag by its title and the outer padding on every side/corner with the same position retention, viewport/zoom clamping and pointer cancellation. Inputs, selectors, buttons, list options and scrollbars SHALL keep their own interactions and SHALL NOT start a window drag. Dragging SHALL not change drafts, graph revision or cause dismissal.

#### Scenario: MP01 Perimeter movement preserves controls
- **GIVEN** an open meeting with unsaved time input
- **WHEN** its top, left, right or bottom padding is dragged
- **THEN** the window SHALL move with the pointer while keeping the exact draft and graph revision
- **WHEN** an input or list is used
- **THEN** the window SHALL keep its position

### Requirement: Close retains the meeting draft without saving
The footer SHALL show Закрыть at the left and Готово at the right, with the editable minute duration between them and no visible Длительность text. Its accessible input name SHALL remain Длительность. Закрыть SHALL close without validating or saving and retain the exact current-kind draft for reopening in the mounted block, including invalid/intermediate time/duration, provenance and day offsets. Closed draft data SHALL not become authoritative graph data or leak to another block/type. Готово SHALL retain validation and semantic save/retry, replacing the retained draft only after acknowledged success. Existing outside/Escape/type-change save semantics SHALL remain outside the explicit Close action.

#### Scenario: MP02 Close and reopen invalid raw input
- **GIVEN** an open meeting with invalid raw times or duration
- **WHEN** Закрыть is pressed and the same meeting reopened
- **THEN** the window SHALL close without changing the graph and reopen with those exact raw values
- **AND** another block/type SHALL keep its own values
- **WHEN** valid values are submitted using Готово
- **THEN** the normal semantic operation SHALL save them and reopening SHALL show saved values

### Requirement: Duration choices overlay without resizing the window
The seven duration choices SHALL open upward above the minute-duration field in an independent scrollable overlay, allowed to cover the hours/minutes. Opening/closing, keyboard navigation and selection SHALL not move/resize the parent time window or move its fields/footer. The list SHALL remain reachable at narrow widths/zoom and after moving the parent; Escape SHALL close only the list and restore its trigger. Pointer interaction in the list SHALL remain inside the metadata interaction boundary and not trigger parent save/dismiss/drag. Closing the parent SHALL leave no orphan overlay.

#### Scenario: MP03 Stable duration overlay
- **GIVEN** an anchored or manually moved time window
- **WHEN** duration choices open and close or an option is chosen
- **THEN** parent x/y/width/height and footer positions SHALL stay unchanged
- **AND** the overlay SHALL extend upward above the duration field, remain in the viewport and keep pointer/keyboard choices functional

### Requirement: Unset hour cursor initializes only on a visible list
Whenever an unset hour list becomes visible, including initial lazy loading, cached meeting reopen, active-endpoint switching and single-event popup reopening,08 SHALL sit immediately under its upper content edge and09 SHALL have the visible navigation cursor and roving focus entry. This SHALL not fill a time or claim a selected value, steal text-entry focus, or reset a user's scroll continuously while visible. Existing assigned times SHALL retain their actual option, and minute shortcuts/HH24 typing SHALL remain intact.

#### Scenario: MP04 Cached reopening shows08 and cursor09
- **GIVEN** an empty meeting whose picker module was already loaded
- **WHEN** the window is reopened repeatedly or its empty opposite field is activated
- **THEN**08 SHALL be the first visible hour and09 the visibly indicated navigation option with tab entry
- **AND** both times and graph SHALL stay empty/unchanged until explicit input

### Requirement: Minute-first selection uses the default hour
Explicit minute selection SHALL use09 when the hour is absent/invalid and retain a valid existing hour. Merely opening or navigating SHALL assign no time. All values SHALL remain HH24 and the range/single controls SHALL use the same selection rule.

#### Scenario: MT01 Choose minutes before hours
- **GIVEN** an empty meeting time with visible hour cursor09
- **WHEN** minute30 is activated
- **THEN** start SHALL become09:30 and an empty end SHALL derive10:00 for duration30
- **AND** no graph change SHALL occur before save

### Requirement: Editing start shifts the meeting end
A valid explicit start edit SHALL recalculate a valid/empty end from the current duration even when the end was saved or manually entered earlier. This supersedes old valid-manual-end protection for start edits only. Raw invalid time/duration SHALL remain recoverable and unsaved; direct duration/end edits SHALL retain their other protection rules. Existing overnight/day-offset semantics and unchanged derived zero-duration ranges SHALL remain valid.

#### Scenario: MT02 Reopened saved range follows a new start
- **GIVEN** saved02:00–02:30 and displayed duration30
- **WHEN** start hour05 is chosen
- **THEN** start SHALL become05:00 and end05:30 with no reversed-range error
- **WHEN** the valid range is saved and reopened
- **THEN** both new values and their duration SHALL remain

### Requirement: Meeting time can be reset from its block footer
For a saved meeting with either clock, an accessible cross button SHALL appear immediately after the summary. Activation SHALL clear both clocks and their day offsets in one existing semantic metadata operation, returning the summary to Указать время. Text, descendants, UUID, inactive dates and kind SHALL remain. Meeting draft/cache SHALL be cleared only after ACK; failed reset SHALL retain saved/draft state with a visible retryable action error. Reset SHALL survive reload and remain undoable.

#### Scenario: MT03 Atomic reset and retry
- **GIVEN** a saved meeting with task dates, descendants and a retained invalid time draft
- **WHEN** reset is acknowledged
- **THEN** the summary SHALL read Указать время and reopening SHALL have empty clocks without the old draft/error
- **AND** only the four meeting time fields SHALL be removed in one revision
- **WHEN** reset is rejected
- **THEN** saved values and draft SHALL remain available and a retry SHALL be possible

### Requirement: Meeting form errors stay within their form
Invalid/reversed range submission SHALL be blocked without changing saved values and SHALL display its error only inside the open form. Close SHALL retain the rejected draft/error for reopening without displaying it beside valid saved metadata. Correcting a draft SHALL clear the stale error for fresh validation. Genuine closed action failures SHALL remain visible through a separate action error.

#### Scenario: MT04 Close an invalid draft without leaking its error
- **GIVEN** saved09:45–10:45
- **WHEN** an earlier same-day end is entered and submission attempted
- **THEN** the form SHALL show an error and saved values SHALL stay unchanged
- **WHEN** Закрыть is pressed
- **THEN** the block SHALL show09:45–10:45 with no form alert
- **AND** reopening SHALL recover the raw rejected draft for correction

### Requirement: Block footer exposes a complete actions menu
The renderer SHALL show an ellipsis button immediately before Created in the basic block footer, aligned to the right. Click, right-click anywhere on the footer outside an open form, and Shift+F10 in block context SHALL open the same accessible menu. It SHALL contain after, before, first, last, indent, outdent, delete and undo with Russian labels and exact shortcuts. Opening or cancelling SHALL not mutate graph state or discard text. Text context menus SHALL remain native.

#### Scenario: BA01 Footer action discovery
- **WHEN** a journal block is read or edited at any nesting depth
- **THEN** its footer SHALL show the ellipsis before Created with the Shift+F10 tooltip
- **AND** its menu SHALL show all eight actions with their keyboard labels

#### Scenario: BA02 Equivalent menu invocation
- **WHEN** the ellipsis, footer right-click or Shift+F10 is used
- **THEN** the same block menu SHALL open without a graph transaction
- **AND** Escape SHALL close only the menu and restore editor/control focus

### Requirement: Block menu commands preserve authority and context
Actions SHALL flush pending rich text and use existing semantic worker commands. First and last SHALL use the current page root or owned field content root. After and before SHALL insert siblings without splitting content. Indent/outdent SHALL preserve UUIDs and descendants; unavailable actions SHALL be disabled no-ops. Delete SHALL operate on that block's subtree with explicit count confirmation for descendants and shared semantic undo. Failed saves/actions SHALL retain drafts and show retryable errors.

#### Scenario: BA03 After a parent with children
- **GIVEN** a parent with an existing collapsed subtree
- **WHEN** After is invoked
- **THEN** a new empty note SHALL be its next sibling after the entire subtree with focused caret0
- **AND** the existing subtree and collapse preference SHALL be unchanged

#### Scenario: BA04 Page and field endpoints
- **WHEN** First or Last is invoked from a nested block
- **THEN** the new note SHALL appear first or last under the explicit content root
- **AND** it SHALL not escape an owned event field or mutate protected metadata containers

#### Scenario: BA05 Structural moves and boundaries
- **WHEN** Indent or Outdent is invoked by menu or key
- **THEN** the existing worker intention SHALL preserve moved UUIDs, text, metadata, descendants and caret
- **AND** a missing previous sibling or root-level outdent SHALL be a disabled no-op

#### Scenario: BA06 Reversible subtree deletion
- **GIVEN** a block with descendants
- **WHEN** Delete is requested
- **THEN** confirmation SHALL state the affected count and Cancel SHALL preserve the subtree
- **AND** confirmation SHALL dispatch one block.delete and one undo SHALL restore the same UUIDs and content

### Requirement: Block menu stays reachable with keyboard and narrow layouts
The menu SHALL support enabled-item arrow navigation, Home/End, Enter/Space and Escape, dismiss on outside click or Tab without trapping focus, remain within the zoom-adjusted viewport when scrolling/resizing, and close competing block menus. Semantic command errors SHALL stay visible for retry.

#### Scenario: BA09 Reachable contextual menu
- **WHEN** a menu opens near the viewport edge at320px or desktop zoom
- **THEN** all commands SHALL remain reachable
- **AND** switching the active block menu SHALL close the previous one without a graph mutation

### Requirement: Block menu offers adjacent sibling reorder commands
The existing block menu SHALL additionally show Переместить вниз with Alt+↓ and Переместить вверх with Alt+↑, after creation commands and before nesting commands. The menu SHALL contain ten commands while keeping its established footer/context invocation, keyboard navigation, tooltips and narrow-window reachability. Opening or cancelling SHALL commit no graph mutation.

#### Scenario: BR01 Discover sibling reorder
- **WHEN** the footer or its context menu opens
- **THEN** both reorder actions SHALL show their exact labels and shortcuts
- **AND** the existing eight commands SHALL remain available with their unchanged meanings

### Requirement: Adjacent reorder moves one complete subtree within its siblings
Reorder SHALL move the current block and its entire subtree one same-parent position using an existing semantic block.move after flushing dirty text. UUIDs, rich content, metadata, parent/page, descendant hierarchy, collapsed state and editor/caret SHALL remain. One accepted move SHALL commit once and one shared undo SHALL reverse it. Rejected save/move SHALL retain input and original order with explicit Retry. Missing neighbors SHALL be disabled no-ops, including nested and canonical owned-field roots.

#### Scenario: BR02 Reorder and undo a subtree
- **GIVEN** sibling subtrees A and B
- **WHEN** A is moved down or B is moved up
- **THEN** their order SHALL become B then A with both complete subtrees unchanged
- **AND** one undo SHALL restore their prior order and identity

#### Scenario: BR03 Boundaries retain ownership
- **WHEN** Up targets the first sibling or Down the last sibling
- **THEN** no semantic mutation SHALL be sent and its menu item SHALL be disabled
- **AND** neither action SHALL escape the explicit page or owned content root

#### Scenario: BR05 Rejected reorder preserves input
- **GIVEN** pending rich text and a rejected move
- **WHEN** reorder is requested and subsequently retried
- **THEN** the text SHALL remain recoverable, failed order SHALL stay authoritative and successful Retry SHALL focus the moved block

### Requirement: Reorder shortcuts use exact physical Alt arrows
Alt+physical ArrowDown and Alt+physical ArrowUp without Shift/Ctrl/Meta SHALL invoke Down and Up independently of produced characters/layout. Existing Alt+Shift insertions SHALL retain their meaning. Composing/keyCode229, AltGraph, repeated/prevented events and metadata/form input contexts SHALL not send reorders. Plain arrows SHALL retain caret navigation.

#### Scenario: BR04 Layout independent distinct gestures
- **WHEN** exact Alt ArrowDown or ArrowUp arrives with English, Cyrillic or other produced strings
- **THEN** it SHALL invoke the same corresponding reorder
- **AND** Alt+Shift arrows SHALL create siblings instead while protected form/IME contexts send no reorder

### Requirement: Block movement uses exact physical Alt arrows
Alt+physical ArrowDown/ArrowUp/ArrowRight/ArrowLeft without Shift/Ctrl/Meta SHALL invoke moveDown/moveUp/indent/outdent respectively, independently of produced characters/layout. Alt+Shift Down/Up/Home/End/Backspace SHALL retain after/before/first/last/delete. Alt+Shift Right/Left SHALL send no block structural operation. Shift+F10 and Ctrl+physical KeyZ SHALL retain menu and undo. Existing IME/keyCode229, AltGraph, repeat/prevented, extra-modifier and form/dialog guards SHALL remain. Plain arrows SHALL retain caret navigation. Structural actions SHALL reuse the existing semantic flush/command/history/focus path and preserve subtree identity, content, metadata, page, hierarchy and caret, committing once; first-sibling indent and root outdent SHALL remain disabled no-ops.

#### Scenario: UM02 Nest and raise with Alt arrows
- **GIVEN** an edited block with descendants and a previous sibling
- **WHEN** Alt+Right and then Alt+Left are pressed
- **THEN** the same subtree SHALL nest under its previous sibling and return one level up
- **AND** each move SHALL commit once with content, metadata, UUIDs and caret retained, and one undo SHALL reverse one move

#### Scenario: UM03 Exact modifiers and retired aliases
- **WHEN** horizontal arrows arrive with arbitrary produced characters or protected IME/form/modifier contexts
- **THEN** only exact Alt-only physical tuples in valid block context SHALL send indent/outdent
- **AND** retired AltShift horizontal gestures SHALL send no structural operation while the existing vertical commands retain their meanings

### Requirement: Block movement hints show the unified Alt family
The existing ten-command menu SHALL show Вложить в предыдущий соседний блок with Alt+→ and Вывести на уровень выше with Alt+← in keyboard labels and tooltips. The page hint SHALL show Alt+→ / ←. All other menu commands, order, availability and contextual invocation SHALL remain unchanged. Opening or cancelling SHALL commit nothing.

#### Scenario: UM01 Discover updated nesting gestures
- **WHEN** the journal page and its block menu are displayed
- **THEN** menu labels/tooltips and page hints SHALL show the new nesting gestures
- **AND** no obsolete AltShift horizontal hint or graph mutation SHALL result

### Requirement: Block focus navigation distinguishes sibling and full tree traversal
Ctrl+physical PageDown/PageUp SHALL focus the next/previous same-parent sibling without visiting descendants. Ctrl+Shift+physical PageDown/PageUp SHALL focus the next/previous node in full ordered preorder of the explicit page or owned content root, including descendants of collapsed blocks and automatically revealing only the target's necessary ancestors. Reverse traversal SHALL visit the preceding preorder node, including the deepest final descendant of a previous sibling. Boundaries SHALL no-op without wrapping or crossing page/field roots. Focus SHALL target the block UUID at logical offset0, scroll it into view and retain a usable maximized view when active. These four shortcuts SHALL appear in the page hint; the ten structural menu commands SHALL remain unchanged.

Navigation SHALL be independent of produced characters/layout and obey exact Ctrl/Shift tuples, IME/keyCode229/AltGraph/repeat/prevented/extra-modifier and form/menu/dialog isolation. Clean traversal and ancestor reveal SHALL issue no graph transaction or mutate text, hierarchy, metadata or identity. Pending text SHALL pass the existing semantic save/settle boundary before target focus; rejection SHALL retain source focus/input with explicit Retry. The existing edited-empty settle policy SHALL remain. Newer manual focus SHALL supersede a delayed navigation reply; deleted/foreign targets SHALL not be activated.

#### Scenario: BN01 Sibling traversal skips nested branches
- **GIVEN** siblings A and B, with A containing descendants
- **WHEN** Ctrl+PageDown is pressed in A or Ctrl+PageUp in B
- **THEN** focus SHALL move directly to B or A respectively
- **AND** first/last same-parent boundaries SHALL remain on the current block

#### Scenario: BN02 Full traversal reveals collapsed descendants in either direction
- **GIVEN** collapsed nested branches beneath the current content root
- **WHEN** Ctrl+Shift+PageDown or Ctrl+Shift+PageUp selects a hidden preorder neighbor
- **THEN** necessary ancestor branches SHALL expand and that neighbor SHALL receive focus
- **AND** graph facts and revision SHALL remain unchanged for clean content

#### Scenario: BN03 Layout isolation and field confinement
- **WHEN** the four tuples arrive with arbitrary produced characters, in protected forms/IME or at an owned field boundary
- **THEN** only valid exact block-context tuples SHALL navigate
- **AND** focus SHALL never escape that explicit field or page root

#### Scenario: BN04 Save acknowledgement and current user focus govern navigation
- **GIVEN** a dirty source block and a delayed or rejected save
- **WHEN** navigation is requested
- **THEN** source input/focus SHALL remain until save acknowledgement, with Retry after rejection
- **AND** a newer manual focus placement SHALL win over the delayed navigation

#### Scenario: BN05 Empty and tall blocks retain established lifecycle and accessibility
- **WHEN** traversal visits untouched empty blocks, leaves an edited-empty source or targets an offscreen/maximized block
- **THEN** untouched empty content SHALL remain without transactions, edited-empty content SHALL use existing reversible settle semantics, and the target SHALL remain visible and operable

### Requirement: Rich article paste preserves internal document structure
Normal paste into a rich block SHALL prefer supplied HTML, otherwise parse Markdown with GFM tables and preserve plain text when no rich syntax is supplied. Explicit plain-text paste SHALL retain literal characters. Supported article content SHALL include paragraphs, headings, bold/italic/strike, inline code, links, bullet/ordered nested lists, quotes, code blocks and rectangular or spanned tables with header cells. A paste SHALL replace the current text selection in the same UUID-addressed graph block, retaining surrounding content, descendants and metadata. Inner article structure SHALL NOT create graph blocks. Unsupported active markup SHALL never execute; safe visible text SHALL remain. Dangerous URLs SHALL not become executable links. Failed parsing or limits SHALL leave source input recoverable and SHALL NOT partially replace content.

#### Scenario: RP01 Paste the reference article
- **GIVEN** the operator article as HTML with two tables, four links and two lists
- **WHEN** it is pasted into one journal note
- **THEN** the first table SHALL have three columns and four rows, the second two columns and ten rows, including their headers
- **AND** all cell text, link targets, bold runs, paragraph boundaries and list items SHALL remain in that same block

#### Scenario: RP02 Markdown and literal paste
- **WHEN** the equivalent Markdown-only article is pasted normally, or Markdown is pasted explicitly as plain text
- **THEN** normal paste SHALL produce the equivalent rich structures and explicit plain paste SHALL retain the literal Markdown

#### Scenario: RP03 Paste is safe and bounded
- **WHEN** HTML includes active elements or unsafe links, or input exceeds one million characters or depth one hundred
- **THEN** active elements and unsafe navigation SHALL not execute, supported text SHALL remain readable, and limit rejection SHALL not change the document

### Requirement: Rich article content survives editable round trips
Rich tables and supported marks SHALL survive draft capture, semantic save, reload, editor reactivation and subsequent cell/text edits. Existing canonical documents and unknown opaque payloads SHALL remain unchanged on untouched activation. One paste SHALL be locally undoable without deleting preexisting content; semantic save/history and failure Retry SHALL remain existing paths. Clean activation SHALL not mutate graph facts. Automatic/fixed heights and full text disclosure SHALL keep their contracts; a wide table SHALL scroll horizontally without overflowing the page. Viewing and editing SHALL share table borders, cell padding, paragraph/list spacing and link appearance; links SHALL open through existing desktop/browser navigation policy, with Ctrl-click while editing and ordinary click while reading.

#### Scenario: RP04 Save reopen and edit a cell
- **WHEN** the reference article is saved, reloaded, reactivated and one table cell is edited
- **THEN** all other cells, headers, links and lists SHALL remain and no validation rejection or extra graph block SHALL occur

#### Scenario: RP05 Identity undo and save failure
- **GIVEN** existing text, children and metadata in a block
- **WHEN** an article replaces a selection, is undone, or its save is rejected and retried
- **THEN** surrounding content and graph identity SHALL remain, undo SHALL restore the selection content and failed saves SHALL retain the rich draft for retry

#### Scenario: RP06 Stable readable article layout
- **WHEN** a rich article switches between reading and editing or is displayed in a narrow/fixed-height block
- **THEN** its supported formatting SHALL retain the same visual vocabulary, the table SHALL have visible cells, and scrolling/disclosure SHALL remain operable

### Requirement: Contextual keyboard shortcut reference
The application SHALL show «Сочетания клавиш» immediately after «Настройки» in its top «Ещё» menu on every screen. Activating it SHALL open one accessible movable dialog styled like Tessera, with command names, keyboard badges, categories and human-readable applicability conditions inspired by the VS Code Keyboard Shortcuts editor. This is a reference view; existing assignments SHALL remain unchanged.

#### Scenario: KS01 Discover and open the reference
- **GIVEN** any application screen including journal, project journal and settings
- **WHEN** the user opens «Ещё» and activates «Сочетания клавиш» immediately below «Настройки»
- **THEN** one labeled dialog SHALL open, the menu SHALL close, search SHALL receive focus, and the route SHALL remain unchanged

#### Scenario: KS02 Complete accurate contextual catalog
- **GIVEN** a reading or editing context captured before opening the help
- **WHEN** the dialog opens in «Текущий контекст», or the user chooses «Все сочетания»
- **THEN** the current view SHALL show global and applicable screen/mode categories, while all mode SHALL show the complete catalog of implemented shell, block, rich-text, inner list/table, resize, menu and time-control shortcuts
- **AND** every row SHALL explain its condition, ambiguous keys SHALL retain distinct conditions, retired Ctrl+Tab/Ctrl+Shift+Arrow structural assignments and disabled underline SHALL not be advertised
- **AND** block action labels and shortcuts SHALL come from the existing BLOCK_ACTIONS definitions rather than a second manually maintained copy

#### Scenario: KS03 Search and empty results
- **WHEN** the user searches by Russian command text, key chord or condition using different letter case or spaces around plus signs
- **THEN** the table SHALL filter within the chosen context, show its result count, and show «Ничего не найдено» if empty, with a keyboard-accessible search clear control

### Requirement: Shortcut help is movable accessible presentation state
The help dialog SHALL remain within the visual viewport through mouse/pointer dragging, resize and UI zoom; dragging its title or empty perimeter padding SHALL work without dragging controls or table text. Its long table SHALL scroll internally. Search, context selector and close SHALL be keyboard accessible; Tab SHALL stay inside the modal, Escape and «Закрыть» SHALL close it and restore the previous reachable focus/caret without scrolling the page. Dialog input SHALL not dispatch underlying block commands or CtrlS saves. Opening, filtering, dragging and closing SHALL issue no semantic graph mutation and SHALL preserve the editor instance, draft, selection, descendants and metadata. No normal-profile reload or restart is required for implementation/testing.

#### Scenario: KS04 Drag resize and narrow layout
- **WHEN** the title or empty dialog padding is dragged, or the window shrinks or zoom changes
- **THEN** the dialog SHALL remain reachable inside viewport bounds, controls SHALL not move the dialog, and overflowing results SHALL scroll inside it

#### Scenario: KS05 Focus and shortcut isolation
- **GIVEN** a block is being edited with a non-empty or untouched-empty draft and a caret/selection
- **WHEN** help opens, search receives structural/editing/save key chords, Tab cycles, and Escape or Close dismisses help
- **THEN** the same editor instance and document SHALL remain, the caret SHALL return, no note SHALL be removed or saved by the help gestures, and the route and graph revision SHALL remain unchanged

### Requirement: Rich section creation stays inside one graph block

The editor SHALL provide «Вставить секцию» for a live text selection or caret in a paragraph or heading directly under the document or under the same editable section body, including recursively nested bodies. A collapsed caret SHALL insert an empty section on its own row at the caret. A non-collapsed selection SHALL move the selected fragments into the section body in document order, preserving row type, attributes, text, marks, links and hard breaks. Unselected left and right fragments SHALL remain outside the section with their formatting. There SHALL be no redundant empty left row. A collapsed caret at a nested row end or in an empty nested row SHALL retain exactly one empty styled right continuation. A top-level insertion at the document end SHALL retain a following editable paragraph. The new section SHALL have one empty ordinary title, a body and local expanded state. An empty body SHALL have one empty ordinary paragraph. New empty text SHALL use independent default typography. Focus SHALL move to the new title, and other local disclosure SHALL remain intact. The action SHALL be unavailable with a reason when a target enters a title, table, list, column or opaque node, crosses section boundaries, includes a non-text block or has no supported live selection. The action SHALL use only the active editing pass. Placeholder labels SHALL NOT become saved text. The graph block UUID, metadata, descendants and membership SHALL remain unchanged.

#### Scenario: RES01-01 Insert between existing paragraphs
- **GIVEN** one graph block contains paragraphs A and B with the caret at the end of A
- **WHEN** the user chooses «Вставить секцию»
- **THEN** its content order SHALL be A, the expanded empty section, B
- **AND** the caret SHALL be in the section title and no graph block SHALL be created

#### Scenario: RES01-02 Unsupported insertion preserves content
- **GIVEN** the selection is inside a section title, table, list, column or opaque node, or crosses different bodies
- **WHEN** the user inspects or attempts the insertion action
- **THEN** it SHALL be unavailable with a reason and the document SHALL remain identical

#### Scenario: RES19-01 Insert at the nested body caret
- **GIVEN** a supported body row contains marked and independently styled text Alpha|Beta in a section at depth1,2 or3
- **WHEN** the user chooses the existing «Вставить секцию» action from the block editing menu
- **THEN** its nearest body SHALL contain the unchanged styled Alpha fragment, a new nested section and the unchanged styled Beta fragment in order
- **AND** no ancestor, sibling, graph block identity or graph membership SHALL change

#### Scenario: RES19-01a Use the latest caret and editing pass
- **GIVEN** the menu was opened at one supported body caret
- **WHEN** the user moves the caret while the menu is open, or ends that pass and opens the menu in a different block
- **THEN** insertion SHALL use only the latest eligible caret in the active block
- **AND** an ended editing pass SHALL never supply the insertion target

#### Scenario: RES19-02 Handle row boundaries and empty rows
- **GIVEN** the caret is at the beginning, end, or inside an empty body paragraph/heading
- **WHEN** a nested section is inserted
- **THEN** the original text SHALL remain in order and there SHALL be no extra empty left fragment
- **AND** an empty styled right continuation SHALL exist exactly once when required

#### Scenario: RES19-03 Focus and format the new section independently
- **GIVEN** the source body row is a styled heading with inline marks
- **WHEN** a nested section is created with mouse or keyboard menu activation
- **THEN** it SHALL be expanded locally with an empty ordinary title and empty paragraph body, and the caret SHALL be in its title
- **AND** typing SHALL use the new title's ordinary typography without source marks while both original row fragments retain their styles
- **AND** a saved closed ancestor locally opened before insertion SHALL remain locally open without changing its saved disclosure

#### Scenario: RES19-04 Undo and persist one semantic creation
- **GIVEN** a nested section was created at the body caret
- **WHEN** immediate editor undo is used, or the content is saved and shared undo is used
- **THEN** one corresponding history intention SHALL restore the complete preceding document
- **AND** a saved creation SHALL survive reload or desktop restart without creating graph blocks or duplicate content commits
- **AND** if editing ends while saving, a still-empty title SHALL render safely in the pending preview with an accessible empty-title label and no placeholder text in the document

#### Scenario: RES19-05 Recover a failed nested creation save
- **GIVEN** the editor has a complete newly nested draft
- **WHEN** its save is rejected or stale
- **THEN** authoritative content SHALL remain unchanged by the rejected operation and the complete nested draft SHALL remain editable with the existing error/retry behavior

#### Scenario: RES19-06 Retain cursor navigation and typography after creation
- **GIVEN** the newly created title or body contains text and blank hard-break rows
- **WHEN** the user moves through those blanks with ordinary vertical arrows
- **THEN** each blank row SHALL be visited in both directions with unchanged effective font/size and native painted caret height within1 device pixel

#### Scenario: RES20-01 Wrap the selected text
- **GIVEN** the user selects fragments of one or more consecutive supported rows in the same body
- **WHEN** the user clicks «Вставить секцию»
- **THEN** the selected fragments SHALL move into the expanded section body in their original order and formatting
- **AND** the surrounding unselected content SHALL remain outside and focus SHALL be in the new title

#### Scenario: RES20-02 Insert at the root caret
- **GIVEN** the caret is in the middle of a top-level styled row
- **WHEN** the user clicks «Вставить секцию»
- **THEN** the row SHALL split at the caret and its two fragments SHALL retain their original formatting around the new section

#### Scenario: RES20-03 Cancel section creation
- **GIVEN** a section was just created with the block menu
- **WHEN** the user chooses «Отменить» or «Отменить действие» before acknowledgement
- **THEN** a single editor undo SHALL restore the exact preceding draft and selection

#### Scenario: RES20-04 Preserve earlier typing after a saved undo
- **GIVEN** the user typed in the block before creating a section and both changes have been saved
- **WHEN** the user chooses «Отменить»
- **THEN** graph history SHALL undo only the section creation, retaining the earlier typing

#### Scenario: RES20-05 Undo a saved creation from the block menu
- **GIVEN** the live editor still displays a section after its creation was saved
- **WHEN** the user chooses «Отменить действие» in the block menu
- **THEN** the graph and visible block SHALL both show the restored document

#### Scenario: RES20-06 Cancel consecutive pending creations
- **GIVEN** the block has pending typing followed by two newly created sections
- **WHEN** two local Undo actions cancel those creations before the save
- **THEN** saving SHALL retain the earlier typing alone without saving either cancelled section
- **AND** the next graph Undo SHALL undo the typing without resurrecting a section

#### Scenario: RES20-07 Recreate the same section after graph undo
- **GIVEN** a saved creation was undone and the user opens the restored block
- **WHEN** the user wraps the same text again and immediately confirms the block
- **THEN** the recreated section SHALL be saved with the selected content

### Requirement: Rich section text is editable and retained

The editor SHALL allow editing a section title and body within the same block editing pass, preserving supported inline marks and hard breaks. A new title SHALL default to ordinary text independently of surrounding styles; its ordinary/Heading1–6 style SHALL be configurable through the caret-row contract below. The body SHALL support the paragraph/heading and inline content accepted by the canonical schema. The canonical save boundary SHALL accept recursively well-formed nested details using the same strict known-node attributes and inline validation, without reclassifying invalid known nodes as opaque. Already-saved recursively well-formed nested sections whose bodies contain paragraphs, headings or similarly safe sections SHALL also be editable. If any descendant has an unsafe legacy shape or opaque content, the enclosing unsafe section SHALL remain read-only and preserve its complete canonical subtree. Nested creation from the block editing menu SHALL follow the live body-caret insertion contract; creating section structures through paste remains unavailable. Unsupported formatting or paste SHALL NOT leave a draft the graph boundary rejects or silently drop existing nodes. A well-formed previously saved section SHALL remain editable; a schema-valid legacy shape that cannot safely be edited SHALL remain readable and preserved with an explanation rather than being normalized destructively.

#### Scenario: RES01-03 Edit title and body
- **GIVEN** an expanded section with title «Обоснование» and body «Первый вариант»
- **WHEN** the user edits the title and body and applies supported bold formatting
- **THEN** the same section SHALL retain the new text, hard breaks and bold marks in its canonical document

#### Scenario: RES01-04 Existing unusual content is preserved
- **GIVEN** a schema-valid legacy section contains an opaque node or an unusual title/body arrangement
- **WHEN** the block is opened for editing and saved without changing that section
- **THEN** its canonical subtree SHALL be preserved without loss
- **AND** an uneditable section SHALL stay readable with a visible explanation

#### Scenario: RNS01 Edit saved nested sections safely
- **GIVEN** a saved three-level section containing ordinary and heading titles and body rows
- **WHEN** the block is opened for editing
- **THEN** all safe nested titles and bodies SHALL accept text editing without dropping section boundaries or styles
- **AND** an unsafe descendant SHALL keep the enclosing subtree readable and preserved without destructive normalization

### Requirement: Rich section disclosure is a local presentation action

The user SHALL be able to expand/collapse a section in reading and editing using a labelled control separate from its editable title. Disclosure SHALL NOT change canonical content, graph revision, updatedAt, save queue or undo history. For a fresh mount of an existing section, an explicit saved boolean open value SHALL seed initial visibility; absent open SHALL mean closed. A newly inserted section SHALL open locally. Toggling SHALL NOT rewrite any saved open value. On entry to editing from the same block’s reading surface, the editor SHALL seed disclosure from the current reading state for each supported section, including nested sections. On exit from editing to reading of the same block and document, the reader SHALL seed disclosure from the editor’s current local state for each supported section, including nested sections. Fresh mounts SHALL restore matching local profile disclosure for the same graph, block and canonical document, including nested sections. Without a matching local preference or handoff, saved defaults SHALL apply.

#### Scenario: RES01-05 Toggle without graph mutation
- **GIVEN** a saved section in reading or editing and its current canonical bytes, revision and history
- **WHEN** its disclosure control is activated twice
- **THEN** the body SHALL hide then reappear with those bytes, revision and history unchanged
- **AND** editing SHALL not be entered merely by expanding a section in reading mode

#### Scenario: RES01-06 Honour legacy initial state
- **GIVEN** sections saved with open true, open false and no open value
- **WHEN** each section receives a fresh mount without a matching local preference
- **THEN** their initial body visibility SHALL respectively be expanded, collapsed and collapsed
- **AND** no save intention SHALL be emitted by mounting

#### Scenario: RST01 Transfer mixed local disclosure into editing
- **GIVEN** a reading block with a saved-closed parent and a saved-open nested section
- **WHEN** the user expands the parent, collapses the child and enters editing by pointer or keyboard
- **THEN** the parent SHALL stay expanded and the child SHALL stay collapsed
- **AND** canonical bytes and graph revision SHALL remain unchanged.

#### Scenario: RST04 Transfer local disclosure into reading on exit
- **GIVEN** a block whose saved parent is closed and whose saved nested section is open
- **WHEN** the user opens the parent, closes the child in editing and leaves by confirming or focusing another block
- **THEN** the reading parent SHALL be open and the child SHALL be closed
- **AND** the same local state SHALL seed the next editing pass without a graph write.

#### Scenario: RST05 Disclosure remains local while saving content edits
- **GIVEN** a block with a local editor disclosure change and an actual text edit
- **WHEN** the user confirms and the updated document is shown in reading
- **THEN** the reading disclosure SHALL match the editor’s local state for that document
- **AND** the saved open attributes SHALL remain unchanged.

#### Scenario: RST06 Restore independent disclosure after restart
- **GIVEN** a parent and nested sections with locally changed disclosure in reading or editing
- **WHEN** the application is restarted in the same profile
- **THEN** the matching block SHALL restore each local state including explicit closed values
- **AND** the canonical document and graph revision SHALL remain unchanged by disclosure.

#### Scenario: RST07 Ignore a preference for a different document
- **GIVEN** a stored local preference and a block whose document is then replaced
- **WHEN** the replaced document is rendered in the existing reader or opened after restart without a matching preference
- **THEN** the replacement sections SHALL use their own saved defaults.

#### Scenario: RST09 Restore local disclosure after a nested text save and restart
- **GIVEN** an open parent, an open nested section and a closed nested sibling, with a draft that contains an empty paragraph
- **WHEN** the user edits the open nested body, saves by confirmation or autosave and restarts the application
- **THEN** the saved text and all three local states SHALL be restored
- **AND** the exact disclosure key SHALL match the validated saved document, including canonical empty paragraph defaults
- **AND** the saved section open attributes and unrelated graph content SHALL remain unchanged.

### Requirement: Removing a rich section wrapper retains its contents

The editor SHALL expose «Убрать секцию» when a section is the current editing target. It SHALL replace the section with a paragraph for an ordinary title or a heading of the same level for a heading title, followed by its body nodes in their original order, preserving inline marks, line breaks and surrounding content. A title with no content SHALL add no empty title paragraph. It SHALL NOT delete the body, graph block or descendants. The caret SHALL move to the first retained body text, or to the retained title when the body has no text. One undo SHALL restore the complete preceding section for the relevant editor/shared-history stage.

#### Scenario: RES01-07 Unwrap a populated section
- **GIVEN** A, a section with marked ordinary title T and body paragraphs C and D, then B
- **WHEN** «Убрать секцию» is activated
- **THEN** the content SHALL become A, paragraph T, C, D, B with marks and hard breaks preserved
- **AND** undo SHALL restore the original section and surrounding content

#### Scenario: RES01-08 Unwrap an empty title
- **GIVEN** a section has an empty title and a nonempty body
- **WHEN** its wrapper is removed
- **THEN** the body SHALL remain in place without an additional title paragraph

### Requirement: Section saves use the existing semantic operation boundary

Section content changes SHALL use the current revision-aware semantic block-content save/settle flow. One accepted pending content batch SHALL commit atomically with one operationId and revision, with no separate subscription/response application. A repeated save of the same acknowledged document SHALL be a no-op. After autosave and web reload or desktop host restart the title, body and section boundaries SHALL remain. An empty section's placeholders SHALL NOT exempt the block from existing empty-leaf settlement rules.

#### Scenario: RES01-09 Save and reopen
- **GIVEN** a block whose newly created section has nonempty title and body
- **WHEN** autosave completes and the page reloads or desktop host restarts
- **THEN** the same block SHALL contain the saved section structure, text and marks

#### Scenario: RES01-10 Save exactly once and undo
- **GIVEN** one pending section-content batch and a subscribed block
- **WHEN** save succeeds, the same content is saved again, and shared undo is executed
- **THEN** only the first save SHALL commit and publish once
- **AND** undo SHALL restore the preceding complete document without changing graph identity or membership

#### Scenario: RES01-11 Empty section follows empty-block settlement
- **GIVEN** an edited leaf block contains only an empty section and placeholder labels
- **WHEN** its editing pass ends
- **THEN** the existing empty-leaf deletion rule SHALL apply and undo SHALL restore the block
- **AND** a block with graph descendants SHALL instead remain present

### Requirement: Failed section saves remain recoverable

A rejected or stale section save SHALL leave authoritative content unchanged and preserve the complete local draft with an actionable error. Retry SHALL use the existing authoritative reload/retry semantics and SHALL NOT silently overwrite an intervening edit. Invalid input SHALL NOT produce a partial graph update.

#### Scenario: RES01-12 Recover after rejected save
- **GIVEN** a pending edit with an H2 section title and an H4 body row and a save adapter that rejects the write
- **WHEN** autosave is attempted
- **THEN** the unsaved complete section SHALL stay editable with its rejection reason
- **AND** explicit successful retry SHALL persist that draft and its independent H2/H4 styles exactly once

#### Scenario: RES01-13 Stale edit is not overwritten
- **GIVEN** a pending section draft with independent title/body styles based on revision R and another writer has committed R+1
- **WHEN** the stale draft is submitted
- **THEN** it SHALL be rejected without changing graph state
- **AND** reload SHALL retain both the authoritative content and the recoverable styled draft without automatic overwriting

### Requirement: Section keyboard and focus preserve the rich-block contract

Enter and Shift+Enter in editable title/body SHALL insert a hard break inside the same graph block; Ctrl+Enter SHALL settle without adding a character. Ordinary Backspace/Delete SHALL edit text without implicitly removing a section boundary or merging graph blocks at title/body boundaries. Disclosure using a control SHALL support keyboard Enter/Space and expose its expanded state. If collapsing hides the caret, focus SHALL move to the section's disclosure control. Text navigation SHALL allow reaching title, body and following block content without a keyboard trap; after a last section an empty trailing paragraph SHALL be available for continued writing.

#### Scenario: RES01-14 Enter and commit preserve text
- **GIVEN** the caret is inside a section title or body
- **WHEN** Enter or Shift+Enter is pressed and then Ctrl+Enter is pressed
- **THEN** exactly one requested hard break SHALL be saved and no graph split or commit-time extra break SHALL occur

#### Scenario: RES01-15 Collapse with a body caret
- **GIVEN** the caret is inside the body of an expanded section
- **WHEN** the user collapses it using the disclosure control
- **THEN** focus SHALL be on that control with expanded false and no hidden editable selection
- **AND** keyboard activation SHALL reopen it without a graph mutation

#### Scenario: RES01-16 Continue after a final section
- **GIVEN** a section is the last substantive content inside a block
- **WHEN** the user navigates beyond its body
- **THEN** a following empty paragraph SHALL accept ordinary text in the same graph block
- **AND** Backspace at a section title/body boundary SHALL not implicitly delete its wrapper or merge graph blocks

### Requirement: Sections coexist with block presentation and semantic references

Section interaction SHALL remain usable in ordinary pages, canonical journal basic blocks and owned event rich fields, including fixed-height/fullscreen presentation. The section control SHALL be distinct from own-block sizing and graph-descendant disclosure. Hidden section content SHALL still participate in existing text projection and semantic reference extraction; code-marked reference-looking text SHALL remain literal. Disclosure controls SHALL not serialize into document text.

#### Scenario: RES01-17 Presentation controls stay independent
- **GIVEN** a block has a section, graph descendants and a fixed-height or fullscreen presentation
- **WHEN** its section is opened/closed and block sizing or descendant disclosure is changed
- **THEN** each action SHALL affect only its intended presentation and the complete document SHALL remain accessible in full/editing view

#### Scenario: RES01-18 Hidden references retain their meaning
- **GIVEN** a closed section contains a genuine page reference and a code-marked page-looking literal
- **WHEN** the document is saved and its reference projection is read
- **THEN** only the genuine reference SHALL be materialized
- **AND** closed body text SHALL remain in the plain-text projection without control labels

### Requirement: The block editing menu owns the caret-row style selector

The editor SHALL expose one selector «Стиль строки» with «Обычный текст» and «Heading 1» through «Heading 6» in the existing «Меню редактирования» panel at the top of the current block. There SHALL NOT be a second section-style panel, a selector beside every section or a style setting applied to all sections of the graph block. Existing formatting shortcuts and retained heading controls SHALL target the same current-row intention. Changing heading style SHALL NOT create a section or change its disclosure state.

#### Scenario: RES04-01 Choose style from the existing menu
- **GIVEN** a block with two sections is being edited and its editing menu is open
- **WHEN** the user inspects the style controls
- **THEN** the existing top panel SHALL contain one current-row selector offering ordinary text and all six heading levels
- **AND** no per-section selector or block-wide section-style control SHALL be present

#### Scenario: RES04-01 Existing shortcuts share the current-row command
- **GIVEN** the caret is in one section title
- **WHEN** existing ordinary/Heading1–6 formatting shortcuts are used
- **THEN** only that title SHALL receive the chosen style with its selection retained
- **AND** a shortcut over multiple logical rows SHALL leave every row unchanged

### Requirement: Heading style affects only the logical row at the caret

The style action SHALL target the paragraph, heading or section title containing the caret. This rich-text formatting unit is called a logical row; soft wrapping and inline hard breaks SHALL NOT create another target. Enter/Shift+Enter SHALL retain their existing editing contract. Formatting a title SHALL affect only that section title; formatting a body row SHALL affect only that body paragraph/heading. Text, inline marks, links, hard breaks, other row styles, section boundaries and outer block identity/metadata/descendants SHALL be preserved. A section's style SHALL NOT be inherited by newly created sections.

#### Scenario: RES04-02 Style section titles independently
- **GIVEN** sections A and B have ordinary titles and body paragraphs
- **WHEN** the user sets A's title to H2 and B's title to H3 using the caret-row selector
- **THEN** A SHALL retain H2 and B SHALL retain H3 independently and their bodies SHALL remain unchanged
- **AND** a subsequently created section SHALL have an ordinary title

#### Scenario: RES04-03 Style one body row
- **GIVEN** a section body contains paragraphs P1, P2 and P3 and the caret is in P2
- **WHEN** the user selects H4 in the block editing menu
- **THEN** only P2 SHALL become a level4 heading with its text and inline marks preserved
- **AND** P1, P3, the section title and sibling sections SHALL retain their preceding content and styles

#### Scenario: RES04-12 Wrapping does not change the target
- **GIVEN** one logical row contains a hard break and wraps onto additional visual lines in a narrow window
- **WHEN** the user changes its style from a caret in a wrapped fragment
- **THEN** the style SHALL apply to that logical rich-text row and preserve its hard break
- **AND** resizing or zoom SHALL neither move the target to another row nor change another row's style

### Requirement: The style selector follows the actual editing selection

Moving the caret by pointer or keyboard between supported logical rows SHALL update the selector to that row's actual ordinary/heading style without changing the document, graph revision, timestamps, draft queue or history. A selection wholly within one supported row SHALL target that row. Read-only mode, no valid current caret target, an opaque/nontext target, a selection spanning multiple rows or an ended/changed editing pass SHALL make the action unavailable with a reason. An action SHALL NOT reuse a stale target from another block or editing pass.

#### Scenario: RES04-04 Follow the caret without mutation
- **GIVEN** row A is H2, row B is H3 and row C is ordinary text
- **WHEN** the caret moves between A, B and C by pointer and keyboard
- **THEN** the selector SHALL respectively show H2, H3 and ordinary text
- **AND** the moves and menu synchronization SHALL produce no document/save/history change

#### Scenario: RES04-06 Invalid target does not reuse an old row
- **GIVEN** a previously valid formatting target is followed by a multi-row selection, unsupported target, read-only context or ended editing pass
- **WHEN** the user inspects or attempts the style action
- **THEN** it SHALL be unavailable with a reason and no row SHALL change
- **AND** a target remembered from another block or editing pass SHALL not be formatted

### Requirement: Menu formatting retains caret and editing continuity

Opening/using the block editing menu SHALL retain the supported logical target and caret or same-row selection while DOM focus is on the menu. Applying a style SHALL restore that selection in the same row and allow typing at the original logical text offset. Supported marks, link targets and selection direction SHALL remain. A matching save acknowledgement or unchanged authoritative snapshot SHALL NOT reset the caret, rebuild the editing pass, duplicate the style action or replace a newer manual caret placement.

#### Scenario: RES04-05 Continue typing at the original position
- **GIVEN** the caret is at `Alpha |Beta Gamma` inside a section title or body row
- **WHEN** the user selects H2 from the block editing menu and types X
- **THEN** that row SHALL contain `Alpha XBeta Gamma` and retain the caret after X
- **AND** every other row SHALL retain its preceding content and style

#### Scenario: RES04-11 Save acknowledgement preserves the latest caret
- **GIVEN** the user changed the current row style with the caret at `Alpha |Beta Gamma`
- **WHEN** its save is acknowledged or an unchanged snapshot is published and the user types X
- **THEN** the same row SHALL contain `Alpha XBeta Gamma` without an extra mutation from the acknowledgement
- **AND** a newer manual caret placement made before acknowledgement SHALL take precedence

### Requirement: Independent section styles persist through semantic saves

Each section title's ordinary/heading level SHALL be retained as its own semantic document content, independently from disclosure and other sections. Save, reload, desktop restart and reading/editing transitions SHALL preserve title/body levels and render matching semantics. One effective formatting action SHALL be one undoable editor intention and follow the existing atomic semantic save boundary; selecting an already active style SHALL be a no-op. A rejected or stale formatting save SHALL keep the complete styled draft and follow existing retry semantics.

#### Scenario: RES04-07 Change and undo one row style
- **GIVEN** a saved block with independently styled sections
- **WHEN** one effective row-style action is saved, the same style is selected again and that effective action is undone
- **THEN** only the effective change SHALL produce a save operation and the repeated selection SHALL be a no-op
- **AND** undo SHALL restore only the changed row's preceding style and selection-stage document without losing any content

#### Scenario: RES04-08 Reopen independent styles
- **GIVEN** one section title is H2, another title is H3 and a body row is H4
- **WHEN** their save completes and the user reloads or restarts the host and returns to reading/editing
- **THEN** all three levels SHALL remain independent and reading/editing SHALL show the same heading semantics

### Requirement: Styled titles retain legacy compatibility and safe unwrapping

A legacy section title without a declared heading level SHALL remain ordinary text and SHALL NOT be rewritten merely by loading or moving the caret. Invalid supplied heading levels SHALL be rejected atomically with the existing failed-save explanation and recoverable input. Removing a styled section wrapper SHALL retain the title as a heading of the same level followed by its unchanged body, while an ordinary title SHALL become a paragraph. Title style SHALL NOT affect plain-text/reference meaning or create graph entities.

#### Scenario: RES04-09 Read a legacy ordinary title
- **GIVEN** a legacy document whose section title has no stored heading level
- **WHEN** it is loaded and the caret is placed in its title
- **THEN** it SHALL render as ordinary text and the selector SHALL show ordinary text without a save or document rewrite

#### Scenario: RES04-10 Unwrap a heading title
- **GIVEN** a section title is H3 with inline marks and a following body
- **WHEN** «Убрать секцию» is executed
- **THEN** the title SHALL become an H3 heading with those marks followed by the same body nodes
- **AND** undo SHALL restore the section with its individual title level

#### Scenario: RES04-13 Reject an invalid heading level
- **GIVEN** a saved valid section and an incoming document with a non-integer, non-numeric or out-of-range title heading level
- **WHEN** that document is submitted to save
- **THEN** it SHALL be rejected before any graph mutation with a visible reason and recoverable input
- **AND** existing content, revision and history SHALL be unchanged

### Requirement: Block menu exposes effective row typography
The existing block editing menu SHALL contain labelled Font and Font size controls for the current supported paragraph, heading or section title. The default SHALL remain locally bundled Inter14px; explicit heading and legacy font styles SHALL be represented consistently in reading/editing. Cursor movement and inspection SHALL show effective insertion typography without graph/draft/history changes. Soft wraps and hardBreak SHALL not create a new formatting target. Same-row mixed selections SHALL be identified as mixed rather than reported as a false uniform value.

#### Scenario: RTY01 Inspect current values
- **GIVEN** unformatted text, an empty hard-break line and independently styled sections
- **WHEN** the caret moves between them and the menu is inspected
- **THEN** its fields SHALL show the effective font and CSS pixel size for each target without a content mutation

#### Scenario: RTY02 Inspect mixed inline typography
- **GIVEN** a same-row selection includes different canonical font marks
- **WHEN** the typography fields are inspected
- **THEN** differing properties SHALL be reported as mixed and existing marks SHALL remain intact

### Requirement: Typography actions affect one logical row
A valid typography action SHALL apply only the requested font property to the current logical row, including empty paragraphs/titles. The corresponding inline font overrides in that row SHALL be normalized, preserving other font properties, marks, links, text, breaks, neighboring rows and section disclosure. Font changes SHALL not alter heading semantic level. Selecting a heading style SHALL restore its standard size for that row while retaining its family.

#### Scenario: RTY03 Set independent row typography
- **GIVEN** two sections and a body row with different typography
- **WHEN** the current row's family or size is changed
- **THEN** only that property of that row SHALL change and its text/selection/other formatting SHALL remain

#### Scenario: RTY04 Resize a semantic heading
- **GIVEN** a heading has semantic level H2
- **WHEN** its font size becomes16px and the document is saved/reopened
- **THEN** it SHALL remain an H2 rendered at16px in reading/editing
- **AND** choosing H2 explicitly again SHALL restore its standard size without changing siblings

#### Scenario: RTY05 Configure an empty title
- **GIVEN** an empty section title
- **WHEN** its font and size are changed and it is saved/reopened
- **THEN** its typography SHALL persist without placeholder text becoming content

### Requirement: Typography controls preserve safe editing continuity
Typography actions SHALL use the same live block/pass and mapped row selection contract as heading formatting. Invalid multirow/opaque/read-only/destroyed/foreign/stale/deleted targets SHALL be unavailable and never fall back to another row. Size input SHALL accept only integer1…512 CSS px, apply once on Enter or valid blur, cancel on Escape, and visibly reject invalid input without mutation. Enter confirmation SHALL restore the original text selection; keyboard traversal SHALL remain usable. Save acknowledgements SHALL not remount or reset a newer caret.

#### Scenario: RTY06 Reject invalid values and targets
- **GIVEN** an invalid size or invalid/stale editing target
- **WHEN** typography application is attempted
- **THEN** no document/history/graph mutation SHALL occur and a reason SHALL be available

#### Scenario: RTY07 Confirm or cancel menu input
- **GIVEN** a caret or reversed selection within one row
- **WHEN** the user confirms valid size input, cancels with Escape or traverses controls
- **THEN** only confirmed input SHALL apply once and the intended selection/editing pass SHALL be retained

### Requirement: Empty hard-break caret matches effective typography
With equal effective font and size, the native caret SHALL have consistent painted height on text and the immediately following empty hard-break line. Fixing this display defect SHALL preserve line spacing, document bytes, selection mapping and typing behavior. Service DOM elements SHALL not become canonical content.

#### Scenario: RTY08 Navigate into the empty line
- **GIVEN** long unformatted text followed by two hardBreak and further text in one paragraph
- **WHEN** the caret moves to the first empty line and text is typed
- **THEN** typography SHALL remain Inter14px, painted caret height SHALL match within1 device px, and the text SHALL appear between the existing breaks
- **AND** navigation and the display fix alone SHALL create no save/history operation

### Requirement: Typography persists through existing semantic commands
Typography SHALL persist losslessly through JSON save/reload/restart, with the worker remaining the sole graph authority. Each effective pending content batch SHALL commit atomically with one operationId/revision/publication. Uniform repeated values SHALL be no-ops. Undo SHALL restore preceding content at the existing editor/shared-history stage. Rejected/stale saves SHALL preserve complete recoverable styled input and existing Retry semantics.

#### Scenario: RTY09 Save repeat and undo
- **GIVEN** one effective row typography edit and a subscribed block
- **WHEN** it is saved, the same uniform value is reapplied and undo is executed
- **THEN** the effective batch alone SHALL commit/publish once and undo SHALL restore the original document/identity

#### Scenario: RTY10 Reopen or recover a styled draft
- **GIVEN** independently styled title/body rows
- **WHEN** save succeeds and the host restarts or a save is rejected/stale
- **THEN** accepted typography SHALL reopen unchanged and rejected input SHALL remain recoverable without overwriting foreign content

### Requirement: Typography codec additions preserve existing contracts
The additive font-size override and section title typography SHALL not change existing heading-size-to-level interpretation, plain-text/reference meaning, graph identity or old valid documents. New invalid overrides SHALL be rejected atomically; mounting legacy content SHALL not rewrite it. Existing canonical font marks SHALL remain readable and retained through editing.

#### Scenario: RTY11 Preserve legacy and reject invalid overrides
- **GIVEN** valid legacy font data or a supplied invalid typography override
- **WHEN** the document is edited unchanged or submitted to save
- **THEN** valid data SHALL round-trip without loss and invalid input SHALL be rejected before graph mutation

#### Scenario: RTY12 Fit typography controls in narrow editors
- **GIVEN** the block menu is open in a narrow journal/page/event editor
- **WHEN** fonts, sizes and heading controls are used with pointer/keyboard
- **THEN** controls SHALL remain readable/reachable without covering text, clipping content or duplicating the toolbar

### Requirement: Vertical rich-editor navigation visits empty hard-break rows
Within a supported paragraph, heading or section title, plain ArrowUp and ArrowDown SHALL move through each empty visual row produced by consecutive hardBreak, one row per key event in both directions. Wrapped text SHALL retain normal browser vertical movement. Leading and trailing empty rows SHALL remain reachable. Repeated plain arrow events SHALL follow the same rule.

#### Scenario: RVN01 Move upward through empty rows
- **GIVEN** one or several empty hard-break rows above the first visual line of text
- **WHEN** ArrowUp is pressed repeatedly
- **THEN** each empty row SHALL receive the caret before the previous text row

#### Scenario: RVN02 Move downward through empty rows
- **GIVEN** one or several empty hard-break rows below a wrapped text row
- **WHEN** ArrowDown is pressed repeatedly
- **THEN** each empty row SHALL receive the caret before the following text row

#### Scenario: RVN03 Reach leading and trailing empty rows
- **GIVEN** a supported text row begins or ends with consecutive hardBreak
- **WHEN** the caret moves vertically toward those empty rows
- **THEN** they SHALL be visited individually without escaping the editing block

### Requirement: Vertical navigation preserves typography and graph content
Vertical movement alone SHALL leave canonical text, breaks, marks, section state, graph identities, revision and history unchanged. The current font and size SHALL remain accurate and the native caret height SHALL stay consistent with equal effective typography, including custom size and zoom. Typing on an empty row reached by ArrowUp SHALL insert exactly there through the existing semantic save/undo path.

#### Scenario: RVN04 Inspect unchanged typography on an empty row
- **GIVEN** equal font and size on text and the adjacent empty row
- **WHEN** the caret moves between them using vertical arrows
- **THEN** the menu SHALL report the same effective font/size and native painted caret height SHALL differ by at most1 device pixel

#### Scenario: RVN05 Navigate without saving
- **GIVEN** a saved rich document and an authoritative snapshot
- **WHEN** the user traverses the empty rows in both directions
- **THEN** the full snapshot, document and revision SHALL be unchanged

#### Scenario: RVN06 Type on the reached empty row
- **GIVEN** ArrowUp reached an empty row between existing breaks
- **WHEN** a character is typed, saved and undone
- **THEN** only that insertion SHALL be saved and undo SHALL restore the preceding document and identity

### Requirement: Empty-row arrow repair retains existing key ownership
The repair SHALL apply only to plain vertical arrows in supported editable text contexts with empty hard-break rows. Modifier shortcuts, Shift selection, composition, read-only editors, noncollapsed selections, tables/lists/opaque contexts and textblock boundary navigation SHALL retain their existing handlers. It SHALL not prevent the browser default movement, manufacture text/graph transactions or replace native caret drawing.

#### Scenario: RVN07 Retain modifiers and unsupported contexts
- **GIVEN** a modifier/composition/selection/control or unsupported editor context
- **WHEN** its navigation event is delivered
- **THEN** the empty-row repair SHALL decline ownership and leave existing behavior intact

#### Scenario: RVN08 Retain textblock boundaries
- **GIVEN** a caret at a visual textblock boundary or a row without empty hard-break lines
- **WHEN** a vertical arrow is pressed
- **THEN** existing native/editor boundary behavior SHALL remain responsible and content SHALL stay unchanged

### Requirement: Nested section navigation preserves each visual empty row and typography
Plain ArrowUp and ArrowDown inside an expanded saved section at any supported nesting depth SHALL visit each empty hard-break row in ordinary or heading titles and body rows before reaching neighboring text. With equal effective typography, each text and empty position SHALL report the same font/size and native painted caret height within1 device pixel, including explicit typography and zoom. Leading and trailing empty rows SHALL follow the same rule. Correcting caret display SHALL preserve line spacing and visible text geometry. Movement SHALL not change canonical content, styles, disclosure, graph revision or history. Intentionally different row styles SHALL remain independent.

#### Scenario: RNS02 Traverse nested title and body blanks
- **GIVEN** expanded sections at depths1,2,3 with one or several empty lines in titles and bodies
- **WHEN** the user moves vertically in both directions
- **THEN** every empty row SHALL receive the caret once per arrow event and font/size/painted caret SHALL remain consistent within that row
- **AND** canonical document and authoritative snapshot SHALL be unchanged

#### Scenario: RNS03 Edit and persist the reached nested row
- **GIVEN** a nested title or body empty row reached with ArrowUp
- **WHEN** the user types, saves, reloads or restarts the desktop host and undoes the edit
- **THEN** insertion SHALL be at that exact row, saved nesting/styles SHALL survive reopening and undo SHALL restore the preceding complete document

#### Scenario: RNS04 Local disclosure and independent styles
- **GIVEN** parent and child sections with independently styled titles and bodies
- **WHEN** the child is toggled twice, the parent is toggled twice and a child row is formatted
- **THEN** disclosure alone SHALL leave graph state unchanged, hidden caret focus SHALL move to the owning control and formatting SHALL affect only the current child row

### Requirement: Rich section icons and text share one disclosure gutter

In reading and editing, a collapsed rich section SHALL show the supplied circle-plus SVG geometry. An expanded section SHALL show circle-minus and SHALL draw one vertical guide below the icon, centered on its horizontal midpoint. A collapsed section SHALL draw no guide. Both decorative glyphs SHALL occupy 12 by 12 CSS px with a rendered 1 CSS px stroke, using the existing keyboard disclosure control. In reading, the 12 CSS px icon SHALL be the pointer disclosure target and display the pointer cursor. The rest of the title row SHALL display the text cursor and activate normal block editing on primary pointer input. In editing the existing larger disclosure target SHALL remain available. The vertical guide SHALL retain its 1 CSS px width. At each supported nesting level, the title and body SHALL start at the same horizontal text inset, before any explicit alignment of text. Disclosure icons SHALL remain decorative parts of the existing mouse and keyboard controls and SHALL NOT enter editable text.

#### Scenario: RSD01 Match the icon and line to local disclosure
- **GIVEN** a collapsed rich section in reading or editing
- **WHEN** the user expands it and collapses it again
- **THEN** the icon SHALL change from circle-plus to circle-minus and back
- **AND** the guide SHALL be present only while open and share the icon center axis
- **AND** the canonical graph snapshot SHALL remain unchanged

#### Scenario: RSD02 Align title and body at each depth
- **GIVEN** an ordinary section containing a nested section with a Heading 2 title
- **WHEN** both sections are expanded
- **THEN** the title and the body text in each section SHALL have the same horizontal origin
- **AND** changing the child disclosure SHALL leave the parent guide and icon intact

#### Scenario: RSD03 Preserve section formatting when entering the editor
- **GIVEN** expanded sections in a block with an ordinary title and a nested Heading 2 title
- **WHEN** clicking the block opens its editor
- **THEN** sections in the same disclosure state SHALL retain their text positions, font family, font size, line spacing, icon position and guide geometry

#### Scenario: RST02 Preserve blank line boxes on entry to editing
- **GIVEN** paragraphs before and inside expanded sections containing terminal hard breaks or empty rows, followed by a nested Heading 2 section
- **WHEN** the user enters editing
- **THEN** blank rows, subsequent section positions and section heights SHALL match the reading surface
- **AND** a decorative line end SHALL add no logical caret offset.

#### Scenario: RST03 Render compact glyphs at every section depth
- **GIVEN** an ordinary section and a nested section in reading or editing
- **WHEN** the sections are expanded or collapsed
- **THEN** the circle-minus and circle-plus glyphs SHALL render at the specified dimensions and stroke
- **AND** the guide SHALL remain centered and retain its width when shown.

#### Scenario: RST08 Split the reading icon and title actions
- **GIVEN** ordinary and nested section titles in reading
- **WHEN** the user clicks directly on an icon
- **THEN** its section SHALL toggle and stay in reading
- **AND** an unmodified primary click on title text, including linked text, SHALL enter editing without toggling that section
- **AND** linked text SHALL retain modified-pointer and keyboard link activation
- **AND** the native named disclosure control SHALL remain keyboard operable.

### Requirement: Pointer activation preserves the clicked empty row

An ordinary primary click on a rendered empty line in a readable rich block SHALL enter editing and place the caret in that exact line. This applies to standalone empty paragraphs and empty lines produced by stored hard breaks, including leading, consecutive and trailing lines in supported ordinary and nested section bodies and titles. Decorative reader line ends SHALL add no logical offset. Existing text clicks, disclosure controls, keyboard focus and numeric command/session offsets SHALL retain their behavior. Activation alone SHALL leave the graph and document unchanged.

#### Scenario: RCE01 Insert in the clicked empty line
- **GIVEN** a visible blank line in plain text, a rich paragraph, an empty paragraph or a nested section title or body
- **WHEN** the user clicks that line in reading and types in the mounted editor
- **THEN** the text SHALL appear on the clicked line with its surrounding breaks, content and styles preserved
- **AND** the click alone SHALL leave the graph unchanged.

### Requirement: Rich tables are document content within one graph block
The editor SHALL create and edit document tables at a collapsed caret in a top-level paragraph or heading of the active rich block. It SHALL preserve the surrounding styled text in order, provide a trailing editable paragraph, focus the first data cell (or first available cell if no data cell exists) and expose labelled row/column counts with defaults of 3 by 3. It SHALL offer top-header, left-header and matrix templates. Creation SHALL be unavailable with a reason in a section, cell, list, column, opaque node or noncollapsed selection. New tables SHALL contain at least one row and one column. A table action SHALL NOT create graph blocks, change block UUID, page, parent, descendants or graph order.

#### Scenario: RBT01 Insert at the live styled caret
- **GIVEN** a caret between styled text A and B in the active block
- **WHEN** the user inserts a 3 by 3 table from the block editing menu
- **THEN** A, the table and B SHALL remain in that order with surrounding formatting intact and focus in the first data cell
- **AND** the graph block tree SHALL remain unchanged

#### Scenario: RBT02 Reject an unsupported insertion target
- **GIVEN** a section title/body, cell, list, opaque node or noncollapsed selection is the live target
- **WHEN** table insertion is inspected or attempted
- **THEN** it SHALL be unavailable with a reason and SHALL leave content and selection unchanged

### Requirement: Rich table cells support existing document formatting
Ordinary and header cells SHALL support paragraphs, hard breaks, existing inline marks and safe links, H1–H6, bulleted and numbered lists with up to eight nesting levels for newly authored content. Formatting SHALL affect only the selected cell text or current inner paragraph/list item, not adjacent cells. Graph-level list/block commands SHALL NOT be used for cell lists. Existing saved content beyond this editable subset SHALL remain readable and preserved without reinterpretation or an implicit save.

#### Scenario: RBT03 Edit formatted list content in a cell
- **GIVEN** adjacent cells contain distinct text
- **WHEN** the user creates nested bulleted and numbered items, a heading and a safe link in one cell and saves
- **THEN** all supported content SHALL survive reopening in that cell alone with no graph child blocks

#### Scenario: RBT04 Preserve legacy content
- **GIVEN** a table contains a future opaque cell descendant or content outside the editable subset
- **WHEN** the block is opened and another supported cell is edited
- **THEN** the unsupported subtree SHALL remain readable and byte-for-byte preserved
- **AND** actions that cannot preserve it SHALL be unavailable with a reason

### Requirement: Rich table headers independently identify both axes
The first row and first column SHALL independently toggle header semantics, including both together for a matrix. Toggling SHALL preserve content and dimensions, be undoable and never rotate text. Reading and editing SHALL distinguish row and column header relationships accessibly. Adding or moving data rows/columns SHALL retain the configured header band at the first position; header-band moves SHALL be unavailable with a reason.

#### Scenario: RBT05 Change orientation without data loss
- **GIVEN** a table with different content in every cell
- **WHEN** top, left and both header modes are enabled and undone
- **THEN** each mode SHALL retain all cell content and expose the appropriate row and column header relationships

### Requirement: Rich table structural actions are reversible
The editor SHALL offer labelled insert-before/after and delete actions for rows and columns, whole-table deletion and single-step row-up/down and column-left/right movement. Movement SHALL preserve complete cell subtrees and widths associated with moved columns. A boundary move SHALL be unavailable and SHALL create no history or save operation. Deleting the last row or column SHALL remove the table and focus an adjacent editable paragraph. Each structural action SHALL be one undoable intention with an immediately preceding history boundary so earlier typing is retained. Legacy spanning cells SHALL be preserved; structural changes to a table containing spans SHALL be unavailable with a reason in this stage, except whole-table deletion.

#### Scenario: RBT06 Move a whole data row or column
- **GIVEN** a matrix with distinct formatted cells and column widths
- **WHEN** a data row moves up or a data column moves left and the action is undone
- **THEN** complete associated content SHALL move together and one undo SHALL restore its prior order and widths

#### Scenario: RBT07 Delete the final dimension explicitly
- **GIVEN** a table with one remaining row or column
- **WHEN** that final dimension or the whole table is deleted
- **THEN** the table SHALL be removed with a reachable paragraph and one undo SHALL restore it

#### Scenario: RBT08 Protect legacy merged cells
- **GIVEN** a saved table contains a cell spanning rows or columns
- **WHEN** the user opens it and inspects structural actions
- **THEN** the spans SHALL remain intact, text editing SHALL remain available where safe and incompatible actions SHALL explain their unavailability

### Requirement: Rich table keys have explicit ownership
Inside a table, Tab and Shift+Tab SHALL move between cells in row-major order, including when the caret is in an inner list; list indentation SHALL remain available through labelled controls. Tab in the final cell SHALL append one row within the creation limits. Shift+Tab in the first cell SHALL reach a preceding text paragraph in the same block, creating an empty paragraph only if absent. Enter in ordinary cell text SHALL insert a hard break, Enter in a list item SHALL create the next item, and Enter in an empty item SHALL exit that list level within the same cell. Shift+Enter SHALL insert a hard break. A labelled new-paragraph action SHALL create a paragraph inside the cell. Ctrl+Enter SHALL settle without adding content. A labelled action SHALL reach the paragraph after the table without adding a row. Arrow keys SHALL navigate text/cells without graph mutations. Escape SHALL first close the innermost table popup or clear a cell-range selection, then retain the existing block-menu/pass behavior. Composition SHALL not trigger structural commands. Physical Alt-arrow block commands SHALL retain their existing ownership. These cell-specific rules override list Tab ownership only within a table; outside tables existing keys SHALL remain unchanged.

In a personal view that omits rows or columns, table navigation SHALL skip omitted cells and final-visible-cell Tab SHALL exit to the following paragraph without appending a table row, reusing an existing paragraph or creating one undoable paragraph only when absent. With no omitted items the existing rules SHALL remain unchanged.

#### Scenario: RBT09 Navigate from a list through the table
- **GIVEN** the caret is in a list in a table cell
- **WHEN** Tab, Shift+Tab and labelled list-indent controls are used
- **THEN** Tab SHALL navigate cells, indentation SHALL affect only the list and the graph tree SHALL remain unchanged

#### Scenario: RBT10 Edit list lines and commit
- **GIVEN** an ordinary cell paragraph and a list item
- **WHEN** Enter, Shift+Enter, empty-item Enter and Ctrl+Enter are used in their documented contexts
- **THEN** the requested break/item/list exit SHALL occur inside the cell and committing SHALL add no extra content

#### Scenario: RBT11 Reach table boundaries without a trap
- **GIVEN** the caret is in the first or final cell
- **WHEN** first-cell Shift+Tab, final-cell Tab or the after-table action is used
- **THEN** the caret SHALL reach the preceding paragraph, one appended row or the following paragraph respectively

#### Scenario: RBT12 Retain composition and outer keyboard contracts
- **GIVEN** composition, a table popup/range selection, or text outside a table
- **WHEN** Enter, Escape or an existing outer key is received
- **THEN** only its documented context SHALL own the event and no unintended graph structural operation SHALL occur

#### Scenario: RTS233 Navigate visible cells without appending hidden data
- **GIVEN** a table has omitted rows or columns and an existing following paragraph
- **WHEN** Tab or Shift+Tab traverses its visible cells
- **THEN** omitted cells SHALL be skipped and final-visible-cell Tab SHALL reach the following paragraph without a graph edit
- **AND** after Show all the original append-last-row rule SHALL apply again
- **AND** contextual Shift+Tab help SHALL explicitly identify the first cell among visible cells and the paragraph before the table

### Requirement: Rich table selection and clipboard preserve rectangles
Users SHALL select a rectangular cell range with pointer or Shift+Arrow, copy it as safe HTML and TSV, and clear its contents without deleting rows/columns. Within a table, normal paste SHALL prefer HTML and otherwise interpret a rectangular TSV grid. Explicit plain-text paste SHALL retain literal characters within a single text target both inside and outside tables, without distributing cells or interpreting markup. Outside tables the existing normal HTML/Markdown paste SHALL remain responsible; TSV-only input SHALL create a table only through the labelled paste-as-table action at a supported insertion target. A one-cell TSV paste SHALL insert text normally. A rectangular paste SHALL replace a matching selected rectangle, or fill from the active cell and append missing trailing rows/columns when no range is selected. A mismatched selected rectangle SHALL be rejected with a visible reason. HTML table paste inside a cell SHALL distribute cells rather than create a nested table. Trailing empty cells and rows SHALL be retained; external spreadsheet HTML SHALL not import scripts or event handlers. A paste SHALL be one local undo unit. Unsafe, nonrectangular, unsupported or oversized input SHALL fail before any document change with recoverable input and an explanation. Newly created/pasted tables SHALL be limited to 100 rows, 50 columns and 5000 logical cells, with the existing 1,000,000-character/100-level clipboard bounds retained. Legacy larger schema-valid tables SHALL not be truncated merely by loading.

#### Scenario: RBT13 Paste and copy a spreadsheet rectangle
- **GIVEN** TSV or HTML representing a 2 by 3 rectangle including trailing empty cells
- **WHEN** it is pasted at a supported target, copied and pasted again
- **THEN** dimensions, cell order, supported rich content and empty positions SHALL survive and one undo SHALL reverse each paste

#### Scenario: RBT14 Paste into an existing table
- **GIVEN** a matching selected range or a single active cell near the table edge
- **WHEN** a rectangular clipboard grid is pasted
- **THEN** it SHALL replace the matching range or grow trailing dimensions from the active cell without a nested table

#### Scenario: RBT15 Reject unsafe or incompatible paste atomically
- **GIVEN** a mismatched range, malformed grid, unsafe markup or input exceeding any declared bound
- **WHEN** paste is attempted
- **THEN** unsafe markup SHALL be sanitized where supported and remaining invalid input SHALL be rejected before document mutation with an explanation

#### Scenario: RBT16 Clear a range without deleting the table
- **GIVEN** a selected rectangular cell range
- **WHEN** the labelled clear-content action is used
- **THEN** each selected cell SHALL become an empty paragraph, dimensions and unselected content SHALL remain and one undo SHALL restore the range

#### Scenario: RBT28 Keep explicit plain-text paste literal outside a table
- **GIVEN** clipboard text contains tabs, newlines and Markdown at a top-level text caret
- **WHEN** explicit plain-text paste is used, or the labelled paste-as-table action is separately chosen
- **THEN** explicit plain-text paste SHALL retain literal text and only the separately chosen table action SHALL interpret a valid TSV rectangle

#### Scenario: RBT29 Keep explicit plain-text paste literal inside a table
- **GIVEN** clipboard text contains a rectangular TSV grid and markup at a text caret inside one cell
- **WHEN** explicit plain-text paste is used
- **THEN** the exact literal characters SHALL remain in that cell without a new table or changes to adjacent cells

### Requirement: Rich table layout and focus remain usable in each block surface
Users SHALL resize columns with pointer and a labelled numeric width control. Previewing a resize SHALL remain local; completing a changed width SHALL produce one undoable content intention and cancelling SHALL restore the preceding width. Widths SHALL be positive bounded values accepted by the existing document contract. Wide tables SHALL scroll horizontally inside their wrapper without horizontally scrolling the main pane. Table controls SHALL remain reachable by keyboard at a 360 CSS-pixel viewport and at existing supported zoom levels, in ordinary pages, journal basic blocks and owned event fields. Reading and editing SHALL retain header, list, width and content semantics. Pointer activation SHALL address the clicked cell/inner text or empty position in the same block without relying on a global DOM index. Opening menus, selection and scrolling alone SHALL cause no save/history/revision changes; ending a pass while a resize is active SHALL finish that resize exactly once before settlement.

#### Scenario: RBT17 Resize and cancel
- **GIVEN** a saved table and a column width
- **WHEN** a resize is completed, undone or cancelled
- **THEN** completion SHALL retain the new width once, undo SHALL restore it and cancellation SHALL make no content change

#### Scenario: RBT18 Read edit and navigate a narrow table surface
- **GIVEN** a wide formatted matrix in a page, journal or event field
- **WHEN** it is read and edited at a narrow viewport or supported zoom, and an empty cell is clicked
- **THEN** controls and all cells SHALL remain reachable, the main pane SHALL not scroll horizontally and the caret SHALL enter the clicked cell

### Requirement: Rich table saves retain authority history and references
Each accepted pending table-content batch SHALL use the existing revision-aware semantic save/settle path and publish once with one operationId and monotonic revision. Re-saving the acknowledged document SHALL be a no-op. Structural table actions SHALL flush preceding pending typing, create their own history boundary and serialize subsequent saves so a saved undo reverses that action alone. Unsaved table actions SHALL undo locally. Stale/rejected saves SHALL retain the complete draft without overwriting authoritative foreign content. No automatic stale rebase is introduced. Accepted table structure, text, marks, headers and widths SHALL survive reload and desktop host restart. Reference extraction SHALL retain existing semantic non-code references and exclude code-marked literals throughout cells/lists without manufacturing references across cell boundaries.

#### Scenario: RBT19 Save once and reopen
- **GIVEN** one pending formatted-table change and a subscribed block
- **WHEN** it is saved, repeated unchanged and reopened after reload or desktop restart
- **THEN** one effective transaction/publication SHALL occur and the accepted complete document and block identity SHALL survive

#### Scenario: RBT20 Reject stale table input without losing it
- **GIVEN** a full local table draft based on an older revision
- **WHEN** another writer commits and the local save is rejected
- **THEN** the foreign committed table SHALL remain authoritative and the complete local draft SHALL remain recoverable with the existing reload/retry explanation

#### Scenario: RBT21 Undo structure independently of preceding typing
- **GIVEN** typing followed by table insertion, move, deletion, paste or a completed resize
- **WHEN** the action is undone before acknowledgement or after its saved acknowledgement
- **THEN** the appropriate local/shared undo SHALL reverse that action alone and SHALL retain preceding typing without resurrecting cancelled actions

#### Scenario: RBT22 Retain semantic reference meaning
- **GIVEN** different cells/lists contain genuine page/block references and code-marked reference-looking literals
- **WHEN** the table is saved or moved internally
- **THEN** genuine references alone SHALL be derived with existing semantics and cell boundaries SHALL not join unrelated reference fragments

### Requirement: Rich table sorting changes complete saved rows
The DB-graph Tessera editor SHALL offer ascending and descending stable sorting of all data rows by one chosen column, including filtered and manually hidden rows. The first top-header row SHALL remain fixed; left-header cells SHALL move with their whole rows. Complete cell subtrees, marks, lists, spans-free dimensions, widths and unrelated document content SHALL be preserved. The control SHALL explicitly state that hidden rows participate. Already sorted input SHALL create no operation.

#### Scenario: RTS201 Stable whole-row sort
- **GIVEN** a rectangular matrix contains duplicate keys and distinct formatted rows
- **WHEN** ascending and descending sorting are applied
- **THEN** equal keys SHALL retain their preceding relative order in both directions; the top header SHALL remain first and left headers SHALL travel with their complete rows

#### Scenario: RTS202 Include hidden records without dropping them
- **GIVEN** some rows are filtered out or manually hidden
- **WHEN** the user sorts the table
- **THEN** all data rows SHALL participate once, no row SHALL disappear from storage and hidden-row settings SHALL follow their rows

#### Scenario: RTS203 Repeat an already satisfied sort
- **GIVEN** the selected ordering already holds
- **WHEN** the same sort is requested
- **THEN** document, selection, graph revision, history and publication count SHALL remain unchanged

### Requirement: Rich table comparison modes are explicit and bounded
Sorting and filters SHALL use semantic plain cell text in document order, with block and hard-break separators, ignoring presentation marks but preserving original content. Text comparison SHALL use explicit ru-RU collation with numeric comparison off and case-insensitive keys; equivalent keys SHALL be stable. Numbers SHALL be complete finite decimal strings with optional sign and dot decimal separator, without grouping, currency or exponent notation. Dates SHALL be valid Gregorian YYYY-MM-DD values. Outer whitespace SHALL be ignored in keys; whitespace-only keys SHALL be empty. Empty sort keys SHALL be last in both directions. Nonempty invalid numeric/date sort keys SHALL reject the entire sort before mutation and identify the first invalid cell. Filter predicates SHALL treat invalid typed cell values as nonmatches; invalid filter operands SHALL reject applying the new filter while retaining the previous view.

#### Scenario: RTS204 Compare rich and empty cells
- **GIVEN** keys occur in paragraphs, headings and lists with marks, whitespace and empty cells
- **WHEN** text sorting runs
- **THEN** semantic text alone SHALL decide order, equivalent keys SHALL be stable and empties SHALL remain last without rewriting content

#### Scenario: RTS205 Reject ambiguous typed sorting
- **GIVEN** a numeric column contains 12, 2 and 1,000 or a date column contains an impossible date
- **WHEN** the matching typed sort is requested
- **THEN** the complete document SHALL stay unchanged with an accessible reason naming the invalid cell

#### Scenario: RTS206 Validate filter operands
- **GIVEN** an existing valid filter is active
- **WHEN** an invalid date or numeric operand is applied
- **THEN** the prior filter and data SHALL remain intact and the input SHALL remain correctable

### Requirement: Rich table sorting retains semantic history and stale recovery
An effective sort SHALL flush preceding pending typing through the existing semantic save queue, use one subsequent content intention and one operationId per committed sort, and publish once at a monotonic revision. Local and saved Undo SHALL reverse only the sort, retaining preceding typing. Sort SHALL NOT manufacture graph entities or change block UUID, hierarchy, graph order, page membership or reference meaning. Failed predecessor saves SHALL prevent the sort; stale sort saves SHALL retain the complete draft without overwriting foreign committed data or automatically rebasing.

#### Scenario: RTS207 Undo before and after acknowledgement
- **GIVEN** typing precedes an effective sort
- **WHEN** the sort is undone locally or after saved acknowledgement
- **THEN** one Undo SHALL restore the prior row order and keep preceding typing without duplicate publication
- **AND** row-permutation validation SHALL preserve the existing full-document acceptance and rejection behavior

#### Scenario: RTS208 Reject stale sorting
- **GIVEN** a predecessor save fails or a foreign writer advances revision
- **WHEN** a sort is requested or its save is rejected
- **THEN** the predecessor failure SHALL prevent applying the sort, or the stale complete draft SHALL stay recoverable without overwriting the foreign commit

#### Scenario: RTS209 Keep graph and reference identity
- **GIVEN** cells contain real references and code-marked reference-like literals
- **WHEN** a sort saves and is undone
- **THEN** only canonical row order and derived text order SHALL change while UUID/tree/page and semantic reference sets remain intact

### Requirement: Rich table filters are local and reversible
Users SHALL apply up to ten AND-combined conditions on chosen columns: text contains/equals, empty/not-empty, number equals/less/greater, and ISO date equals/before/after. Text operands SHALL be case-insensitive NFC normalized, bounded to 1000 characters, with no regex or executable expressions. Top-header rows SHALL be excluded from filtering. Controls SHALL show matched, manually hidden and total data-row counts and active conditions. No matches SHALL produce an accessible empty-result message and a clear-filters action outside the omitted rows. Clearing filters SHALL retain manual hiding and pin settings. Filtering SHALL NOT change canonical data, graph history/revision, references or graph sync traffic.

#### Scenario: RTS210 Combine text numeric and date predicates
- **GIVEN** a rich table has a header and matching, invalid typed and empty data values
- **WHEN** several valid AND conditions are applied
- **THEN** only matching data rows SHALL be displayed, invalid typed values SHALL not match and header/data counts SHALL be correct

#### Scenario: RTS211 Recover from zero results
- **GIVEN** a filter matches no data rows
- **WHEN** the user inspects the table and clears filters
- **THEN** an empty-result message and keyboard-reachable recovery control SHALL be shown and all manually unhidden rows SHALL return without a graph mutation

#### Scenario: RTS212 Reject excessive filter input
- **GIVEN** ten conditions or a 1000-character operand is already present
- **WHEN** an eleventh condition or oversized operand is submitted
- **THEN** the operation SHALL be rejected accessibly before changing the active view

### Requirement: Rich table hiding retains discoverability and recovery
Users SHALL hide and restore individual data rows and columns through labelled controls in reader and editor. The configured top-header row and left-header column SHALL not be hideable; at least one column SHALL remain visible. All data rows SHALL be allowed to be omitted, with an accessible explanation and recovery control. Hidden counts and restore controls SHALL remain outside hidden content. Show all SHALL clear filters and manual hiding while retaining pin choices; reset view SHALL also clear pin choices. These actions SHALL cause no graph command, revision, content history or data deletion.

#### Scenario: RTS213 Hide and restore independently
- **GIVEN** a table has manually hidden rows and columns and active filters
- **WHEN** one row or column is restored
- **THEN** the restored item SHALL still obey active filters and all other hiding settings SHALL remain unchanged

#### Scenario: RTS214 Protect headers and last visible column
- **GIVEN** a matrix has both header bands or only one column remains visible
- **WHEN** hiding a header band or the last visible column is attempted
- **THEN** it SHALL be unavailable with a specific reason and no state or graph change

#### Scenario: RTS215 Recover every omitted item
- **GIVEN** all data rows have been omitted and some columns are hidden
- **WHEN** Show all and then reset view are used
- **THEN** the complete data SHALL reappear, Show all SHALL retain pins and reset view SHALL restore the default unpinned view

### Requirement: Rich table personal preferences are safely scoped
Filters, hiding and pins SHALL be personal device preferences scoped by graph UUID, block UUID and the addressed table, restored across reload and desktop restart only when their canonical-table baseline still matches. They SHALL not be exported or graph-synchronized. Known local edits and exact row/column permutations SHALL preserve or explicitly remap settings; acknowledged local edits SHALL update the preference baseline. Ambiguous external edits, table replacement or address changes SHALL reveal the complete affected table and reset its view with an explanation, rather than attach hidden coordinates to different content. Duplicate-looking tables and different graphs SHALL not share settings. Invalid, unavailable or quota-exhausted local storage SHALL retain usable in-memory controls and never prevent graph editing.

#### Scenario: RTS216 Restore only the matching personal view
- **GIVEN** a saved view belongs to one unchanged table in one graph
- **WHEN** the browser reloads or the desktop host restarts
- **THEN** that table alone SHALL restore its view and other tables, graphs and devices SHALL stay independent

#### Scenario: RTS217 Remap known local changes
- **GIVEN** rows or columns have personal hiding and filter settings
- **WHEN** a local sort, explicit dimension edit or its Undo is accepted
- **THEN** exactly mapped preferences SHALL follow surviving items and newly inserted items SHALL start manually unhidden

#### Scenario: RTS218 Fail open on foreign replacement
- **GIVEN** a preference baseline or table address no longer matches after a foreign change
- **WHEN** the affected table is read or edited
- **THEN** its complete content SHALL be visible, stale preferences SHALL not hide different items and the reset SHALL be announced

#### Scenario: RTS219 Survive broken preference storage
- **GIVEN** storage is corrupt, unavailable or full
- **WHEN** a view is changed or loaded
- **THEN** the table SHALL remain usable with a nonblocking explanation and no graph write

### Requirement: Rich table filtered editing protects hidden content and focus
Reading and editing SHALL apply the same personal view without deleting native document nodes. Navigation SHALL skip omitted cells. While rows or columns are omitted, reaching the last visible cell with Tab SHALL exit to the following paragraph without appending a table row; a missing following paragraph SHALL be created as one undoable document intention under the existing boundary contract; unfiltered complete-grid navigation SHALL retain the stage1 rules. A currently edited row SHALL remain temporarily visible until the user leaves it, with an explanation if it no longer matches; IME SHALL finish without losing composition or moving focus. Explicitly hiding the active row or column SHALL first move focus to an accessible table control without committing or discarding the draft. Cell-range mutation or copying across physically omitted coordinates SHALL be rejected before dispatch with a reveal-first reason. Single visible-cell edits and width changes SHALL retain full-document semantics. Structural actions other than sorting and resizing SHALL require Show all when any item is omitted, with an explanation.

#### Scenario: RTS220 Retain an edited nonmatching row
- **GIVEN** a matching row is actively edited with IME
- **WHEN** its value stops matching the applied filter
- **THEN** composition and the draft SHALL survive, the row SHALL remain visible until the user leaves it and then the view/counts SHALL update

#### Scenario: RTS221 Reject a range crossing hidden cells
- **GIVEN** visible selected endpoints span an omitted physical row or column
- **WHEN** paste, clear, cut or rectangular copy is requested
- **THEN** the operation SHALL fail before dispatch with a reveal-first reason and hidden data, selection and history SHALL stay intact

#### Scenario: RTS222 Reveal before destructive structure
- **GIVEN** a table omits data and a resize or row/column deletion is requested
- **WHEN** the controls are inspected or used
- **THEN** resizing SHALL preserve widths across the full canonical column and deletion SHALL remain unavailable until Show all

#### Scenario: RTS223 Hide the focused cell accessibly
- **GIVEN** the caret is in a row or column chosen for manual hiding
- **WHEN** hide is applied
- **THEN** focus SHALL move to a labelled table control and the draft SHALL remain recoverable without an extra graph save

### Requirement: Rich table header pins remain local and accessible
Users SHALL independently pin the existing top-header row and left-header column in reading and editing. A missing corresponding header SHALL disable pinning with a reason; pinning SHALL not create header semantics. Both axes together SHALL keep one semantic corner with correct row/column scope and opaque stacking backgrounds. Pinned cells SHALL remain within a table-local horizontal/vertical viewport whose height is bounded by the available main pane, with reachable toolbar, room for at least one data row when data rows exist, and visible focus. Pin offsets SHALL follow actual resized widths, hidden columns and zoom, with no duplicated editable content or second focus targets. Pin changes, scrolling and opening controls SHALL cause no graph mutation. When usable table width cannot fit the actual left header plus 24 CSS px for another visible column, the left sticky effect SHALL temporarily suspend with an accessible explanation while its requested preference remains unchanged. With only the left column visible the required width SHALL be that header alone. Top pinning SHALL remain independently effective when height permits, the table viewport SHALL remain stable, and sufficient width SHALL automatically restore left pinning in reader and editor. Responsive viewport flags SHALL remain ephemeral.

#### Scenario: RTS224 Pin each axis and the matrix corner
- **GIVEN** a matrix has both header bands
- **WHEN** top, left and both pin modes are used while scrolling in both directions
- **THEN** only the requested bands SHALL stay visible, the corner SHALL remain readable with correct scopes and data SHALL remain unchanged

#### Scenario: RTS225 Explain absent headers
- **GIVEN** a table has no top or left header semantics
- **WHEN** pin controls are inspected
- **THEN** the corresponding controls SHALL be disabled with reasons and SHALL not manufacture headers

#### Scenario: RTS226 Resize zoom and focus under pins
- **GIVEN** a pinned table has hidden columns and resized widths
- **WHEN** it is read, edited and keyboard-navigated at 360/1280px and zoom 0.5/1/2
- **THEN** offsets SHALL remain aligned, focused cells and controls SHALL remain visible and the main pane SHALL not scroll horizontally
- **AND** insufficient width SHALL suspend only the left sticky effect with an explanation, retain the requested pin choice and restore it automatically when sufficient width returns

### Requirement: Rich table views retain safety and lifecycle limits
Stage2 operations SHALL be enabled only for validated rectangular stage1-authorable tables within 100 rows, 50 columns and 5000 cells and without spans or opaque cell payloads. Unsupported saved tables SHALL remain readable and unchanged, with an unavailable reason. View controls and no-op actions SHALL not cause settlement or empty-table deletion. Page, journal-basic and owned-event surfaces SHALL retain their stage1 behavior and identity. Contextual controls SHALL expose active state, blocked reasons and a live result-count announcement, and all actions SHALL be keyboard reachable with Escape closing only the innermost popup first.

#### Scenario: RTS227 Retain unsupported legacy tables
- **GIVEN** a saved table is ragged, merged, opaque or exceeds authoring bounds
- **WHEN** stage2 controls are inspected or invoked
- **THEN** they SHALL explain unavailability and the original table SHALL remain readable and byte-preserved

#### Scenario: RTS228 Keep empty-table settlement and local view semantics
- **GIVEN** an empty 1x1 table is viewed on a page, journal or event surface
- **WHEN** view controls, Escape and settlement are used
- **THEN** view-only actions SHALL leave graph/history unchanged and the existing empty-table preservation contract SHALL hold

#### Scenario: RTS229 Reach controls without a pointer
- **GIVEN** a keyboard user has an active view and an open filter popup
- **WHEN** the user changes settings, inspects blocked actions and presses Escape
- **THEN** names, states, reasons and result counts SHALL be accessible and only the innermost popup SHALL close
- **AND** non-table journal menu closure SHALL restore the existing frame appearance and preserve editor focus and identity


### Requirement: Editor commands remain reachable in a compact grouped toolbar
The editor menu SHALL retain every existing command, context restriction, field value, disabled reason and semantic result while grouping less frequent actions into labelled dropdowns. Bold and italic SHALL remain direct actions. Text, insertion and contextual table groups SHALL provide the complete current inventory. All action icons SHALL occupy the same 16×16 box and carry accessible names, hover/focus explanations and visible text inside dropdowns. Active formatting SHALL be distinguishable. Opening, switching or dismissing groups SHALL not mutate graph state or replace the editor.

#### Scenario: CEM01 Compact complete inventory
- **GIVEN** a block is being edited at window widths 360, 640 or 799 px
- **WHEN** the editor menu and its groups are opened
- **THEN** the toolbar and every group SHALL fit the viewport without horizontal scrolling and commands SHALL be reachable without scrolling the toolbar
- **AND** table subgroups SHALL keep their complete action inventory and unchanged unavailable reasons

#### Scenario: CEM02 Preserve semantic actions and selection
- **GIVEN** a text selection or table caret with an active draft
- **WHEN** a grouped formatting, insertion or table action is invoked
- **THEN** the same existing command SHALL act on that selection and retain UUID, descendants, save/undo behavior and editor identity
- **AND** group navigation alone SHALL not advance graph revision

### Requirement: Editor dropdowns retain focus and fit the visible window
Dropdowns SHALL remain reachable by pointer and keyboard, display opaque unclipped content, and reposition inside the visible viewport after scrolling, resizing and application zoom. Escape SHALL close only the innermost open dropdown and return focus to its trigger before the existing toolbar Escape behavior. Clicks and focus inside a dropdown SHALL remain inside the editing pass. Dismissal SHALL not lose field drafts or silently apply rejected values. The existing sticky one-line toolbar, menu toggle and caret visibility contracts SHALL remain.

#### Scenario: CEM03 Keyboard and nested dismissal
- **GIVEN** a table subgroup is open from the keyboard
- **WHEN** Escape is pressed once
- **THEN** only that subgroup SHALL close and its trigger SHALL regain focus
- **AND** further Escape SHALL close its parent before closing the toolbar

#### Scenario: CEM04 Viewport and explanations
- **GIVEN** a narrow or zoomed window and an unavailable action
- **WHEN** groups are opened near a viewport edge and controls hovered or focused
- **THEN** panels SHALL remain within the window and show the action description or specific unavailable reason
- **AND** no content or graph state SHALL change

### Requirement: Large table editing retains fixed performance and semantic contracts
The fixed existing 100 by 20 mixed table benchmark SHALL retain its seed 20261112, twenty words per cell, ten percent lists, twenty warmup inputs, one hundred measured native inputs, and 20 by 10 paste. Mount SHALL remain at most 1500ms, key-to-next-paint p95 at most 100ms, and paste at most 1000ms. Optimizations SHALL reuse only immutable derived content with correct invalidation. Complete transaction validation, unknown-node preservation, synchronous draft capture, semantic save/undo, worker validation and all table-view changes SHALL remain observable as before.

#### Scenario: CEM05 Large table editing without redundant whole-document work
- **GIVEN** the unchanged fixed mixed 100 by 20 table benchmark and its existing budgets
- **WHEN** the editor opens, accepts native text input and receives the fixed paste
- **THEN** all original performance assertions SHALL pass without retries or relaxed tolerances
- **AND** canonical draft content, identity, history, personal views and saved content SHALL retain their existing contracts

#### Scenario: CEM08 Native default sharing retains exact table semantics
- **GIVEN** immutable native table input with default cells, headers, explicit widths, spans, lists and opaque content
- **WHEN** the rich editor constructs its native document
- **THEN** native serialization and canonical content SHALL equal the existing construction and the input SHALL remain unchanged
- **AND** default-only cells may share the native schema defaults while every nondefault attribute remains intact

#### Scenario: CEM09 Empty native section rows retain nonempty block projection
- **GIVEN** a nonempty native section draft containing a newly inserted empty paragraph with its seeded graph descendants already observed by the renderer, and an empty-only section draft
- **WHEN** draft publication or Ctrl+Enter captures the canonical document
- **THEN** schema defaults SHALL be materialized without content loss and the nonempty draft SHALL keep its exact text projection
- **AND** the nonempty insertion SHALL use one existing content-set command and revision while the empty-only section SHALL retain existing empty-leaf settlement

### Requirement: Queued background saves preserve rejected draft recovery
An automatic save task SHALL check the existing rejected-save state when it reaches the serialized action barrier. If a predecessor was rejected, the automatic task SHALL issue no graph command, create no new operationId or revision, and SHALL NOT clear the error or discard the local draft. Explicit user Retry SHALL retain the existing semantic-save path and submit the latest complete edited retained draft. Local editing after rejection SHALL remain recoverable without itself authorizing a fresh-revision background overwrite. A stale rejection SHALL never silently become a fresh-revision background overwrite of foreign data.

#### Scenario: CEM06 Autosave queued behind a stale explicit save
- **GIVEN** an explicit table save is held and its700ms autosave task has been queued behind it
- **WHEN** another writer commits, the held save is rejected as stale and the queued autosave reaches execution
- **THEN** foreign content and revision SHALL remain unchanged and the rejected local draft and conflict SHALL remain recoverable
- **AND** only an explicit user retry SHALL apply that draft through the existing semantic command path

### Requirement: Personal table-view coordinate choices track physical dimensions
Row and column choice controls SHALL expose exactly the existing physical coordinate values and labels for the current table. Sorting or text-only edits SHALL NOT change those choices. Adding or removing a dimension SHALL update the choices immediately. Presentation reuse SHALL NOT retain stale dimension choices or alter selected field values, command semantics, hidden-data behavior or graph authority.

#### Scenario: CEM07 Numeric choices survive sort and follow structural dimensions
- **GIVEN** a table with the permanent coordinate-choice fixture and its personal-view controls
- **WHEN** it is sorted and a row and column are inserted and removed
- **THEN** every coordinate list SHALL retain its exact values after sorting and track each growth and shrink
- **AND** the original data SHALL remain in its existing sorted order

### Requirement: Table view controls have a contextual table trigger
Rich-table view controls SHALL be invoked by an accessible button beside their own table in reading and editing on page, journal-basic and owned-event surfaces. Hover, selection/caret within the table, or focus within its controls SHALL reveal the button without opening the form or changing selection/content. Touch and keyboard SHALL have an explicit reachable invocation. The button SHALL align to the visible left table edge, prefer placement8 CSS px above it and remain bounded by the pane and table while scrolling. Active omitted-data indicators and zero-result recovery SHALL remain discoverable without hover.

#### Scenario: TVP01 Reveal without changing the editor
- **GIVEN** a table follows several paragraphs in an edited block
- **WHEN** the user hovers it or puts the caret in any cell
- **THEN** its labelled button SHALL appear beside that table and its settings SHALL stay closed
- **AND** hover SHALL not move selection, scroll, graph revision or history

#### Scenario: TVP02 Reach controls without a mouse
- **GIVEN** a visible table on a touch device or a keyboard caret in that table
- **WHEN** the user taps its button or invokes the named current-table action from the existing keyboard toolbar
- **THEN** its settings SHALL open with accessible focus and existing cell Tab navigation SHALL remain unchanged

### Requirement: Table settings preserve ownership focus and drafts
At most one settings panel SHALL be open in an application pane, bound to its selected table session. Hovering another table SHALL NOT retarget it. Explicit switching SHALL preserve unapplied filter drafts in memory, release the previous table's temporary space and measure the new target without inheriting that space. Escape SHALL close the innermost popup first, then dismiss the panel and release its space without applying drafts or settling the block. Pointer interaction with the panel SHALL not trigger outer block mutation/settlement. Returning SHALL preserve the mapped selection; a new click into a cell SHALL retain that new selection. Lost or ambiguous targets SHALL release controls and temporary space without dispatching against another table. Focus SHALL never remain in an invisible panel. UI-owned scroll adjustments SHALL be reversible; dismissal after manual scrolling SHALL preserve current valid context rather than restoring an obsolete starting offset. IME composition SHALL not be interrupted and deferred focus-moving activation SHALL be cancelled on target loss.

#### Scenario: TVP09 Retain hover and explicit table ownership
- **GIVEN** settings of table A are open and table B is nearby
- **WHEN** the pointer crosses the gap and hovers B
- **THEN** A's form and reserved space SHALL continue to target A
- **AND** only explicit activation of B SHALL switch the form and release A's space

#### Scenario: TVP10 Close and reopen without applying draft filters
- **GIVEN** an unapplied filter draft and existing table selection
- **WHEN** Escape closes an inner popup and then the panel, which is reopened in the same session
- **THEN** the applied view SHALL remain unchanged, the draft SHALL return and space SHALL be released then recalculated without graph/history operations
- **AND** explicit return SHALL restore valid mapped selection while another-cell clicks retain their new caret

#### Scenario: TVP11 Handle focus clipping and target removal
- **GIVEN** an open form with unapplied input
- **WHEN** the owner becomes unavailable or the table is deleted or ambiguously replaced
- **THEN** the panel and temporary space SHALL be removed with safe focus and no stale dispatch
- **AND** a retained draft SHALL not attach to another table session

#### Scenario: TVP12 Retain composition and action errors
- **GIVEN** an active IME composition or invalid filter operand
- **WHEN** settings activation or filter application is attempted respectively
- **THEN** composition SHALL finish before focus moves, or validation SHALL preserve a usable form and its input
- **AND** cell content SHALL remain unchanged by these presentation actions

#### Scenario: TVH06 Clean up on every ownership exit
- **GIVEN** an open shifted table
- **WHEN** route change, unmount, collapse or foreign replacement removes its owning session
- **THEN** its space, observers and handlers SHALL be released and a stale asynchronous callback SHALL not affect a new session

#### Scenario: TVH07 Switch tables and retain pane independence
- **GIVEN** two tables in one pane and another table in a second controller pane
- **WHEN** targets are explicitly switched
- **THEN** only the current target in each pane SHALL retain its own space and independent draft

#### Scenario: TVH08 Dismiss after user scrolling
- **GIVEN** an open form has created space and the user has then scrolled
- **WHEN** it is dismissed or the user clicks another cell
- **THEN** space SHALL be removed while preserving current valid scroll/caret context instead of restoring the session's obsolete starting scroll position

### Requirement: Contextual settings retain recovery and existing table semantics
The panel SHALL expose existing sorting, filtering, visibility, pinning, full/visible copy and recovery actions with labelled sections, active state, disabled reasons and live result counts. Controls SHALL remain available when all data rows are hidden, with recovery outside omitted rows. Unsupported saved tables SHALL retain readable content and unavailable reasons. Opening, section changes, repositioning, temporary space and dismissal SHALL not change graph data, applied preferences, canonical document, cell widths, internal table scroll offsets or pinned viewport dimensions. Temporary presentation space SHALL not appear in serialization, clipboard, Markdown/HTML export or persisted preferences, and SHALL not remount the native editor/table. Persisted sorting SHALL retain the existing atomic complete-row save and Undo contract. This renderer behavior SHALL introduce no legacy file-graph parsing or protocol change.

#### Scenario: TVP13 Recover an entirely omitted table
- **GIVEN** a headerless table whose data rows are hidden or filtered out
- **WHEN** the user opens its local settings and activates Show all
- **THEN** an accessible recovery region SHALL restore omitted data without a graph mutation

#### Scenario: TVP14 Preserve pins and saved operations through the new controls
- **GIVEN** a pinned matrix with hidden columns, resized widths and prior typing
- **WHEN** settings reserve space, change section, sort rows and close, then sort is undone
- **THEN** internal viewport dimensions and pin requests SHALL remain unchanged by presentation and Undo SHALL reverse only sorting
- **AND** stale or pending operations SHALL retain the existing recovery path without duplicate commands

#### Scenario: TVP15 Preserve unsupported content and lifecycle
- **GIVEN** unsupported content or a supported empty1x1 table
- **WHEN** controls open/close or the application restarts
- **THEN** content and applied personal views SHALL retain their existing contracts while open state and temporary space do not persist

#### Scenario: TVH09 Sort and undo with temporary space
- **GIVEN** a shifted pinned table with earlier cell typing
- **WHEN** a whole-row sort is saved and undone
- **THEN** only the sort SHALL undo, previous typing SHALL remain and presentation SHALL not introduce a graph operation or resize the internal viewport

#### Scenario: TVH10 Copy and export without presentation artifacts
- **GIVEN** an open panel with temporary space
- **WHEN** the user copies or exports the full or visible table
- **THEN** only the original supported data SHALL be serialized and all graph/history snapshots SHALL remain unaffected by layout

### Requirement: Table view panel size remains stable and usable
The table view panel SHALL derive its usable size from its content and visible application window without repeatedly shrinking as a consequence of its previously assigned size. With unchanged content, section, width and viewport, its height SHALL remain stable within1 CSS px for at least150 consecutive animation frames and2500ms after opening. When content requires it and the window can fit the form and table context, the scrollable body SHALL have at least120 CSS px of usable height. A change of section, validation message, condition count or viewport SHALL produce a new stable size. Internal scrolling SHALL expose content exceeding the available height and SHALL NOT replace a usable form with an automatically collapsing one-line body.

#### Scenario: TVH01 Open settings and leave them idle
- **GIVEN** the default sort form of a twenty-row table at1280×900
- **WHEN** the user opens settings and leaves the window and contents unchanged for150 frames and at least2500ms
- **THEN** panel height SHALL remain stable within1 CSS px and its body SHALL remain usable with at least120 CSS px
- **AND** graph revision, history, content and applied personal view SHALL remain unchanged

#### Scenario: TVH05 Edit a long filter form and validation error
- **GIVEN** an open form with ten filter conditions or a validation message
- **WHEN** its natural content height changes and the user reaches Apply by internal scrolling
- **THEN** the form SHALL settle at a stable usable size and retain all draft values and reachable close/apply actions

### Requirement: Table view overlays use the application viewport
The panel SHALL open only on explicit activation above its target table, using the visible client viewport of the application window up to its upper edge. It SHALL be allowed to overlap preceding text, other blocks, application headings and menus, without being vertically clipped to its editor pane or block. Horizontal placement SHALL remain within the target pane's visible horizontal band and the window. When sufficient space exists above the table, opening and closing SHALL leave document layout and scroll offsets unchanged. Otherwise the panel SHALL use only the reversible presentation space defined for its table. The panel SHALL retain a stable usable height during scrolling; a lower table boundary SHALL move or dismiss the panel as a whole rather than shrink its body. Actual target availability SHALL still account for owner-pane visibility, nested clipping and collapse. Full loss of the target or its temporary workspace SHALL close the panel without applying drafts or reopening automatically on return.

#### Scenario: TVP03 Open above a table without reflow when room exists
- **GIVEN** sufficient window space above a table for its complete usable panel and8 CSS px gap
- **WHEN** settings are opened and closed
- **THEN** the panel bottom SHALL align8 CSS px above the table and table/block rectangles and scroll offsets SHALL remain unchanged

#### Scenario: TVP04 Retain usable size while leaving with the table
- **GIVEN** a long table and an open panel
- **WHEN** the table scrolls toward the upper window edge and its bottom approaches the panel
- **THEN** the panel SHALL keep its usable height while moving or closing according to target visibility
- **AND** returning the table into view SHALL NOT reopen the panel automatically

#### Scenario: TVP05 Respect target visibility independently of overlay height bounds
- **GIVEN** a wide table inside a clipped block under application chrome
- **WHEN** nested/horizontal scrolling, resize, zoom or collapse occurs
- **THEN** controls SHALL retain their original target and horizontal window/pane bounds
- **AND** the form SHALL be allowed above the pane and over application chrome while controls of an unavailable collapsed table disappear

#### Scenario: TVH02 Use space above the editor pane
- **GIVEN** enough space exists up to the window top but not within the editor pane above the table
- **WHEN** the user opens settings
- **THEN** the usable panel SHALL occupy that space over preceding blocks or application headings/menus without shifting the table

### Requirement: Table view settings reserve reversible space above their table
If a usable panel cannot fit above its table, the application SHALL temporarily create only the missing presentation space before that table so that the form is above it and table context remains visible below in a normally sized window. It SHALL NOT substitute automatic side/below placement or a modal covering the table for this behavior. When the window can fit them and they are in the current context, table context SHALL include the header and first data row; at least44 CSS px of current table context SHALL be preserved when possible. Opening on an already scrolled long table SHALL retain its current rows and caret rather than compensating offscreen rows or returning to the table start. Space SHALL be owned by the exact table session and removed completely on dismissal, switching targets, target loss, route change, collapse or unmount. Repeated geometry updates SHALL NOT accumulate or oscillate the space. On a physically insufficient window, the usable form followed by its table SHALL be reachable through a temporary vertically scrollable workspace rather than an automatically collapsed one-line form. Preferred block height modes and persisted data SHALL not be changed by that workspace.

#### Scenario: TVP06 Open a short table near the top
- **GIVEN** a short table has insufficient space above it
- **WHEN** settings open
- **THEN** temporary space SHALL place the usable form above the table, even if side space exists
- **AND** the table SHALL remain visible below it when the window can fit both

#### Scenario: TVP07 Use the full window height on a narrow pane
- **GIVEN** a narrow pane and a form taller than the original space above its table
- **WHEN** settings open
- **THEN** missing space SHALL be reserved above the table and overflowing form content SHALL be internally scrollable without horizontal overflow

#### Scenario: TVP08 Keep both parts reachable in a tiny window
- **GIVEN** the window cannot simultaneously fit a usable form and table context
- **WHEN** settings open or a software keyboard reduces the viewport
- **THEN** the form followed by the table SHALL be reachable in a temporary vertical workspace with an available dismissal action
- **AND** the form SHALL NOT progressively collapse or automatically become a modal obscuring the table

#### Scenario: TVH03 Reserve missing space for the first table
- **GIVEN** a table is near the top of the visible window with no room for settings
- **WHEN** the user opens the panel
- **THEN** the table SHALL move down by exactly the missing space and the panel SHALL be usable above it
- **AND** earlier document content SHALL stay at its original layout position and no graph/history mutation SHALL occur

#### Scenario: TVH04 Restore layout after dismissal
- **GIVEN** settings have temporarily shifted a table and the user has not scrolled
- **WHEN** the panel is closed by its close action, Escape or an outside action
- **THEN** all temporary space SHALL disappear and original layout and scroll offsets SHALL restore within1 CSS px
- **AND** reopen/close cycles SHALL not accumulate space

#### Scenario: TVH11 Preserve surface and block-height variants
- **GIVEN** reading or editing on page, journal-basic or owned-event surfaces, including existing fixed/full journal height modes
- **WHEN** settings reserve and release space across supported widths and zoom values
- **THEN** the table SHALL remain accessible and the original preferred block-height mode SHALL restore unchanged

#### Scenario: TVH12 Navigate a reduced viewport without one-line collapse
- **GIVEN** a190 CSS px high viewport or equivalent visible keyboard-area reduction
- **WHEN** the user scrolls the temporary workspace between settings and table
- **THEN** both SHALL remain reachable without changing their data or shrinking the form recursively

### Requirement: Compact table view settings continue wheel scrolling into the document

The compact table settings workspace SHALL let a user reach the table by continuing to scroll down with the pointer in the settings after the settings body has reached the end. When the user scrolls up with the pointer over the returned settings, the owning pane SHALL first return to its opening position and subsequent wheel input inside the settings body SHALL scroll that body. Escape SHALL dismiss the settings and release their temporary space. When the user has returned to the original pane position, dismissal SHALL restore the original table position. Ordinary table settings retain their existing scroll behavior.

#### Scenario: TVW01 Keep the pointer fixed through both directions and dismiss with Escape
- **GIVEN** a short table in a compact workspace and an open settings form with an internal scrollbar
- **WHEN** the user scrolls the form to the bottom and continues scrolling down at the same pointer coordinates
- **THEN** the owning pane SHALL scroll until the table can be seen
- **WHEN** the user reverses the wheel and returns to the form at the same pointer coordinates
- **THEN** the pane SHALL return to its original offset and further upward wheel input SHALL scroll the form
- **AND** Escape SHALL remove the panel and space and restore the table's opening position without changing the graph

#### Scenario: TVW02 Ordinary settings keep wheel scrolling within the form
- **GIVEN** open settings outside the compact workspace and enough content to scroll their body
- **WHEN** the user reaches the body's lower boundary and keeps scrolling over the body
- **THEN** the settings SHALL NOT move the owning document pane

### Requirement: Page redo is available by keyboard

On a page with available redo, Ctrl+Shift+Z outside an active text editor, data-entry control, dialog or menu SHALL perform the same semantic page history action as «Повторить». The chord SHALL use the physical Z key and ignore held repeats, composition, AltGraph, and already handled events. The keyboard reference SHALL distinguish page redo and local text redo.

#### Scenario: Repeat a saved empty-table block removal

- **GIVEN** a childless block contains only an empty headerless 1 × 1 table and its saved removal was undone with Ctrl+Z
- **WHEN** the user presses Ctrl+Shift+Z with focus on the page outside editable content
- **THEN** the restored block SHALL be removed again in one history operation
- **AND** the same page SHALL open without that block after a full Tessera restart

#### Scenario: Keep shortcut ownership while editing

- **GIVEN** the page has an available redo operation and an editable or modal control owns keyboard focus
- **WHEN** the user presses Ctrl+Shift+Z
- **THEN** the page SHALL leave the chord to that control and SHALL NOT dispatch graph redo

### Requirement: Page undo works from document-body focus

On a page with available undo, Ctrl+Z from document-body focus SHALL invoke the existing page undo action. The existing physical-key, repeat, composition, AltGraph, and handled-event guards SHALL apply. Focused controls retain their existing undo behavior.

#### Scenario: Undo a repeated empty-table block removal

- **GIVEN** Ctrl+Shift+Z has repeated the saved removal of a block containing an empty headerless 1 × 1 table and focus is on the document body
- **WHEN** the user presses Ctrl+Z without moving focus
- **THEN** the same block SHALL return at its original position with the same empty headerless table in one history operation
- **AND** the block and its table SHALL still be present after a full Tessera restart
