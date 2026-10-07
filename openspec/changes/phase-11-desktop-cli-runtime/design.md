## Context

The graph worker remains the only graph authority. Phase 09 carried forward the core desktop/CLI runtime: an exclusive/recoverable graph daemon, a semantic invoke route, event delivery and a SQLite-consistent backup. Phase 11 adds the missing networked control-plane surfaces and a real CLI client, all behind the same semantic-authority boundary.

## Goals / Non-Goals

**Goals:** a bounded server list; health/events/shutdown control routes on the authenticated transport; a CLI client that talks only to semantic/control routes; and an end-to-end backup/restore path.

**Non-Goals:** remote sync, raw SQL APIs, Electron process wiring, or any route/client that owns graph state or receives a raw database handle.

## Decisions

- **Server list**: the runtime registry keeps the set of owned graphs and exposes a read-only `list()` that returns owner identities, never a mutation or handle capability.
- **Routes**: the bearer-authenticated transport is extended beyond `/local/editor` with `/health`, `/events`, `/shutdown` (and keeps `/local/editor` for semantic invoke). Every route rejects `raw.datom` mutations; events are delivered as revision-aware `render-delta` notifications after a committed invoke outcome, with handler errors isolated.
- **CLI client**: `apps/cli` becomes a real package/entry that constructs an HTTP client bound to the daemon's endpoint/token, exposing only semantic and control operations (`invoke`, `health`, `shutdown`, `backup`). It never constructs a raw graph handle.
- **Backup/restore**: backup delegates to the injected snapshot port (`createBackupAdapter`, VACUUM INTO + copy restore) rather than copying live files; restore is surfaced on the daemon and reachable by the CLI.
- **Ownership**: shutdown releases the graph lock and removes the daemon from the server list; stale locks are recoverable as today.

## Risks / Trade-offs

- [A process dies between checks] → lock acquisition is conditional and health is rechecked before ownership replacement (existing behavior preserved).
- [Route surface grows] → every route is bearer-authenticated and schema-validated; an unauthenticated route returns 403 (existing behavior), so no raw surface is exposed.

## Migration Plan

No graph schema migration; runtime state (server list, lock) is disposable and stale locks are recoverable.