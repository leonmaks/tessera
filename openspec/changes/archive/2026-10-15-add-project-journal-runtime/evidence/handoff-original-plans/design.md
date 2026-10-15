# Design

## Context

Depends on completed composition/domain. The umbrella design D4/D6–D9 and full TDD mapping remain required. Own runtime checkpoint has exact schema/transport/query/recovery contracts before PRE; renderer construction is a later carrier.

## Goals / Non-Goals

**Goals:** single-owner commands, coherent Datalog-backed reads, durable graph-scoped creation recovery and validated portable transport.
**Non-Goals:** project-specific DBs, raw datom RPC, new SQLite schema, UI graph stores or mirrored rich documents.

## Decisions

Existing worker serial queue and DB receive injected pure planners. New semantic payloads have one domain schema adapted to existing separate transport envelopes. Mutation sequence: envelope/schema validation → owned graphId/replay/expectedRevision check → complete plan → one composition commit → one publication → validated reply. Durable creation receipt fingerprints semantic payload independent of expectedRevision, rejects conflict and prevents old replay resurrecting an undone event.

Runtime initializes one persisted graph UUID atomically before ready; reopening/copy reuses it and conflicts fail without user mutation. Domain schema remains first explicit mutation. Typed queries return `{graphId, revision, scope,...}` with bounded Datalog reads: tree, general/project date-role journal, event field references and identity. Date-role coalescing/dedup and direct/descendant scope follow umbrella contract. Clients publish only DTO/snapshot tuples of equal revision; stale generation/scope/revision never replaces a valid context.

Session v1 keeps optional bounded immutable pending operation metadata alongside existing latest rich drafts; malformed/foreign/reversed intents are recovery-only. Storage failure is explicit, no successful persistence claim. Transport errors retain intents and use authoritative reload before stale retry. Temporary real-file owner lifecycle/restart/lost-ACK tests precede production. Existing runtime capture unit source and raw RED are preserved in `tdd/deferred-admission`; restore assertions into executable tests at this checkpoint. Exact wire schema is updated under PRE without weakening identity/revision assertions; UI PJ01/PJ14 still require later browser coverage.

## Risks / Trade-offs

Identity adds one initialized revision before ready; tests measure navigation from initialized readiness and preserve user facts. Foreign scope never picks another DB. Product metadata is qualified outside native equality; relevant user refs/tasks/read-only snapshots require actual native parity. Downgrade requires acknowledged/exported pending captures and consistent backup; no silent filtering.
