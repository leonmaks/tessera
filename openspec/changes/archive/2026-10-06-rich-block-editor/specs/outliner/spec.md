## MODIFIED Requirements

### Requirement: Split and merge preserve semantic text and structure
Editor split/merge SHALL change the minimum required blocks while preserving surrounding hierarchy. The operation targets an offscreen reason (explicit structural command) and MAY split a rich document at a block boundary into sibling blocks, carrying the appropriate document content into each resulting block.

#### Scenario: Split in middle
- **GIVEN** a block contains a rich document whose rendered text is `Hello world`
- **AND** caret is after `Hello `
- **WHEN** an explicit split is executed
- **THEN** the original block SHALL contain the portion `Hello `
- **AND** a new adjacent block SHALL contain the portion `world`
- **AND** both portions remain valid rich documents