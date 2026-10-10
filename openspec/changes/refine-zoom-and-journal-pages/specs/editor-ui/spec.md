## ADDED Requirements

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

Feed entries SHALL reveal their content only on request: every entry starts collapsed, a 22px chevron
button left of the date toggles that single entry, and a double-chevron control directly under the
«Журнал» title expands every entry at once — flipping to a collapse-all affordance while everything
is open. Expansion is renderer view state and never produces a graph transaction.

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
