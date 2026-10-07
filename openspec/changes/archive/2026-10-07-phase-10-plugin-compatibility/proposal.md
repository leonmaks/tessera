## Why

Tessera's plugin facade already covers the capability APIs, query calls, change events, deterministic command registration and isolated handler failures defined in `openspec/specs/plugins/spec.md` (tasks 6.3/6.4 delivered `createPluginHost`, `connectPluginHostToWorker` and the plugin SDK types). Phase 10 of the implementation roadmap still has an open exit gate: its deliverable list names an **App/Commands facade** and **UI slots as a separate host concern**, neither of which is exposed today, and the roadmap exit `compatibility test plugin` (a real plugin executed against an upstream Logseq plugin adapter) is not runnable against the pinned baseline. This change closes that gap by adding the missing App/UI-slot surface through the same semantic-authority boundary and recording the non-executable upstream plugin-parity boundary honestly.

## What Changes

- Add an **App facade** to the plugin surface (SDK types + host implementation) for querying and reacting to graph-level state, with no raw graph/SQLite capability — the same rule already enforced for `Editor`, `DB` and `Commands`.
- Add **UI slots as a separate host concern**: a bounded registry where a plugin can mount named UI (e.g. a sidebar panel) that renders only from immutable snapshots and worker deltas, never owning graph state or receiving a database handle.
- Keep `Commands.register`/`execute` and the DB/Editor capability methods as-is; verify raw DB writes remain unavailable to plugins (**no new raw-write surface**).
- Record the Phase 10 parity boundary: the pinned upstream `libs/src/LSPlugin.ts` is a type/documented contract, not a runnable differential harness, so the `compatibility test plugin` exit cannot emit `upstream-execution` evidence on this host; plugin parity fixtures (`tests/parity/plugins.test.ts`) remain `compatible: false` (`evidence: test-double`) and are retained unrelabelled, exactly as tasks 6.3–6.5 and the verification ledger already state.

## Capabilities

### New Capabilities

None. App/UI-slot behavior extends the existing plugin capability and is added as new requirements on the `plugins` spec rather than a separate spec.

### Modified Capabilities

- `plugins`: add requirements for (1) an App facade exposed through the plugin surface and (2) UI slots as a separate host concern (mount/render/mount-limit behavior, snapshot-driven, no graph authority). Both live under the existing `openspec/specs/plugins/` delta; no other requirement in the spec changes.

## Impact

- **Code**: `packages/plugin-sdk` (new `PluginApp` and `PluginUI`/slot types), `packages/plugin-host` (`createPluginHost`/`connectPluginHostToWorker` gain an App facade and a slot registry bound to semantic worker ports), `packages/graph-client`/`graph-worker` only if an additional query/delegate port is required for App state.
- **Compatibility level**: L4 plugin. Behavior stays behind the worker authority: App state and UI slots render from immutable snapshots/deltas; plugins never receive a raw DB handle.
- **Persistence/protocol**: none. No schema, migration, RPC or sync-protocol change; no rollback impact.
- **Upstream evidence**: pinned baseline `be800f171172c259d4dd942346e4d247a0783738`; upstream plugin contract is documented (`libs/src/LSPlugin.ts`) but not a runnable harness, so plugin parity fixtures stay test-double with `compatible: false`. The roadmap `compatibility test plugin` exit is recorded as non-executable in this environment (same class as `UPSTREAM_PARSER_ORACLE_MISSING` and the `cross-shell` chromium blocker).
- **Testing**: BDD `@plugins` + `@phase-10` scenarios, unit tests for App facade and UI-slot registry, and property/invariant checks that UI slots never own graph state; Playwright/desktop only where a real slot mount is exercised.

## Migration / Rollback

No migration. This is an additive API surface with no durable-schema change; rollback of the plugin facade is a code revert with no user-graph impact.