# Design

## Context

`createRemoteApi` (`packages/remote-api`, transport-neutral) already implements the fail-closed semantic gate: raw-datom denial (`raw.*`), `graph:read`/`graph:write` scope checks, per-operation zod schemas, size limits (`maxBytes`), an `authz` hook, `requireE2EE`/`verifiedKeys` fail-closed, bounded `observe` observability, and delegation to an injected `dispatch(operation, payload)` — the only path to graph authority. It is green and covered (BDD `@remote-api` 6/18, unit 7, property 1, parity `compatible: false` test-double).

What remains for the Phase 13 roadmap exit ("OpenAPI/contract tests" over `/api/v1`) is the **versioned HTTP packaging layer**. There is no HTTP server today; `createRemoteApi` is called directly.

## Goals / Non-Goals

**Goals:**
- A `node:http` transport exposing `POST /api/v1/graph` that decodes JSON, enforces a body size limit, maps `createRemoteApi.invoke` failures to documented HTTP statuses, and strictly delegates to the semantic gate.
- A served, machine-readable OpenAPI document (`GET /api/v1/openapi.json`) that pins the semantic paths and does not advertise any raw datom write path.
- OpenAPI/contract tests and HTTP security-failure tests (raw denial, oversized 413, unauthorized/malformed fail-closed before graph authority).

**Non-Goals:**
- Changing the transport-neutral `createRemoteApi` semantic contract.
- TLS/HTTPS, key distribution, or real cryptography — E2EE stays a fail-closed gate (`requireE2EE`/`verifiedKeys`) and is covered at the transport-neutral layer.
- A generic web framework or dependency (corporate-proxy constraint forbids new packages); the transport uses the standard-library `node:http` only.

## Decisions

- **Transport**: `createRemoteApiServer(dispatch, options?)` in new `packages/remote-api/src/http.ts` builds a `node:http` server (mirroring the established `editor-host.ts` pattern) bound to a chosen port. `POST /api/v1/graph` bodies are streamed with a byte cap (default 65536, overridable) and parsed as JSON; requests failing decode or exceeding the cap are rejected with `413`/`400` before any dispatch. Every semantic invocation goes through `createRemoteApi.invoke`, so the transport exposes no raw datom path.
- **Error mapping**: translate `createRemoteApi.invoke` failures to stable statuses — `RAW_MUTATION_FORBIDDEN`/`FORBIDDEN`/`E2EE_FAIL_CLOSED`/`UNKNOWN_OPERATION`/`INVALID_PAYLOAD` → `400`; `PAYLOAD_TOO_LARGE` → `413`; successful semantic results → `200`. No internal/secret detail is echoed to the caller. All responses disable caching.
- **OpenAPI**: `packages/remote-api/src/openapi.ts` exports a static `remoteSemanticOpenApi` document for `POST /api/v1/graph` (request `{ operation, payload, scopes }` per `ApiRequest`, the documented error responses, no raw-datom operation) plus a `remoteSemanticOpenApi`-driven response for `GET /api/v1/openapi.json`. Contract tests assert the document lists the versioned route, the `ApiRequest` schema, the error statuses, and contains **no** `raw.` operation path.
- **Authority**: the transport never constructs a graph write and never touches `graph-db`; `dispatch` remains the sole delegation path. The `raw.*` guard and scope enforcement are already inside `createRemoteApi`; the HTTP layer must not weaken them.
- **Parity**: upstream has no remote semantic HTTP API analogue (recorded in `docs/source-map.md`); `tests/parity/remote-api.test.ts` retains `compatible: false` (`evidence: test-double`). No upstream-execution claim is fabricated.

## Risks / Trade-offs

- [Route/status contract drift] → pinned by OpenAPI/contract tests that assert both the served document and the observed HTTP behavior against it.
- [Body-size bypass via chunked/giant request] → byte-accumulation cap rejects before parse; test asserts oversized bodies are `413` and never reach dispatch.
- [Silently treating the missing transport as non-delivered] → explicitly out of scope for a `skip_specs` archive; this change implements and contracts the transport to honestly close the Phase 13 exit.

## Migration Plan

No graph schema migration. The HTTP transport is additive and stateless; a server's port/openapi doc are reconstructed on start; no durable protocol change.