# Proposal

## Why

The original PJ40 fixture with38 project nodes and36 meetings fails in the frozen runtime before any tree is published: actual `workspace.projects.tree`/journal reads report QUERY_LIMIT timeout. UI diagnostics and screenshots remain in the umbrella evidence. This blocks the authorized full shared-journal feature; assertions, fixtures, timeouts and the upstream pin remain unchanged.

## What Changes

- Optimize only the worker's private workspace Datalog input construction to retain the exact attributes named by its fixed private query clauses. Canonical snapshots and metadata decoding still use the full authoritative immutable scan.
- Add real-file bounded-read and retained query semantics regression evidence before production, with fresh PRE/POST and actual machine gates.
- Explicit previous-phase repair decision: only `packages/graph-worker/src/workspace-queries.ts` may change after fresh PRE. All other closed prerequisite code/specs/archives/reports and current partial UI sources are read-only. Return to UI only after repair exit criteria and separate reviewed handoff.

## Capabilities

No new or modified public requirements. `skip_specs: true` is deliberate: this is a private performance refactor preserving existing project-journal-runtime/query-engine behavior, inputs, outputs, Datalog semantics and resource bounds. Existing canonical specs are the behavior contract; no invented delta requirement to obtain validation.

## Impact

Worker adapter only, plus three new test files (unit, BDD feature, BDD steps) and process evidence. No domain/query-engine/client/UI/SQLite/session changes, new dependency, migration or protocol change. Rollback is reverting the one private projection without graph writes. Upstream evidence remains existing native project-journal-runtime/query-engine fixtures at be800f171172c259d4dd942346e4d247a0783738; neither fixture nor pin changes. Existing phase06 native/browser parity and entire pnpm verify remain exit requirements. New finite-volume regression is product workload evidence, not upstream-certified performance or physical power-loss proof.
