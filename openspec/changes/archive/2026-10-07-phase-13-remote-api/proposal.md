# Proposal: phase-13-remote-api

## Why

Phase 13 (Remote semantic API and hardening) of `docs/IMPLEMENTATION-ROADMAP.md` delivers a versioned, fail-closed HTTP semantic API. The transport-neutral core of that surface already exists and is green: `packages/remote-api` (`createRemoteApi`) was implemented and qualified through the `complete-roadmap-features` carrier (tasks 8.3/8.4/8.5, tagged `@phase-13`) and covers raw-datom denial, per-operation payload schemas, `graph:read`/`graph:write` scope checks, authorization hooks, E2EE fail-closed, bounded observability, size limits and semantic delegation only to the injected graph-worker dispatch port. That core is already covered by BDD `@remote-api` (6 scenarios/18 steps), `tests/unit/remote-api.test.ts` (7), `tests/property/remote-api.test.ts` (1) and a `compatible: false` (`evidence: test-double`) parity fixture.

What is **missing** is the versioned HTTP packaging surface that the Phase 13 roadmap exit explicitly requires: "OpenAPI/contract tests" over a `/api/v1` route. Task 8.4 documented this precisely as the remaining functional boundary ("Versioned HTTP transport (`/api/v1`) with OpenAPI/contract tests is a Phase 13 packaging surface not covered by this task's verify command"). No HTTP transport exists today — `createRemoteApi` is called directly and transport-neutrally; there is no `node:http` server, no `/api/v1` route, and no OpenAPI/contract test. This change ships that HTTP transport, an OpenAPI document, contract and security-failure tests, and closes the Phase 13 roadmap exit honestly.

## What Changes

- Add a versioned HTTP transport for the existing semantic operation gate: a `node:http`/`createServer` server exposing `POST /api/v1/graph` that decodes the request, enforces a body size limit, maps `createRemoteApi.invoke` errors to correct HTTP statuses, and never exposes a raw datom write path.
- Serve a machine-readable OpenAPI document at `GET /api/v1/openapi.json` describing the semantic operation contract, and add contract tests that pin the documented routes, request/response shapes and the absence of any raw mutation endpoint.
- Add BDD and unit security-failure tests for the HTTP layer: raw datom requests over HTTP are rejected, oversized bodies fail closed (413), unauthorized/malformed/unauthenticated requests return the documented error statuses before reaching graph authority.
- No change to the transport-neutral `createRemoteApi` semantic contract; the HTTP layer only delegates to it.

## Capabilities

### Modified Capabilities

- `remote-semantic-api`: ADD the versioned HTTP transport requirement (route + OpenAPI contract + size-limit + fail-closed error mapping). The two existing requirements (scoped/semantic dispatch, limits fail-closed) are unchanged.

## Impact

- **Code**: additive within `packages/remote-api` (new `http.ts` transport + `openapi.ts` document exported from the package) and new tests under `tests/bdd`, `tests/unit`, `tests/contract`. Uses the standard-library `node:http` — no new dependency (consistent with the project's corporate-proxy dependency constraint).
- **Compatibility**: the transport is a Tessera-specific surface; upstream has no analogue remote semantic HTTP API (already recorded non-executable in `docs/source-map.md`). Parity stays `compatible: false` (`evidence: test-double`).
- **Persistence/protocol**: none. No schema, migration or wire-protocol change to the semantic operation gate.
- **Upstream evidence**: pinned baseline `be800f171172c259d4dd942346e4d247a0783738`; no runnable pinned-upstream remote semantic HTTP adapter exists. The existing `tests/parity/remote-api.test.ts` remains `compatible: false` (`evidence: test-double`) and is retained unrelabelled.

## Migration / Rollback

No migration. Additive HTTP layer with no durable-schema change; rollback is a git revert with no user-graph impact.