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
Users SHALL create, rename, search and navigate pages, select and move blocks, collapse/expand descendants, download page Markdown and undo/redo session edits. Rename applies to ordinary pages: a journal day page has an auto-generated title and is not a rename target — the editor offers no editable title control for it, and a semantic rename of a journal day page SHALL be rejected by the graph worker without a graph change (see `tasks-journals`). Editor snapshots SHALL identify a journal day page with its canonical date so consumers can render the read-only title without a second authority.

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
Activating a block for editing SHALL open an editing pass over that block, and ending the pass — with the
explicit commit key, by activating another block, or by navigating away from the page — SHALL settle the
block's final content through one semantic command. The settle SHALL be issued for the block that was edited
whenever its pass ends, whether or not a draft is still queued for saving at that moment: a draft that a
background save already persisted is still an editing pass that has to end. A block whose final content holds no characters and which
has no descendant blocks SHALL be removed instead of being stored empty. A block that still has descendant
blocks SHALL be kept even when it is emptied, so no subtree is orphaned or reparented. Blocks that received no
edit during the pass SHALL NOT be touched. Emptiness SHALL be decided only from a content projection that was
actually read successfully: when the final content cannot be projected or parsed, the block SHALL be treated as
non-empty and SHALL be kept. A settle whose payload is rejected by the protocol schema SHALL be reported in the
same visible channel as any other rejected block save, so a malformed command cannot become a silent no-op.
Settling non-empty content SHALL preserve the existing prompt
persistence contract, including coalescing content that is already saved into zero graph transactions, and a
rejected non-empty save SHALL stay visible and recoverable. Removal of an empty leaf block SHALL be reversible
with undo and SHALL NOT change any other block.

#### Scenario: Typed and erased block is removed on commit
- **GIVEN** the user creates a block, types text into it and deletes all of it
- **WHEN** the user ends the edit with the explicit commit key
- **THEN** the block SHALL no longer be present on the page
- **AND** its sibling blocks SHALL keep their order and identity

#### Scenario: Emptying a block with children keeps the block
- **GIVEN** a block has at least one child block
- **WHEN** the user deletes all characters of that block and ends the edit
- **THEN** the block SHALL still exist with empty content
- **AND** its children SHALL keep their parent and order

#### Scenario: Leaving the block by activating another one also settles it
- **GIVEN** the user typed text into a block and erased all of it
- **WHEN** the user activates a different block or navigates to another page instead of using the commit key
- **THEN** the emptied block SHALL be settled the same way as with the commit key

#### Scenario: Untouched blocks are not swept
- **GIVEN** a page contains empty blocks that were never activated for editing in this session
- **WHEN** the user edits another block and ends the edit
- **THEN** those untouched blocks SHALL remain present

#### Scenario: Autosave inside an open editing pass does not remove the block
- **GIVEN** the user erased all characters of a block and the editing pass over that block is still open
- **WHEN** the background save of the draft runs on its own timer
- **THEN** the block SHALL still exist
- **AND** the removal SHALL wait until the editing pass ends

#### Scenario: Content that cannot be projected is not treated as empty
- **GIVEN** the final content of an edited block cannot be projected to plain text or parsed
- **WHEN** the editing pass ends
- **THEN** the block SHALL be kept
- **AND** its stored content SHALL NOT be replaced by a removal

#### Scenario: A malformed settle is reported like any rejected save
- **GIVEN** a settle command for an edited block carries a payload the editor protocol schema rejects
- **WHEN** the command is rejected
- **THEN** the failure SHALL be reported through the visible failed-save channel
- **AND** the user's draft SHALL remain recoverable

#### Scenario: Removed block returns on undo
- **GIVEN** a block was removed because the user left it empty
- **WHEN** undo is executed once
- **THEN** the block SHALL be live again in its previous position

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
corners end. The menu row SHALL keep the push-down contract of the flow geometry requirement, and
interacting with the menu itself SHALL never steal the edited surface's focus.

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
With the menu closed, Escape in an editing pass over a block without content SHALL end the pass
and release focus; the block SHALL be removed when it also has no children — the established
reversible empty-leaf settle — and SHALL survive emptied when it still has children. When the
menu is shown, Escape SHALL close only the menu, leaving the pass intact; a block holding
content SHALL NOT change structurally on Escape.

#### Scenario: Escape removes an empty childless block
- **GIVEN** an editing pass over a block whose content projects to nothing and which has no
  children, with the menu closed
- **WHEN** Escape is pressed
- **THEN** the pass ends, focus is released, and the block no longer appears on the page
- **AND** one undo restores the block

#### Scenario: Escape keeps an emptied block that still has children
- **GIVEN** an editing pass over a block whose content projects to nothing but which has child
  blocks, with the menu closed
- **WHEN** Escape is pressed
- **THEN** the pass ends and focus is released
- **AND** the block remains on the page with its children unchanged

#### Scenario: Escape with the open menu closes only the menu
- **GIVEN** an editing pass with the editor menu shown, whether or not the block's content is
  empty
- **WHEN** Escape is pressed
- **THEN** the menu hides while the pass continues and the block is not deleted

#### Scenario: Escape leaves a non-empty block intact
- **GIVEN** an editing pass over a block whose content holds characters, with the menu closed
- **WHEN** Escape is pressed
- **THEN** no structural change happens: the block remains with its content and its position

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
