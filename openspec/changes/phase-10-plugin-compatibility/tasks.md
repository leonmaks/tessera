## 1. Fail-first contract for App facade and UI slots

- [x] 1.1 Add BDD scenarios (tag `@plugins` and `@phase-10`) for the App facade (graph-level query served from the authoritative graph, committed-change reaction with one operationId, no raw database handle) and for UI slots (named mount, deterministic duplicate-mount rejection, unmount releases the listener, render from immutable snapshot only). Verify with `pnpm exec openspec validate phase-10-plugin-compatibility --strict` and the BDD run for the new scenarios (expected red before implementation; green after).<br>Five fail-first scenarios added to `tests/bdd/features/plugins.feature` under the existing `@phase-10 @plugins` tags (App query, App committed-operation reaction, single UI-slot mount, deterministic duplicate-mount rejection, unmount/release), with matching steps in `tests/bdd/steps/plugins.steps.ts` that cast to the required `App`/`ui` surfaces. `pnpm exec openspec validate phase-10-plugin-compatibility --strict` is Valid; `pnpm typecheck` is clean; the BDD run is red as intended before implementation (8 scenarios: 3 existing pass, 5 new fail on `App`/`ui` not yet existing — `fail-first: App facade must exist` / `fail-first: UI-slot registry must exist`), and the 3 pre-existing scenarios stay green.
- [x] 1.2 Add failing unit tests in `tests/unit/plugin-host.test.ts` (or a new `tests/unit/plugin-app-slots.test.ts`) asserting `PluginApp` (q/customQuery/datascriptQuery/onStateChanged) and the UI-slot registry (`ui.mount`/`ui.unmount`, `UiSlotCollisionError` on duplicate) surfaces exist and that neither exposes a raw database handle or raw graph write. Verify with `pnpm test -- tests/unit/plugin-app-slots.test.ts tests/unit/plugin-host.test.ts` (red before implementation, green after).<br>New `tests/unit/plugin-app-slots.test.ts` asserts the required surfaces exist (fail-first red) and that App/UI slots expose no raw graph/sqlite write (`not graphDb`, `not transact` — that invariant test is green now and must remain so). Before implementation the file reports 2 failed (App undefined, ui undefined) and 1 passed (raw-write invariant); existing `tests/unit/plugin-host.test.ts` unaffected and `pnpm typecheck` clean.

## 2. Implement App facade

- [ ] 2.1 Add `PluginApp` and related types to `packages/plugin-sdk` and wire `app` into `TesseraPluginFacade`; `createPluginHost` returns an App facade that delegates reads to the injected capability query ports and reactions to the committed-change stream, with no new write surface. Verify with `pnpm typecheck` and `pnpm test -- tests/unit/plugin-app-slots.test.ts` (now green).

## 3. Implement UI slots as a separate host concern

- [ ] 3.1 Add a bounded UI-slot registry to `packages/plugin-host`: `Map<slotName, component>`, deterministic `UiSlotCollisionError` on duplicate mount, `ui.unmount` removing the component and releasing its listener, render fed only from immutable worker snapshot/delta payloads. `connectPluginHostToWorker` binds each mount to the worker delta stream without exposing a database handle. Verify with `pnpm typecheck`, `pnpm check:boundaries`, and `pnpm test -- tests/unit/plugin-app-slots.test.ts tests/unit/plugin-host.test.ts`.

## 4. Invariant and boundary property coverage

- [ ] 4.1 Add a fast-check property asserting that App reads and UI-slot mounts never cause graph mutation or expose a raw database handle across arbitrary plugin read/mount/unmount sequences. Verify with `pnpm test -- tests/property/plugin-safety.test.ts tests/unit/plugin-app-slots.test.ts` and `pnpm check:boundaries`.

## 5. Parity and non-executable upstream boundary

- [ ] 5.1 Confirm `tests/parity/plugins.test.ts` still passes and reports `compatible: false` (`evidence: test-double`); do not weaken it. Record the Phase 10 `compatibility test plugin` roadmap exit as non-executable (no runnable pinned-upstream plugin adapter) in `docs/source-map.md` alongside the existing environment blockers. Verify with `pnpm test:parity -- tests/parity/plugins.test.ts` and `pnpm check:phase-gate`.

## 6. Full qualification

- [ ] 6.1 Run the scoped verify chain and confirm the new delta spec is still valid. Verify with `pnpm test:bdd -- --tags @plugins`, `pnpm test -- tests/unit/plugin-app-slots.test.ts tests/unit/plugin-host.test.ts tests/property/plugin-safety.test.ts`, `pnpm check:boundaries`, `pnpm check:specs`, `pnpm check:phase-gate`, and `pnpm exec openspec validate phase-10-plugin-compatibility --strict`. Update the verification ledger with the Phase 10 evidence and, if exit criteria pass, close the task checkoffs.