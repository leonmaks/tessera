@block-content-folding
Feature: Individual own-content folding on the shipped editor

  Scenario: Folding a parent leaves descendants visible
    Given individual content setup: a multi-line parent with a visible expanded child, a folded child and a visible grandchild
    When individual content action: the parent's individual content control is activated
    Then individual content outcome: only the parent's own surface SHALL become a one-row preview
    And individual content outcome: every previously visible descendant SHALL remain visible with its previous content view preference
    And individual content outcome: parentage, order and UUIDs SHALL remain unchanged

  Scenario: Revealing a tree retains individual content preferences
    Given individual content setup: the existing tree control hides descendants with different individual content preferences
    When individual content action: that existing tree control reveals the descendants again
    Then individual content outcome: those preferences SHALL still apply
    And individual content outcome: no individual content preference SHALL have changed merely because of tree visibility

  Scenario: Short leaf has only one presentation
    Given individual content setup: a short single-row leaf that fits its available width
    When individual content action: the block is viewed
    Then individual content outcome: its whole content SHALL be shown without an individual folding control

  Scenario: Short parent still has no content folding control
    Given individual content setup: a short parent row that fits its width and has children
    When individual content action: the parent is viewed
    Then individual content outcome: no individual content folding control SHALL appear
    And individual content outcome: the existing left tree control SHALL remain available independently

  Scenario: Long single row is foldable
    Given individual content setup: one paragraph without an explicit break whose text exceeds the available width
    When individual content action: the block is viewed in its folded preference
    Then individual content outcome: one visual row SHALL be shown with a right-edge `arrow-right` control
    And individual content outcome: activating that control SHALL show all text with wrapping in the available width

  Scenario: Multi-row content takes priority over horizontal overflow
    Given individual content setup: a block with multiple paragraphs or a hard break and a first row that also exceeds the width
    When individual content action: the block is viewed folded
    Then individual content outcome: its right-edge control SHALL use `chevron-down`
    And individual content outcome: no second horizontal expansion control SHALL appear

  Scenario: Internal rich containers are content rather than graph children
    Given individual content setup: a block with an internal list, quote, code block, table, columns, details, image or attachment
    When individual content action: its content is classified for individual folding
    Then individual content outcome: that content SHALL be foldable without requiring any graph child block
    And individual content outcome: no structural block SHALL be created by folding

  Scenario: Marked first row remains marked
    Given individual content setup: a multi-line document beginning with supported bold, italic, highlight and styled text runs
    When individual content action: it is folded
    Then individual content outcome: those first-row runs SHALL retain their supported formatting
    And individual content outcome: expanding SHALL restore the full original content and formatting

  Scenario: Opaque and nontext content remain identifiable
    Given individual content setup: a block starting with an unknown rich node, image or attachment
    When individual content action: it is folded
    Then individual content outcome: a readable first-row projection or an accessible node label SHALL identify its content
    And individual content outcome: expanding and saving SHALL preserve the original node

  Scenario: Initial empty row is not silently removed
    Given individual content setup: a document with an empty first paragraph followed by non-empty content
    When individual content action: it is folded
    Then individual content outcome: its preview SHALL retain the empty first row and a visible expansion control
    And individual content outcome: expanding SHALL show the original empty row and following content

  Scenario: Markup stays inert in the compact surface
    Given individual content setup: content containing script-tag text
    When individual content action: its compact preview is rendered
    Then individual content outcome: that text SHALL remain inert and SHALL NOT create script or markup elements

  Scenario: Pointer expansion does not open the editor
    Given individual content setup: a folded block outside editing
    When individual content action: its right-edge button is clicked
    Then individual content outcome: the full content SHALL appear with `chevron-up` and current expanded accessibility state
    And individual content outcome: no editing pass, caret activation or content save SHALL be initiated

  Scenario: Keyboard activation targets the same button
    Given individual content setup: keyboard focus on the individual folding button
    When individual content action: Enter or Space is pressed
    Then individual content outcome: only that block's own content preference SHALL toggle
    And individual content outcome: keyboard focus SHALL remain on its control

  Scenario: Editing without the menu has no folding button
    Given individual content setup: a folded read-only block with a right-edge content button
    When individual content action: its text is activated for editing
    Then individual content outcome: its entire content SHALL become editable and the content folding button SHALL be absent
    And individual content outcome: the editor menu SHALL initially be hidden

  Scenario: Opening the menu preserves the full editing surface
    Given individual content setup: an editing pass over a block with a folded viewing preference
    When individual content action: Ctrl+Shift+P opens the editor menu
    Then individual content outcome: the menu SHALL occupy the existing full-width top row inside the block and retain its sticky behavior
    And individual content outcome: editable text SHALL be laid out below the menu with its caret reachable
    And individual content outcome: the content folding button SHALL remain absent

  Scenario: Closing the menu does not end the expansion override
    Given individual content setup: an active pass with the editor menu open
    When individual content action: Ctrl+Shift+P closes the menu
    Then individual content outcome: the entire content SHALL remain expanded and editable with its caret and DOM identity preserved
    And individual content outcome: no content folding button SHALL appear until the pass ends

  Scenario: Leaving editing closes the menu and restores the content control
    Given individual content setup: a folded viewing preference and an editing pass with its menu open
    When individual content action: the pass ends by commit or an outside click
    Then individual content outcome: the menu SHALL disappear and the own-content preview SHALL return with its right-edge control
    And individual content outcome: visible children SHALL retain their independent states and stay below the preview

  Scenario: One selected parent toggles only its own content
    Given individual content setup: one selected multi-line parent outside editing
    When individual content action: Ctrl+Shift+Space is pressed
    Then individual content outcome: its own content preference SHALL toggle
    And individual content outcome: visible children SHALL retain their view preferences

  Scenario: Editing and ambiguous selection do not receive the view shortcut
    Given individual content setup: editable text owns focus, or several blocks are selected, or the sole target is not foldable
    When individual content action: Ctrl+Shift+Space is pressed
    Then individual content outcome: no content or tree view preference SHALL be changed
    And individual content outcome: the folding command SHALL NOT cancel the keyboard event

  Scenario: A folded block opens fully for editing and folds back afterwards
    Given individual content setup: a folded multi-line block
    When individual content action: its text surface is activated, edited and the pass is ended
    Then individual content outcome: editing SHALL show the entire content and preserve logical caret addressing
    And individual content outcome: the resulting read-only surface SHALL return to its folded preference
    And individual content outcome: any visible children SHALL remain in their own previous states

  Scenario: Autosave does not refold the editor
    Given individual content setup: an active editing pass over a block whose viewing preference is folded
    When individual content action: automatic persistence succeeds while the pass remains open
    Then individual content outcome: the whole editing surface SHALL remain open with its caret preserved

  Scenario: A rejected save retains the recoverable draft
    Given individual content setup: a folded preference and an editing draft rejected by the worker
    When individual content action: that editing pass ends
    Then individual content outcome: the failure and recovery path SHALL remain visible through the existing save-status channel
    And individual content outcome: any read-only preview SHALL use the retained draft without claiming it was saved

  Scenario: Toggling never writes the graph
    Given individual content setup: a saved block and a captured graph revision, content and structure
    When individual content action: its own-content view is toggled twice
    Then individual content outcome: those graph values SHALL remain identical
    And individual content outcome: zero graph commands or graph undo operations SHALL be emitted

  Scenario: Old sessions and newly created blocks open fully
    Given individual content setup: a session without individual folding preferences or a newly created block
    When individual content action: the page is opened
    Then individual content outcome: those blocks SHALL default to full-content view
    And individual content outcome: existing tree-collapse preferences SHALL retain their meaning

  Scenario: Reload restores live preferences independently
    Given individual content setup: folded and expanded content preferences, a separate collapsed tree and a fullscreen preference
    When individual content action: the session is restored after navigation or reload
    Then individual content outcome: live blocks SHALL recover those independent preferences
    And individual content outcome: a restored editing pass SHALL still reveal its complete content
    And individual content outcome: deleted block identities SHALL NOT prevent opening the page

  Scenario: Fullscreen temporarily reveals all own content
    Given individual content setup: a folded individual preference
    When individual content action: the existing fullscreen control is opened and then closed
    Then individual content outcome: fullscreen SHALL show the whole content with its existing scrolling behavior
    And individual content outcome: closing SHALL restore the previous individual preference without changing tree state

  Scenario: Unavailable local storage does not block use
    Given individual content setup: local preference storage rejects a write
    When individual content action: a block's individual content view is toggled
    Then individual content outcome: the in-memory preference SHALL still apply and editing SHALL remain available
    And individual content outcome: no graph write SHALL be used to persist that preference

  Scenario: Invalid restored preferences fall back safely
    Given individual content setup: a stored session with malformed individual preference data
    When individual content action: restoration validates it
    Then individual content outcome: the editor SHALL open with safe default view state
    And individual content outcome: stored graph content SHALL NOT be changed or removed

  Scenario: A short row becomes long after a resize
    Given individual content setup: a folded preference for one logical row that currently fits
    When individual content action: the available width shrinks until the text no longer fits
    Then individual content outcome: its `arrow-right` control SHALL appear and the folded preference SHALL apply
    And individual content outcome: widening until it fits SHALL show the whole row without a control

  Scenario: Zoom and indentation remeasure rather than truncate by character count
    Given individual content setup: rich first-row runs with different widths and font sizes
    When individual content action: UI zoom, nesting depth or sidebar width changes
    Then individual content outcome: control availability SHALL follow the actual resulting content width
    And individual content outcome: a fully fitting row SHALL NOT become foldable solely because a button occupied space

  Scenario: A remote edit refreshes the existing preview
    Given individual content setup: a folded block receiving a newer authoritative content snapshot
    When individual content action: the renderer applies that snapshot through its existing revision-aware path
    Then individual content outcome: the preview and classification SHALL reflect the new content without changing its preference
    And individual content outcome: any stale children resource SHALL follow authoritative reload before displaying a new order

  Scenario: Long unbroken text stays reachable
    Given individual content setup: one long URL or unbroken token wider than the page
    When individual content action: its own content is expanded
    Then individual content outcome: the complete text SHALL wrap and remain readable
    And individual content outcome: the document pane SHALL NOT acquire a horizontal scrollbar

  Scenario: Bold survives leaving the block
    Given individual content setup: the block's individual content preference is full view
    When individual content action: bold formatting is applied to a selection and the editing pass ends
    Then individual content outcome: the read-only surface renders that run with computed font-weight of at least 600

  Scenario: Line breaks survive leaving the block
    Given individual content setup: the block's individual content preference is full view
    When individual content action: a multi-line block leaves the editing pass
    Then individual content outcome: the read-only surface renders the same number of visible lines with a hard break

  Scenario: Markup typed into a block stays literal text
    Given individual content setup: a block in either individual content view
    When individual content action: a block's content contains script-tag markup
    Then individual content outcome: the read-only surface presents it as inert text without creating elements from it

  Scenario: Compact viewing never changes the rich document
    Given individual content setup: a multi-line rich block in full view
    When individual content action: it is folded, expanded and re-activated without an edit
    Then individual content outcome: the persisted document SHALL remain byte-for-byte unchanged
    And individual content outcome: full view SHALL recover every line and supported mark

  Scenario: Entering a child from a parent pass with the shown menu keeps the parent's height
    Given individual content setup: an editing pass over a multi-line parent block with children and the editor menu shown, and the parent's individual content preference is full view
    When individual content action: the primary button clicks one of its child blocks below
    Then individual content outcome: the parent renders read-only at the full height of all its lines — its read surface is not clipped to one line height
    And individual content outcome: every child row sits entirely below the parent's painted content, covering nothing

  Scenario: The outside-click exit with the shown menu keeps the same geometry
    Given individual content setup: an editing pass over a multi-line block with the editor menu shown and its individual content preference is full view
    When individual content action: the primary pointer button is pressed on empty page space outside the block's wrap
    Then individual content outcome: the read-only block keeps the full height of all its lines after the pass ends

  Scenario: No clipped read surface remains anywhere on the page after a pass switch
    Given individual content setup: nested blocks several levels deep where an ancestor holds the editor menu shown and every block's individual content preference is full view
    When individual content action: the primary button clicks a block in another branch of the tree
    Then individual content outcome: every row on the page satisfies its own content height — no read surface reports content taller than its visible box, and no two rows overlap vertically

  Scenario: Toggling the menu inside a pass keeps the editing surface
    Given individual content setup: an editing pass over a block with the caret placed in typed text
    When individual content action: Ctrl+Shift+P shows the menu and then hides it again
    Then individual content outcome: the editing surface keeps the same DOM element and the caret stays where it was

  Scenario: Returning to a folded preference keeps children below the preview
    Given individual content setup: a multi-line parent with a folded viewing preference and visible children
    When individual content action: its editing pass ends by activating one of those children
    Then individual content outcome: the parent's own read surface SHALL occupy one preview row
    And individual content outcome: every visible child SHALL start below that row with no overlap
    And individual content outcome: expanding the parent SHALL restore full height without clipping or covering children

  Scenario: Untouched confirmation reveals a newer canonical document
    Given individual content setup: a folded multi-line block opened for editing without local content changes
    When individual content action: a newer foreign canonical document reaches that renderer and Ctrl+Enter ends the pass
    Then individual content outcome: the newer canonical document SHALL remain unchanged
    And individual content outcome: the folded preview SHALL show the newer first row with the stored preference retained
    And individual content outcome: the editor DOM and caret SHALL remain unchanged until the pass ends
