# Proposal

## Why

Validated plans must execute through the single graph owner and expose coherent reads/recovery before UI can use them. The initial umbrella admission already demonstrates missing workspace queries and capture command behavior.

## What Changes

- Integrate project/event semantic commands and task planners into the existing serialized worker and composition boundary.
- Add persisted graph identity before ready, durable creation receipts, replay/conflict validation and revisioned bounded Datalog-backed workspace projections.
- Add typed transport/client validation and same-carrier recovery intents, without copying rich text into metadata or preferences.
- Activate the preserved runtime admission assertions at this owning checkpoint; retain their original RED evidence.

## Capabilities

### New Capabilities

- `project-journal-runtime`: authoritative commands, identity, queries and recovery boundaries.

### Modified Capabilities

None. Legacy envelopes/snapshots and persistence contracts remain valid; new commands/replies are additive and validated.

## Impact

Depends on completed composition and domain changes. Phase06 exact public domain/worker/client/transport/session-codec paths are frozen at handoff; UI components and right pane are outside scope. Actual file-backed reopen, failure isolation, atomic reports, same-ID replay and immutable query facts are mandatory. Additive identity initialization advances revision once before ready, without converting user pages or initializing project schema by read. Baseline fixtures and native oracle are preserved; graph identity/receipts are qualified product metadata. Consistent SQLite backup and pending-intent completion/export precede downgrade; no destructive SQL migration, extra graph authority or raw remote endpoint. Own PRE/POST/archive, then separately reviewed umbrella UI handoff.
