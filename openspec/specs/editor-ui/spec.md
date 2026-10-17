## Purpose

Define observable DB-graph editor interactions while keeping the renderer separate from durable graph authority.

## Requirements

### Requirement: Selection and hierarchy are view state
The editor SHALL represent focus, multi-selection, collapse state, and drag/drop destination as renderer-local view state derived from immutable graph snapshots.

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
On the document canvas the bullet button of a top-level block SHALL start exactly at the 28px left
content edge, nested rows keep their relative indent, and a parent block's fold chevron SHALL be a
22px control hanging in the left margin strictly before the bullet boundary at every depth.

#### Scenario: Bullet column starts at the document's left edge
- **WHEN** a page shows its top-level blocks
- **THEN** the first bullet button's left edge sits within 1px of the 28px content boundary

#### Scenario: Fold chevron hangs left of the bullet boundary
- **WHEN** a block holds children
- **THEN** its fold button is 22px wide and its right edge stays before that row's bullet's left edge

### Requirement: Read-only blocks render the same formatting as the editor
A block outside the editing pass SHALL render its canonical rich document — marks, headings, hard
breaks, editor-native lists and quotes, domain tables/columns/details — with the same visual
vocabulary the open editor uses, through element rendering only (no HTML string enters the DOM). The
read-only surface keeps its wrapper contract so activation and caret translation behave exactly as
before, and formatting differences between editing and viewing disappear.

#### Scenario: Bold survives leaving the block
- **WHEN** bold formatting is applied to a selection and the editing pass ends
- **THEN** the read-only surface renders that run with computed font-weight of at least 600

#### Scenario: Line breaks survive leaving the block
- **WHEN** a multi-line block leaves the editing pass
- **THEN** the read-only surface renders the same number of visible lines with a hard break

#### Scenario: Markup typed into a block stays literal text
- **WHEN** a block's content contains script-tag markup
- **THEN** the read-only surface presents it as inert text without creating elements from it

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

### Requirement: Neighbor blocks are created from the editing pass keyboard
Within an editing pass the renderer SHALL create neighbor blocks from the keyboard, recognized
by physical key codes: Ctrl+Shift+Down inserts a new empty block below the edited one — its
first child when the edited block has children, otherwise the next sibling — and Ctrl+Shift+Up
inserts one above as the previous sibling. After either insertion focus and the caret SHALL
land on the new block, and a collapsed ancestor of it SHALL be expanded so it is visible.

#### Scenario: Ctrl+Shift+Down creates the next sibling
- **GIVEN** an editing pass over a block without children
- **WHEN** Ctrl+Shift+Down is pressed
- **THEN** a new empty block appears directly below it as the next sibling
- **AND** the new block enters its own editing pass with the caret at its start

#### Scenario: Ctrl+Shift+Down becomes the first nested block
- **GIVEN** an editing pass over a block that already has a child
- **WHEN** Ctrl+Shift+Down is pressed
- **THEN** a new empty block appears as the edited block's first child, above the existing one
- **AND** the new block enters its own editing pass with the caret at its start

#### Scenario: Ctrl+Shift+Up creates the block above
- **GIVEN** an editing pass over a block
- **WHEN** Ctrl+Shift+Up is pressed
- **THEN** a new empty block appears directly above it as the previous sibling
- **AND** the new block enters its own editing pass with the caret at its start

#### Scenario: A collapsed parent is expanded for the new block
- **GIVEN** an editing pass over a collapsed block that has children
- **WHEN** Ctrl+Shift+Down is pressed
- **THEN** the new first child is visible without a further click — its collapsed ancestors,
  including the edited block, are expanded

#### Scenario: The insertion keys ignore the character layer
- **GIVEN** an editing pass over a block
- **WHEN** a key event arrives whose physical codes are ArrowDown or ArrowUp with Ctrl and
  Shift held, but whose produced characters belong to a non-English layout
- **THEN** the insertion happens exactly as with the English layout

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

### Requirement: Nesting keys move the edited block one level
Inside an editing pass Ctrl+Tab SHALL nest the edited block as the last child of its previous
sibling and Ctrl+Shift+Tab SHALL raise it to sit right after its former parent — the outliner's
structural indent and outdent applied to the single edited block, preserving its identity and
descendants; focus SHALL stay on the moved block. Where the operation cannot apply — no
previous sibling, or the parent is a page — the key SHALL change nothing.

#### Scenario: Ctrl+Tab nests the block under its previous sibling
- **GIVEN** an editing pass over block B whose previous sibling is A
- **WHEN** Ctrl+Tab is pressed
- **THEN** B becomes A's last child, keeping its UUID and any descendants
- **AND** the editing pass stays on B

#### Scenario: Ctrl+Shift+Tab raises the block above its former parent
- **GIVEN** an editing pass over block B, a child of block A
- **WHEN** Ctrl+Shift+Tab is pressed
- **THEN** B leaves A and sits directly after A among A's former siblings, keeping its UUID and
  any descendants
- **AND** the editing pass stays on B

#### Scenario: Ctrl+Tab on the first root block changes nothing
- **GIVEN** an editing pass over a block with no previous sibling
- **WHEN** Ctrl+Tab is pressed
- **THEN** the block tree is unchanged and the pass stays on the block

#### Scenario: Ctrl+Shift+Tab on a top-level block changes nothing
- **GIVEN** an editing pass over a block whose parent is the page
- **WHEN** Ctrl+Shift+Tab is pressed
- **THEN** the block tree is unchanged and the pass stays on the block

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
