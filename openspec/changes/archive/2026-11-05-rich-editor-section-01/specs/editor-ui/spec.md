# Editor UI delta — rich-editor-section-01 and rich-editor-section-04

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Rich section creation stays inside one graph block

The editor SHALL provide «Вставить секцию» for a collapsed caret in a top-level paragraph or heading of an editable rich document. It SHALL insert an empty section immediately after that paragraph/heading, without splitting or replacing its text, and SHALL focus the empty section title with its body initially expanded. The section SHALL have exactly one title and one body containing an empty paragraph. Placeholder labels SHALL NOT become saved text. Section creation inside another section, table, column or non-collapsed selection SHALL be unavailable in this feature. The graph block UUID, metadata, descendants and membership SHALL remain unchanged.

#### Scenario: RES01-01 Insert between existing paragraphs
- **GIVEN** one graph block contains paragraphs A and B with the caret in A
- **WHEN** the user chooses «Вставить секцию»
- **THEN** its content order SHALL be A, the expanded empty section, B
- **AND** the caret SHALL be in the section title and no graph block SHALL be created

#### Scenario: RES01-02 Unsupported insertion preserves content
- **GIVEN** the selection is non-collapsed or is inside a section, table or column
- **WHEN** the user inspects or attempts the insertion action
- **THEN** it SHALL be unavailable with a reason and the document SHALL remain identical

### Requirement: Rich section text is editable and retained

The editor SHALL allow editing a section title and body within the same block editing pass, preserving supported inline marks and hard breaks. A new title SHALL default to ordinary text independently of surrounding styles; its ordinary/Heading1–6 style SHALL be configurable through the caret-row contract below. The body SHALL support the paragraph/heading and inline content accepted by the canonical schema. Unsupported formatting or paste SHALL NOT leave a draft the graph boundary rejects or silently drop existing nodes. A well-formed previously saved section SHALL remain editable; a schema-valid legacy shape that cannot safely be edited SHALL remain readable and preserved with an explanation rather than being normalized destructively.

#### Scenario: RES01-03 Edit title and body
- **GIVEN** an expanded section with title «Обоснование» and body «Первый вариант»
- **WHEN** the user edits the title and body and applies supported bold formatting
- **THEN** the same section SHALL retain the new text, hard breaks and bold marks in its canonical document

#### Scenario: RES01-04 Existing unusual content is preserved
- **GIVEN** a schema-valid legacy section contains an opaque node or an unusual title/body arrangement
- **WHEN** the block is opened for editing and saved without changing that section
- **THEN** its canonical subtree SHALL be preserved without loss
- **AND** an uneditable section SHALL stay readable with a visible explanation

### Requirement: Rich section disclosure is a local presentation action

The user SHALL be able to expand/collapse a section in reading and editing using a labelled control separate from its editable title. Disclosure SHALL NOT change canonical content, graph revision, updatedAt, save queue or undo history. For a fresh mount of an existing section, an explicit saved boolean open value SHALL seed initial visibility; absent open SHALL mean closed. A newly inserted section SHALL open locally. Toggling SHALL NOT rewrite any saved open value. Remembering disclosure across reading/editing mounts or restart is outside this feature.

#### Scenario: RES01-05 Toggle without graph mutation
- **GIVEN** a saved section in reading or editing and its current canonical bytes, revision and history
- **WHEN** its disclosure control is activated twice
- **THEN** the body SHALL hide then reappear with those bytes, revision and history unchanged
- **AND** editing SHALL not be entered merely by expanding a section in reading mode

#### Scenario: RES01-06 Honour legacy initial state
- **GIVEN** sections saved with open true, open false and no open value
- **WHEN** each section receives a fresh mount
- **THEN** their initial body visibility SHALL respectively be expanded, collapsed and collapsed
- **AND** no save intention SHALL be emitted by mounting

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
