## Context

See proposal.md for motivation. The plugin surface today is `TesseraPluginFacade = { DB, Editor, Commands }` in `packages/plugin-sdk`, built by `createPluginHost(capabilities)` in `packages/plugin-host` and wired to the authoritative graph worker by `connectPluginHostToWorker`. It already enforces the core Phase 10 invariants: capability-only mutations (no raw DB writes), query capability (q/customQuery/datascriptQuery), change events with one `operationId` per committed operation, deterministic `Commands.register` collision handling, and isolated handler failures that never roll back a committed transaction. The two Phase 10 deliverables still missing are an **App facade** and **UI slots as a separate host concern**. The upstream plugin contract at the pinned baseline (`libs/src/LSPlugin.ts`) is a documented type surface, not a runnable differential harness, so the roadmap `compatibility test plugin` exit cannot emit `upstream-execution` evidence on this host.

## Goals / Non-Goals

**Goals:**
- Expose an App facade through the plugin surface for graph-level state queries and committed-change reactions, with zero new graph/sqlite capability.
- Add a bounded UI-slot registry (mount/unmount, deterministic duplicate rejection, snapshot-driven render) as a host concern separate from `DB`/`Editor`/`Commands`.
- Leave all seven existing `plugins` requirements and their behavior unchanged; verify raw DB writes remain unavailable to plugins.
- Record the Phase 10 non-executable upstream plugin-parity boundary consistently with the existing `compatible: false` / `test-double` convention and the verification ledger.

**Non-Goals:**
- Not creating a real upstream Logseq plugin executable harness (unavailable in this environment).
- Not adding raw-write or database-handle surfaces anywhere.
- Not reworking the existing `DB`/`Editor`/`Commands` facade or command-registration semantics.
- Not persisting UI-slot state to SQLite or sync; UI mounting is renderer/host-lifecycle state.

## Decisions

### 1. App facade delegates to existing semantic query ports
The `PluginApp` surface (`app.q`, `app.customQuery`, `app.datascriptQuery`, `app.onStateChanged`) reuses the same worker query ports and committed-delta subscription already used by `DB`/`connectPluginHostToWorker`. It is a distinct name-spaced facade for graph-level (app) state rather than block/datum capability, keeping read paths explicit and preventing accidental coupling to block-editing intent.
- Alternative considered: reusing `DB` for app state — rejected because app-level queries and reactions are a separate host concern (roadmap explicitly separates them) and a distinct facade keeps the read surface discoverable without exposing block writes.

### 2. UI slots are an in-memory registry bound to worker deltas
`createPluginHost` gains an optional `ui` registry (mount/unmount/list) implemented as a `Map<slotName, component>` with deterministic `UiSlotCollisionError` on duplicate mount. `connectPluginHostToWorker` binds each mounted component to the worker `subscribe` delta stream, feeding it immutable `snapshot`/delta payloads; components receive no database handle and cannot mutate graph state (the worker port is read/subscribe only).
- Alternative considered: routing UI through React context stores like first-party UI — rejected because plugin UI must stay isolated behind the host boundary and never share mutable graph cache with the renderer store.

### 3. Raw-write prohibition unchanged
No new capability method takes a write path directly to the database. `app` reads go through `query.*` ports; `ui` mounts receive snapshot/delta reads. Boundary tests assert that neither surface exposes a database handle or a raw datom write, preserving the existing `RAW_MUTATION_FORBIDDEN`-style invariant at the plugin boundary.

### 4. Phase 10 parity boundary is recorded, not fabricated
The `compatibility test plugin` roadmap exit is documented as non-executable on this host: no runnable pinned-upstream plugin adapter exists, so plugin parity remains `tests/parity/plugins.test.ts` at `compatible: false` (`evidence: test-double`). This is recorded in `docs/source-map.md` Phase 10 alongside the `TESSERA-LOCAL-COLLAPSE` style deviation bookkeeping and the existing `UPSTREAM_PARSER_ORACLE_MISSING` / `cross-shell` environment blockers. No parity test is weakened to green.

## Risks / Trade-offs

- [App facade duplicates read surface with DB] → Kept as an explicit separate concern; both delegate to the same authoritative query ports, so there is no second graph authority or divergence risk.
- [UI slot renderer could drift from committed graph state] → Slots render only from immutable worker snapshots/deltas delivered by the host; stale mounts are unmounted or reloaded, never speculatively merged.
- [Real upstream plugin compatibility stays untestable here] → Record the non-executable boundary honestly; the candidate-facing BDD/unit/property coverage and `compatible: false` parity remain the evidence, with no upstream-execution claim.

## Migration Plan

No migration. This is an additive API surface (SDK types + host registry) with no durable-schema, RPC, or sync-protocol change. Rollback is a code revert with no user-graph impact, consistent with the proposal's migration/rollback statement.