# Design

## Context

`queryWorkspace` obtains a full immutable graph scan plus canonical snapshot. Its fixed private queries name only class, kind, deletion, recording/scheduled/deadline date and project-membership attributes, but the shared Datalog adapter receives every rich document, label, outliner relationship and schema fact. The evaluator scans that irrelevant fact volume in each join/negative clause. Actual umbrella diagnostics reproduce QUERY_LIMIT timeout before tree availability at PJ40 volume. Query-service/query-engine, runtime protocol, receipt/persistence and closed prerequisites are dependencies, not edit targets.

## Goals / Non-Goals

Maintain the same Datalog clauses, identity/revision/scope validation, canonical snapshot, event fields, reference resolution, ordering and all configured bounds. Reduce private query fact input to the attributes those fixed clauses actually depend on. No result filtering in UI/JS, SQL selection API, query-engine/timeout/step/result-limit changes, mutable caches, graph writes, receipt changes, migration or new contract.

## Decisions

Explicit previous-phase exception: after new PRE only workspace-queries.ts private fact construction is writable. Project/event field extraction and canonical snapshots continue reading the FULL scan. For each fixed private query, traverse its already structured clause AST and retain each literal attribute it mentions, including nested negative/logical clauses. This covers class/kind/deletion, event/task dates/membership and the separate legacy journal/date/parent/page clauses; there are no variable-attribute private queries. Do not parse JSON with regex or inspect public arbitrary query text. Conservatively retaining any colon-prefixed literal from the trusted fixed AST is allowed; it cannot exclude a dependency. Do not drop entities, narrow by requested class/date/UUID in JavaScript, modify values, exclude deletion facts or alter predicates/logical clauses. Datalog still selects every user-visible row. Deriving columns from the fixed clause AST rather than a manually maintained union must cover every literal attribute, including `not` and future additions; tests check deletion/membership/date semantics and unchanged full snapshot.

All production remains worker-owned and dependency direction unchanged. Read sequence is one owned immutable scan → query-only attribute projection → existing Datalog engine → full-scan metadata extraction and validated same-revision snapshot. No transaction or revision is generated. Existing stale/foreign/unsupported/version/limit errors remain; over-result/date-window bounds still fail without partial output. No limit increase or error suppression retry.

## Risks / Trade-offs

Omitted attributes would change negative/exclusion behavior → bind tests to live deletion, direct/descendant/Without Project/kind/date roles and full canonical snapshots; preserve and run all old query/native parity suites. Finite-volume performance depends on host → do not assert elapsed wall time, alter clock, inflate100ms or claim1000 nodes always fit; assert correct full results for the concrete36-meeting workload at unchanged configured bounds. Existing resource errors remain valid for over-budget queries.

## Verification and return handoff

New QB01–QB03 observable BDD before implementation; smallest failing real-file unit at concrete PJ40 volume. Fresh read-only PRE/actual phase:pre; focused new/old query/property/browser-worker/native parity and pnpm verify; read-only POST/actual phase:post and archive this implementation-only change (no spec sync). Freeze old/UI sources and capture initial runtime file. After repair, a distinct UI handoff PRE must explicitly admit the ONE new source hash while preserving the original1354 manifest/history and all old reports/specs/fixtures. Original71 acceptance remains required, including unchanged PJ40; UI tasks remain pending. No nextphase automatically.
