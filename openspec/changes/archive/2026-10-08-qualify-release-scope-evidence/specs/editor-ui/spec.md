# Spec Delta

Repairs a spec↔implementation desynchronization that apply-time execution exposed (design D7). The frozen main
spec still requires an unmodified `Enter` to split a block — `openspec/specs/editor-ui/spec.md:9-13`
("Scenario: Enter splits a focused block … SHALL issue one semantic split intention") and `:76-80`
("Scenario: Keyboard editing") — while everything executable asserts a line inside the block
(`packages/editor-ui/src/index.ts:48-62`, `packages/editor-ui/src/rich-block-editor.tsx:32-33,60`, BDD
`tests/bdd/features/editor.feature`, `tests/e2e/working-editor.spec.ts:37-40`). The accepted deviation existed
only in `openspec/changes/archive/2026-10-06-rich-block-editor/specs/editor-ui/spec.md`, whose own delta kept
both contradictory scenarios side by side, so nothing failed at sync time.

Assertion strength is preserved on purpose. The command-boundary obligation, the `Tab`/`Shift+Tab`
indent/outdent intention (pinned green by `tests/unit/editor-keymap.test.ts:53-60`), the Backspace-at-start
previous-sibling merge intention (`tests/unit/editor-keymap.test.ts:39-43`, emitted by
`packages/editor-ui/src/index.ts:65`), the Backspace/Delete character-editing clause, focus restoration and the
recovery scenario are all restated; only the claim that no executable artifact supports is retired. OpenSpec
refuses a `MODIFIED` requirement that drops a scenario the main spec still carries, which is why the stale
requirement is retired by name and its surviving obligation is restated as a new requirement instead of being
silently edited away.

Evidence level of the restated keyboard clauses, stated so a reader cannot over-read this delta: the `Enter` /
`Ctrl+Enter` behavior is shipped-surface behavior, exercised by `packages/editor-ui/src/rich-block-editor.tsx`
and the green Playwright and BDD suites. The `Tab`/`Shift+Tab` indent/outdent and Backspace-at-start merge
intentions exist at the editor-controller contract layer (`packages/editor-ui/src/index.ts`, unit-pinned); the
web surface exposes nesting through the selection-bar `Вложить`/`Поднять` controls instead of relying on `Tab`.
That asymmetry is pre-existing — the main spec described it the same way before this change — and this delta
neither invents nor removes it; it records it, and task 4.6 keeps the shipped documentation aligned with what
users can actually press.

## REMOVED Requirements

### Requirement: Editor sends semantic structural intents
Retired because its only scenario asserts the plain-text keyboard contract this product replaced: an unmodified
`Enter` inside a block adds a line and issues no split intention. Its command-boundary obligation survives
verbatim in the added requirement below; the split-on-Enter assertion is not carried over and is registered as
the named deviation `TESSERA-RICH-BLOCK-KEYBOARD` (design D7).

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Local editor persists actual text and structure
The local-hosted editor SHALL edit UUID-addressed pages and blocks through semantic commands and reload
committed content from filesystem SQLite after restarting the host. Draft text SHALL remain distinct from
authoritative snapshots. The keyboard contract follows the `TESSERA-RICH-BLOCK-KEYBOARD` deviation: an
unmodified `Enter` edits within the block and never changes the block tree.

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
