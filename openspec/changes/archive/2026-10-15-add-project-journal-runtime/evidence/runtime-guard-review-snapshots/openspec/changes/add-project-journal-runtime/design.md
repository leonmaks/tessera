# Design

## Context

Depends on completed composition/domain. The umbrella design D4/D6–D9 and full TDD mapping remain required. Own runtime checkpoint has exact schema/transport/query/recovery contracts before PRE; renderer construction is a later carrier.

## Goals / Non-Goals

**Goals:** single-owner commands, coherent Datalog-backed reads, durable graph-scoped creation recovery and validated portable transport.
**Non-Goals:** project-specific DBs, raw datom RPC, new SQLite schema, UI graph stores or mirrored rich documents.

## Decisions

Exact wire/DTO/identity/receipt/recovery contracts, admitted previous-phase adapter repair, production/test scope and ownership are frozen in handoff-contract.md. Original generic plans and readiness-dependent tests are byte-preserved under evidence/handoff-original-plans and handoff-source-snapshots. Composition/domain are CLOSED; the planner is read-only, with one additive protocol export allowed in its index.

Existing worker serial queue and DB receive injected pure planners. New semantic payloads have one domain schema adapted to existing separate transport envelopes. Mutation sequence: envelope/schema validation → owned graphId/replay/expectedRevision check → complete plan → one composition commit → one publication → validated reply. Durable creation receipt fingerprints semantic payload independent of expectedRevision, rejects conflict and prevents old replay resurrecting an undone event.

Runtime initializes one persisted graph UUID atomically before ready; reopening/copy reuses it and conflicts fail without user mutation. Domain schema remains first explicit mutation. Typed queries return `{graphId, revision, scope,...}` with bounded Datalog reads: tree, general/project date-role journal, event field references and identity. Date-role coalescing/dedup and direct/descendant scope follow umbrella contract. Clients publish only DTO/snapshot tuples of equal revision; stale generation/scope/revision never replaces a valid context.

Session v1 keeps optional bounded immutable pending operation metadata alongside existing latest rich drafts; malformed/foreign/reversed intents are recovery-only. Storage failure is explicit, no successful persistence claim. Transport errors retain intents and use authoritative reload before stale retry. Temporary real-file owner lifecycle/restart/lost-ACK tests precede production. Existing runtime capture unit source and raw RED are preserved in `tdd/deferred-admission`; restore assertions into executable tests at this checkpoint. Exact wire schema is updated under PRE without weakening identity/revision assertions; UI PJ01/PJ14 still require later browser coverage.

## Risks / Trade-offs

Identity adds one initialized revision before ready; tests measure navigation from initialized readiness and preserve user facts. Foreign scope never picks another DB. Product metadata is qualified outside native equality; relevant user refs/tasks/read-only snapshots require actual native parity. Downgrade requires acknowledged/exported pending captures and consistent backup; no silent filtering.

The browser prototype currently has a flat page SQL representation. Extract the existing graph-db core into a synchronous SQLite transaction-callback port, bind both adapters to it, and adopt prototype UUID/title rows atomically from their old revision floor. Public graph-worker browser-editor-runtime owns adapter opening/adoption and portable core injection; the app worker becomes validated transport only, without graph-db import/SQL. Previous tables remain read-only; no EAV schema-version change occurs. Corrupt/conflicting adoption rejects readiness; backup is the downgrade boundary. Raw engine tests/parity stay unchanged. This adapter repair is explicitly in this PRE scope.

Phase06 closure runs own PR01–PR13 @runtime-carrier only. The umbrella delegated task/TDD now agrees; all original60/71 complete UI outcomes remain required at07. Restoring their sources is not a claim that unowned address/navigation/visible-state outcomes already pass. Initial and repair handoff FAILs are preserved with the planning root-cause record.

Before TDD/production PRE, the accepted D6/PJ34 membership behavior is made precise: immutable add/remove target intents compile into closed metadata plans using current links after reload; stale full desired sets are not used for chip removal. Same-transaction receipts cover every effectful new semantic command, including task completion, while no-op remains zero-commit. The fingerprint is SHA-256 of canonical validated semantic input through Node/browser ports, not persisted payload JSON. These refinements stay within admitted paths and require the upcoming fresh PRE with PR13 regression.

Inverse history may violate feature-wide parent/name constraints even when owned cells match. Validate the complete temporary candidate through worker-owned feature guards before the DB transaction, including undo/redo and generic editor commands. Do not edit closed composition or expose effects over transport. Failure retains history and foreign facts.

Query replies carry one canonical editor snapshot at the same revision as UUID-only feature metadata. Client generation checks precede publication; rows carry no duplicate rich documents. Browser/Electron inputs use the same strict semantic envelope with existing trust/locks retained.
