## ADDED Requirements

### Requirement: Entity timestamps are derived from durable history without mutation
A UUID-addressed read-only timestamp projection SHALL expose persisted creation time and latest committed entity change time, bounded below by creation time. It SHALL include retractions as changes and isolate unrelated entities. Reads, idempotent replay and rejected transactions SHALL not change timestamps or revision. Reopening the graph SHALL preserve values; entities without datom history SHALL use creation time for both. This DB-graph metadata SHALL not create graph facts or alter Datalog semantics.

#### Scenario: Edit reopen and replay
- **GIVEN** an entity created at C and changed in a later transaction at U
- **WHEN** timestamps are read after unrelated edits, replay, failure and reopening
- **THEN** creation SHALL remain C and modification SHALL remain U
- **AND** the reads SHALL leave facts and graph revision unchanged
