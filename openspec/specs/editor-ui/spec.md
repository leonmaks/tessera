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
from its buttons plus 8px vertical and 16px horizontal padding.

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
- **THEN** the bar's height equals the button height plus 16px of vertical padding, with no fixed
  height applied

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
The renderer SHALL toggle the left sidebar with a smooth slide animation, persist its visibility across
reloads as a renderer layout preference, and let the Search control reveal a hidden sidebar and focus
its search field.

#### Scenario: Toggle hides and shows with a slide
- **GIVEN** an open left sidebar
- **WHEN** Toggle left sidebar is pressed twice
- **THEN** the sidebar leaves the layout with an animated slide on the first press and slides back open
  on the second, without the main pane losing its state

#### Scenario: Visibility survives a reload
- **GIVEN** the left sidebar was hidden
- **WHEN** the page is reloaded
- **THEN** the sidebar is still hidden, and toggling again restores it

#### Scenario: Search reveals a hidden sidebar
- **GIVEN** the left sidebar is hidden
- **WHEN** the Search control is pressed
- **THEN** the sidebar opens and its search field takes focus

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

#### Scenario: Inert settings entry
- **GIVEN** the More menu is open
- **WHEN** the lower group is inspected
- **THEN** «Настройки» is present but disabled, and pressing it performs nothing
