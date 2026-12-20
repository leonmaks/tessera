# outliner-composition Specification

## Purpose

Define atomic trusted composition of DB-graph outliner structure and typed domain metadata, with isolated preparation and safe shared semantic history.

## Requirements

### Requirement: Preparation does not publish graph changes
Trusted semantic composition SHALL prepare a readable candidate without changing authoritative facts, revision or history. Validation failures SHALL leave authority unchanged. Supplied UUIDs SHALL be valid and unique, and effects SHALL NOT bypass structural semantics.

#### Scenario: CO01 Candidate remains isolated
- **WHEN** page, blocks and typed metadata are prepared
- **THEN** the candidate SHALL expose the intended structure while authoritative facts, revision and history remain unchanged

#### Scenario: CO02 Invalid preparation leaves no changes
- **WHEN** a preparation contains a cycle, duplicate UUID or structural effect bypass
- **THEN** it SHALL fail without a commit or history entry

### Requirement: Composition commits one complete operation
A valid prepared composition SHALL commit all reversible and retained effects atomically with one supplied operationId. A failed commit SHALL retain authoritative facts and both history stacks. A stale candidate or changed history generation SHALL reject without mutation. A no-op SHALL create no transaction or history.

#### Scenario: CO03 Content and metadata commit together
- **WHEN** a candidate containing a page, owned blocks and typed metadata commits
- **THEN** observers SHALL receive one complete operation at one new revision with its supplied operationId

#### Scenario: CO04 Failed commit is retryable
- **WHEN** persistence rejects a prepared commit before commit
- **THEN** facts, revision and both history stacks SHALL remain unchanged and the same candidate SHALL remain retryable

#### Scenario: CO05 Stale preparation is rejected
- **GIVEN** authority or history changed after preparation
- **WHEN** its candidate is committed
- **THEN** the commit SHALL reject without overwriting intervening work

### Requirement: Compound history preserves ownership and ordering
Ordinary content and compound metadata operations SHALL share one ordered history. Undo/redo SHALL atomically reverse only owned facts, keep UUIDs and retain designated system facts. Failed persistence or conflicting foreign work SHALL preserve both stacks and foreign facts. Reversing new content SHALL NOT leave unowned live references dangling.

#### Scenario: CO06 Content undo precedes association undo
- **GIVEN** a compound association was followed by a content edit
- **WHEN** undo is executed twice
- **THEN** content SHALL revert first and the association second, retaining unrelated facts

#### Scenario: CO07 Creation redo retains UUIDs and system facts
- **WHEN** compound creation is undone and redone
- **THEN** page and block UUIDs SHALL be unchanged and retained schema or receipt facts SHALL remain initialized

#### Scenario: CO08 Rejected inverse preserves history
- **GIVEN** an available undo or redo operation
- **WHEN** its transaction is rejected before commit
- **THEN** both stacks, facts and revision SHALL remain unchanged

#### Scenario: CO09 Foreign conflict is not overwritten
- **GIVEN** foreign changes conflict with an owned cell or reference newly created content
- **WHEN** undo is attempted
- **THEN** it SHALL fail without overwriting foreign facts or consuming history

### Requirement: Existing structural semantics remain compatible
Composition SHALL reuse UUID-preserving subtree semantics, consistent page membership and opaque ordering. Existing direct commands SHALL retain their behavior. Native pinned evidence SHALL distinguish executable comparisons from fixture test doubles and qualified product extensions.

#### Scenario: CO10 Composed subtree move preserves native observables
- **WHEN** a subtree is moved between pages inside a composition
- **THEN** UUID, text, parent/page membership and relative order SHALL match independently executed pinned native structural observables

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
