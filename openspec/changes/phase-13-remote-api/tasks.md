# Tasks

## 1. Handoff checkpoint and PRE qualification

- [x] 1.1 Open Phase 13 as an active carrier in `docs/phase-control/CURRENT_PHASE.md`: `ACTIVE_CHANGE: phase-13-remote-api`, `ACTIVE_PHASE: 13`, `PHASE_STATUS: PLANNING`, freeze `BASE_COMMIT` at the current implementation HEAD, and add the change root + remote-api package to the control scopes. Verify with `pnpm exec openspec validate phase-13-remote-api --strict` and `pnpm check:phase-gate --audit`. Record the handoff decision in `evidence/handoff-pre-decision-2026-10-07.md` and materialize a fresh read-only PRE review (`evidence/pre-implementation-gate.json`, `gateStatus: PASS`) before running `pnpm phase:pre`.

- [x] 1.2 Confirm the `@phase-13`/`@remote-api` transport-neutral contract is already green with no change. Verify with `pnpm test:bdd -- --tags @remote-api` (6 scenarios/18 steps) and `pnpm test -- tests/unit/remote-api.test.ts tests/property/remote-api.test.ts` (expected green). This establishes the baseline the HTTP transport builds on.

## 2. Fail-first HTTP transport contract

- [x] 2.1 Add fail-first BDD scenarios (tagged `@phase-13`/`@remote-api`) in `tests/bdd/features/remote-api.feature` for the versioned HTTP transport: `POST /api/v1/graph` accepts a semantic operation and delegates; a raw mutation over HTTP is rejected before graph authority; an oversized body fails closed (413); a malformed/unauthenticated/unauthorized request fails closed; `GET /api/v1/openapi.json` serves the contract. Add matching steps in `tests/bdd/steps/remote-api.steps.ts` driving a `createRemoteApiServer`. Verify with `pnpm test:bdd -- --tags @remote-api` (new scenarios red until 2.2 lands).

- [x] 2.2 Add failing unit/contract tests in `tests/unit/remote-api-http.test.ts` and `tests/contract/remote-api-openapi.test.ts` that pin: the served OpenAPI document lists `POST /api/v1/graph` and no `raw.` operation; HTTP status mapping (200 success, 400 fail-closed rejects, 413 oversized); and that graph authority dispatch is not reached for any reject path. Verify with `pnpm test -- tests/unit/remote-api-http.test.ts tests/contract/remote-api-openapi.test.ts` (red until 3.1 lands).

## 3. Versioned HTTP transport implementation

- [x] 3.1 Implement `createRemoteApiServer` and the OpenAPI document in `packages/remote-api` (`src/http.ts` + `src/openapi.ts`, exported from the package) over `node:http`, strictly delegating to `createRemoteApi.invoke` and never exposing a raw datom path. Verify with `pnpm test -- tests/unit/remote-api-http.test.ts tests/contract/remote-api-openapi.test.ts`, `pnpm test:bdd -- --tags @remote-api`, and `pnpm check:boundaries` (all green; prior 2.1/2.2 reds flip green).

- [x] 3.2 Add an HTTP security-failure invariant via fast-check (`tests/property/remote-api-http.test.ts`): across arbitrary malformed/raw/oversized semantic HTTP requests, graph-authority dispatch is never reached and the response is never `200`. Verify with `pnpm test -- tests/property/remote-api-http.test.ts`.

## 4. Parity, scope and boundary

- [x] 4.1 Reconfirm `tests/parity/remote-api.test.ts` stays `compatible: false` (`evidence: test-double`) and add an OpenAPI-parity assertion that the served document contains no raw `datom` write path (extends the same `api-reject-raw` fixture). Verify with `pnpm test -- tests/parity/remote-api.test.ts` and `pnpm check:phase-gate`. Reconfirm the Phase 13 non-executable upstream remote-semantic-HTTP exit is recorded in `docs/source-map.md` (no runnable pinned-upstream adapter); retain it unrelabelled.

## 5. Full qualification and archive

- [ ] 5.1 Run the full scoped verify chain, update `docs/VERIFICATION-LEDGER.md` with the Phase 13 qualification evidence (including the new HTTP/OpenAPI/contract/security rows and the still-non-executable upstream exit), run the POST gate (`pnpm phase:post` after a fresh read-only POST review materializes `evidence/post-implementation-gate.json`), and archive the change. Verify with `pnpm test:bdd -- --tags @remote-api`, `pnpm test -- tests/unit/remote-api.test.ts tests/property/remote-api.test.ts tests/parity/remote-api.test.ts tests/unit/remote-api-http.test.ts tests/property/remote-api-http.test.ts tests/contract/remote-api-openapi.test.ts`, `pnpm check:boundaries`, `pnpm check:specs`, `pnpm check:phase-gate`, `pnpm phase:post`, and `pnpm exec openspec validate phase-13-remote-api --strict`; then close the task checkoffs and archive.