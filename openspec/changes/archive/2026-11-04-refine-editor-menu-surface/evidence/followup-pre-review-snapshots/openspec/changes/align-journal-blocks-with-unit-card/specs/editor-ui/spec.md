## MODIFIED Requirements

### Requirement: Selection and hierarchy are view state
Canonical journal-day basic blocks SHALL expose no legacy block-selection/drag surface; their descendant control SHALL be inside the block as specified below. Ordinary pages and event fields retain existing selection/drag behavior. In all contexts the editor SHALL represent focus, multi-selection, collapse state, and drag/drop destination as renderer-local view state derived from immutable graph snapshots.

#### Scenario: Collapse a selected subtree
- **GIVEN** a selected block with visible descendants
- **WHEN** the user collapses it
- **THEN** its descendants SHALL be hidden without changing graph state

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

## ADDED Requirements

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
