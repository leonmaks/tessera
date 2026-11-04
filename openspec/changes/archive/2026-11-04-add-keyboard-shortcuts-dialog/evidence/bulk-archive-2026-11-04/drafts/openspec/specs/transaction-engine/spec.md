# Transaction Engine Specification

## Purpose

Define atomic graph mutation, revision and observer semantics.

## Requirements

### Requirement: One authoritative commit
A semantic graph command SHALL produce at most one authoritative committed graph result for an operation.

#### Scenario: Multi-entity move is one operation
- **GIVEN** a move changes parent, order and page membership for a subtree
- **WHEN** the move succeeds
- **THEN** observers SHALL see one committed logical operation
- **AND** SHALL NOT observe an intermediate missing subtree

### Requirement: Monotonic graph revision
Every successful graph commit SHALL advance the graph revision monotonically.

#### Scenario: Revision advances
- **GIVEN** current revision R
- **WHEN** a graph-changing command commits
- **THEN** the resulting revision SHALL be greater than R

### Requirement: Operation id groups effects
All datoms/entity changes resulting from one semantic operation SHALL share an `operationId`.

#### Scenario: Reference derivation belongs to title edit
- **WHEN** editing a title removes one page reference and adds another
- **THEN** title and derived reference changes SHALL belong to one operation

### Requirement: Post-commit failures do not roll back graph state
Search indexing, mirror/export work, checksums and sync enqueue SHALL execute after graph commit and failure of one listener SHALL NOT undo the commit.

#### Scenario: Search listener fails
- **WHEN** a block update commits and search indexing fails
- **THEN** the block update SHALL remain committed
- **AND** the failure SHALL be reportable for retry/diagnostics

### Requirement: Transaction validation and commit are atomic
A graph transaction SHALL validate all assertions before committing durable facts. A failed validation or persistence error SHALL leave the revision, visible facts and operation history unchanged.

#### Scenario: Invalid assertion in a batch
- **GIVEN** a transaction contains one valid assertion and one invalid assertion
- **WHEN** the transaction is submitted
- **THEN** it SHALL fail
- **AND** neither assertion SHALL be visible
- **AND** the graph revision SHALL not advance

### Requirement: Transaction reports are complete and deterministic
A successful transaction SHALL return one report containing its transaction identifier, operationId, resulting revision and every added or retracted fact in canonical order. Repeating a completed operationId with byte-equivalent input SHALL return the original report without another commit; reusing it with different input SHALL fail.

#### Scenario: Retried operation
- **GIVEN** operation O has committed at revision R
- **WHEN** the same transaction input with operation O is retried
- **THEN** the result SHALL identify revision R
- **AND** no additional facts or revision SHALL be created

#### Scenario: Conflicting operation replay
- **GIVEN** operation O has committed with one transaction input
- **WHEN** O is submitted with different assertions or source metadata
- **THEN** the request SHALL fail without changing graph state

### Requirement: Public pull reads are UUID-addressed snapshots
A public pull SHALL address an entity by UUID, return an immutable projection of requested attributes, and distinguish an absent entity from an omitted attribute. Equal graph states and patterns SHALL produce deterministically ordered projections.

#### Scenario: Absent entity
- **GIVEN** UUID U is not present in graph G
- **WHEN** U is pulled through the public API
- **THEN** the API SHALL report entity absence

#### Scenario: Repeated projection
- **GIVEN** graph G has not changed
- **WHEN** the same UUID and pull pattern are read twice
- **THEN** the projections SHALL be equal in canonical order

### Requirement: Post-commit listeners are isolated
After a transaction commits, each registered post-commit listener SHALL receive the complete report independently. A listener failure SHALL be recorded for diagnostics and retry without preventing later listeners from receiving the report or changing the committed result.

#### Scenario: One listener fails
- **GIVEN** two post-commit listeners and the first listener fails
- **WHEN** a transaction commits
- **THEN** the second listener SHALL still receive the report
- **AND** the committed facts and revision SHALL remain unchanged

### Requirement: Entity timestamps are derived from durable history without mutation
A UUID-addressed read-only timestamp projection SHALL expose persisted creation time and latest committed entity change time, bounded below by creation time. It SHALL include retractions as changes and isolate unrelated entities. Reads, idempotent replay and rejected transactions SHALL not change timestamps or revision. Reopening the graph SHALL preserve values; entities without datom history SHALL use creation time for both. This DB-graph metadata SHALL not create graph facts or alter Datalog semantics.

#### Scenario: Edit reopen and replay
- **GIVEN** an entity created at C and changed in a later transaction at U
- **WHEN** timestamps are read after unrelated edits, replay, failure and reopening
- **THEN** creation SHALL remain C and modification SHALL remain U
- **AND** the reads SHALL leave facts and graph revision unchanged
