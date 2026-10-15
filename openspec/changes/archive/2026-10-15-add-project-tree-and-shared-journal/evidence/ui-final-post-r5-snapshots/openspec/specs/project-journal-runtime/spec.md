# project-journal-runtime Specification

## Purpose

Define authoritative shared-project event command, query and graph-scoped recovery boundaries with validated transport and atomic persistence.

## Requirements

### Requirement: Runtime owns atomic semantic event operations
Validated project/event operations SHALL use the existing single graph owner and serial queue. One accepted mutation SHALL produce one committed operation and coherent revision; invalid/stale operations SHALL change no graph facts.

#### Scenario: PR01 Canonical capture commits once
- **WHEN** a valid dated event capture with owned UUID seeds is submitted
- **THEN** event, metadata and owned blocks SHALL appear at one committed revision

### Requirement: Identity and replay survive reopen
Graph identity SHALL be durable and initialized before ready. Identical committed creation replay SHALL create no duplicate or revision, conflicting payload SHALL reject, and reversed/foreign creation SHALL remain recovery-only.
Every effectful workspace semantic operation SHALL retain a same-transaction digest receipt, so identical replay after restart SHALL not reapply task/metadata effects. Receipts SHALL NOT store editable text or rich payload copies. No-op operations SHALL still commit nothing.

#### Scenario: PR02 Lost ACK and worker restart
- **WHEN** the same creation is replayed after commit and restart
- **THEN** only its original event/block UUIDs SHALL exist without another creation commit

### Requirement: Workspace queries are coherent bounded reads
Project/journal/event projections SHALL validate graph identity/revision/scope and derive immutable bounded results from authoritative query semantics. Multiple views SHALL reference one event; task date roles SHALL coalesce by event/date.

#### Scenario: PR03 Read two project journals
- **WHEN** both journals of a shared event are queried
- **THEN** both SHALL return its same UUID/content references without any graph mutation

### Requirement: Pending input remains recoverable
Pending creation and metadata intents SHALL share the existing session carrier with latest rich drafts. Foreign/malformed/reversed intents SHALL NOT recreate entities automatically, and storage failure SHALL preserve copyable input with explicit failure.

#### Scenario: PR04 Foreign capture recovery
- **WHEN** another graph's pending capture is restored
- **THEN** no mutation SHALL replay in this graph and valid input SHALL remain recoverable

### Requirement: Initialized identity is durable and collision-safe
Before readiness the runtime SHALL expose exactly one persisted graph UUID. Missing identity SHALL initialize atomically without changing user pages or feature schema. Reopen/copy SHALL retain identity without a new commit. Conflicting or corrupt identities SHALL fail readiness without overwriting data.

#### Scenario: PR05 Readiness precedes navigation
- **GIVEN** a graph without runtime identity
- **WHEN** it becomes ready and is reopened
- **THEN** its UUID and initialized revision SHALL persist, with exactly one identity commit and no project schema bootstrap

### Requirement: Generic edits and history preserve feature constraints
Reserved mutations SHALL pass domain constraints or reject. Field roots SHALL retain ownership and labels. Undo/redo SHALL preserve global hierarchy/name/reference validity and reject conflicts without consuming history. Ordinary content descendants SHALL keep existing editing semantics.

#### Scenario: PR06 Rejected inverse preserves foreign work
- **GIVEN** compound history and foreign facts making its inverse cyclic or colliding
- **WHEN** undo is attempted
- **THEN** facts, revision and both stacks SHALL remain unchanged

### Requirement: Portable transport and coherent contexts are validated
Workspace transport SHALL accept only versioned semantic commands/queries with valid UUIDs and owned graph scope. Projection and canonical snapshot SHALL have equal revision. Clients SHALL reject invalid/foreign/scope/version mismatches and late results before replacing a valid immutable context. One mutation SHALL publish once.

#### Scenario: PR07 Late or malformed reply preserves context
- **GIVEN** a current context and a later context request
- **WHEN** an earlier-scope or malformed reply arrives
- **THEN** current context SHALL remain unchanged and input SHALL stay recoverable

### Requirement: Date projections preserve roles legacy ownership and limits
Rows SHALL deduplicate by event/date, coalesce Recorded/Start/Due, and sort deterministically by date/time/UUID. Direct scope SHALL be default, descendant rollup explicit. Legacy blocks SHALL retain their owner; passive reads SHALL create no day/view entity. Over-limit reads SHALL fail without partial rows.

#### Scenario: PR08 Equal task dates coalesce
- **GIVEN** a task recorded, scheduled and due on one date and linked to two selected projects
- **WHEN** journals are queried
- **THEN** each view SHALL contain one event/date row with all roles, without new graph facts

### Requirement: Browser persistence shares the graph authority contract
Browser operations SHALL run in worker-owned OPFS with the same validated transaction/replay/read semantics as Node. Prototype pages SHALL retain UUID/content through atomic adoption from their stored revision floor. Failed/conflicting adoption SHALL preserve data and fail readiness. Old storage SHALL stop being mutable authority after adoption.

#### Scenario: PR09 Browser upgrade and reopen preserve pages
- **GIVEN** prototype pages and revision R
- **WHEN** the graph is adopted, used for shared events and reopened
- **THEN** original UUID/content and event identities SHALL remain, and revision SHALL never regress

### Requirement: No-op and compound topic task changes commit precisely
Identical membership replacement SHALL commit nothing. Inline topic creation/link and task completion SHALL commit complete effects once with canonical UUIDs and existing task bindings. Invalid plans SHALL leave no partial data.

#### Scenario: PR10 Inline topic link commits once
- **GIVEN** a saved event without the new topic
- **WHEN** a topic is created and linked
- **THEN** both SHALL appear in one revision, while a collision SHALL change neither

#### Scenario: PR13 Retried unlink preserves a foreign association
- **GIVEN** removal of A was rejected as stale after another operation added C to event E
- **WHEN** the same removal intent and operationId are retried against refreshed authority
- **THEN** only A SHALL be removed, C and other links/content SHALL remain, and a repeated absent-target removal SHALL commit nothing

### Requirement: Failed persistence retains graph history and input
Precommit failure SHALL preserve facts, revision, both history stacks and input, keeping the queue usable. Post-commit listener failure SHALL not undo a committed event. Injected evidence SHALL be distinguished from actual SQLite recovery.

#### Scenario: PR11 Rejected creation leaves no partial data
- **GIVEN** a ready graph and capture
- **WHEN** persistence fails before commit
- **THEN** no event/schema/body/receipt SHALL be visible and retry SHALL retain operation identity

### Requirement: Session metadata is bounded without rich draft duplication
Pending operations SHALL share session v1 and SHALL be bounded to32 intents/64KiB metadata per intent. Rich documents SHALL remain only in drafts. Invalid/foreign/reversed intents SHALL remain recovery-only without discarding independently valid text. Serialization/quota failure SHALL be explicit and retain memory input. Old ACK SHALL not remove newer input.

#### Scenario: PR12 Old acknowledgement retains latest draft
- **GIVEN** pending creation and a newer document of its body UUID
- **WHEN** the original creation is acknowledged or storage throws
- **THEN** the complete newer document SHALL remain and intent metadata SHALL contain no duplicated rich document
