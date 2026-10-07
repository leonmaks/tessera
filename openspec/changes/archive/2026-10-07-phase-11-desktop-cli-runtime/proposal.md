## Why

The core desktop/CLI runtime capability already exists: `packages/desktop-cli-runtime` provides a graph-bound daemon (`createRuntimeRegistry`), an exclusive graph lock with stale-owner recovery (`startEditorHost`), semantic invoke with raw-datom rejection, event delivery and a SQLite-consistent backup adapter (carried forward through Phase 07/09 work and covered by `tests/unit/desktop-cli-runtime.test.ts`, `desktop-host.test.ts`, `backup.test.ts`, `desktop-daemon-events.test.ts`, the BDD `@desktop-cli-runtime` suite and a `compatible: false` parity test-double).

`openspec/specs/desktop-cli-runtime/spec.md` already encodes three baseline requirements (exclusive/recoverable daemon lifecycle, semantic routes, SQLite-consistent backup). Phase 11 of the implementation roadmap still lists deliverables that are not yet exposed as a networked control plane: a **server list**, **health/events/shutdown routes** (today only `/local/editor` exists; health/events/shutdown are in-memory `GraphDaemon` methods), a working **CLI client** (`apps/cli` is a stub with no `package.json`/entry point/HTTP client/tests), and an **end-to-end backup-restore** path from the daemon down to the CLI. This change formalizes Phase 11 by adding those missing surfaces through the same semantic-authority boundary, and records the non-executable upstream daemon-parity boundary honestly.

## What Changes

- Add a **server list** surface so a client can enumerate the bounded graph-bound daemons a local runtime owns.
- Expose **health**, **events** and **shutdown** as part of the local control routes (in addition to the existing `/local/editor` invoke route), each behind the same bearer-authenticated transport, rejecting raw graph datom mutations as today.
- Complete the **CLI client** in `apps/cli`: a real package/entry point that talks to the daemon's semantic/control routes (invoke, health, shutdown, backup), with tests; it SHALL NOT route raw writes or receive a raw database handle.
- Add an **end-to-end backup/restore** path: a daemon-served backup that a CLI client can restore, keeping the SQLite-consistent snapshot guarantee.
- Keep the core daemon/lock/backup/event behavior and all existing green tests unchanged; verify route and CLI additions do not open a raw-write or raw-handle surface.
- Record the Phase 11 parity boundary: the local desktop/CLI control plane has **no canonical upstream counterpart** (a one-writer daemon, authenticated graph-bound routes, `render-delta` delivery and SQLite-consistent backup are local transport/runtime concepts — already documented as a non-equivalence boundary in `docs/source-map.md`). The parity fixture (`tests/parity/desktop-cli-runtime.test.ts`) remains `compatible: false` (`evidence: test-double`) and is retained unrelabelled.

## Capabilities

### New Capabilities

None. The added surfaces extend the existing `desktop-cli-runtime` capability and are added as new requirements on its spec.

### Modified Capabilities

- `desktop-cli-runtime`: add requirements for (1) a server-list surface, (2) health/events/shutdown control routes, (3) a CLI client that talks only to semantic/control routes, and (4) an end-to-end backup/restore path. The three existing requirements (exclusive/recoverable lifecycle, semantic routes, SQLite-consistent backup) stay unchanged.

## Impact

- **Code**: `packages/desktop-cli-runtime` (route/registry extensions for server list, health, events, shutdown, restore), `apps/cli` (a real CLI package/entry + HTTP client + tests), `packages/domain`/`graph-db` only if an additional port or snapshot helper is required for the CLI restore path, plus `tests/**` and the two control docs in `PROCESS_CONTROL_SCOPE`.
- **Compatibility level**: local runtime control plane (documented non-equivalence). All routes stay behind the bearer-authenticated transport and delegate to the authoritative graph-worker port; no raw graph/sqlite surface.
- **Persistence/protocol**: none. No schema, migration, RPC or sync-protocol change; no rollback impact.
- **Upstream evidence**: pinned baseline `be800f171172c259d4dd942346e4d247a0783738`; no runnable upstream daemon/CLI adapter exists, so parity stays `compatible: false` (`evidence: test-double`) and is never relabelled as upstream execution.
- **Testing**: BDD `@desktop-cli-runtime` scenarios for the new routes/CLI/restore path, unit tests for server list, health/events/shutdown routes, the CLI client and end-to-end restore, and a property/invariant check that the CLI and routes never open a raw database handle. Existing tests stay green.

## Migration / Rollback

No migration. Additive API surface with no durable-schema change; rollback is a code revert with no user-graph impact. Runtime state (locks, server list) is disposable and stale-lock recovery already covers crashes.