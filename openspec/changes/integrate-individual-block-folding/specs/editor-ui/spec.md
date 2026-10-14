# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Pass switches keep block geometry at any nesting depth
When an editing pass ends — by clicking another block, by the outside-click exit, or otherwise —
the former block's read-only surface SHALL render inside its own row box. Full view SHALL show
every visual line at full content height without imperative or leftover clipping styles. An
explicitly folded view SHALL occupy one preview row with its control and hide only its own
remaining content. Following rows, including children at any depth, SHALL never paint over it.
Within an open pass, showing or hiding the editor menu SHALL NOT rebuild the editing surface —
the element owning the caret keeps its DOM identity across the menu toggle.

#### Scenario: Entering a child from a parent pass with the shown menu keeps the parent's height
- **GIVEN** an editing pass over a multi-line parent block with children and the editor menu
  shown, and the parent's individual content preference is full view
- **WHEN** the primary button clicks one of its child blocks below
- **THEN** the parent renders read-only at the full height of all its lines — its read surface
  is not clipped to one line height
- **AND** every child row sits entirely below the parent's painted content, covering nothing

#### Scenario: The outside-click exit with the shown menu keeps the same geometry
- **GIVEN** an editing pass over a multi-line block with the editor menu shown and its individual
  content preference is full view
- **WHEN** the primary pointer button is pressed on empty page space outside the block's wrap
- **THEN** the read-only block keeps the full height of all its lines after the pass ends

#### Scenario: No clipped read surface remains anywhere on the page after a pass switch
- **GIVEN** nested blocks several levels deep where an ancestor holds the editor menu shown
  and every block's individual content preference is full view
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
