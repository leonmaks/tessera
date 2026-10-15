# Spec Delta

## Purpose

Define authoritative shared-project event command, query and graph-scoped recovery boundaries with validated transport and atomic persistence.

## ADDED Requirements

### Requirement: Runtime owns atomic semantic event operations
Validated project/event operations SHALL use the existing single graph owner and serial queue. One accepted mutation SHALL produce one committed operation and coherent revision; invalid/stale operations SHALL change no graph facts.

#### Scenario: PR01 Canonical capture commits once
- **WHEN** a valid dated event capture with owned UUID seeds is submitted
- **THEN** event, metadata and owned blocks SHALL appear at one committed revision

### Requirement: Identity and replay survive reopen
Graph identity SHALL be durable and initialized before ready. Identical committed creation replay SHALL create no duplicate or revision, conflicting payload SHALL reject, and reversed/foreign creation SHALL remain recovery-only.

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
