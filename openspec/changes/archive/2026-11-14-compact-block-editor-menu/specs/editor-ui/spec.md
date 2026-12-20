## ADDED Requirements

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
