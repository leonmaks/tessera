## ADDED Requirements

### Requirement: Committed editor history survives reopening a local graph

The local graph editor worker SHALL persist committed undo and redo transitions atomically with the corresponding graph facts and SHALL restore both stacks for the same database on reopen. Reopening SHALL issue no history transaction. Unmarked legacy transactions SHALL contribute no history entries. Existing ownership checks, operation grouping, no-op behavior and redo invalidation SHALL continue across reopening.

#### Scenario: Recover the redo branch

- **GIVEN** a committed graph edit was undone before shutdown
- **WHEN** the worker reopens the same graph
- **THEN** redo SHALL be available and SHALL reapply that edit in one revision

#### Scenario: Recover undo after redo

- **GIVEN** a committed undoable edit was repeated by redo
- **WHEN** the worker reopens the same graph
- **THEN** undo SHALL reverse the repeated edit once with its original identity and ownership

#### Scenario: Rejected graph changes leave persistent history intact

- **GIVEN** an available persistent history operation
- **WHEN** the inverse is rejected for a conflict or persistence failure
- **THEN** facts, revision and available history SHALL remain unchanged before and after reopening
