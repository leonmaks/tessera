## ADDED Requirements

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
