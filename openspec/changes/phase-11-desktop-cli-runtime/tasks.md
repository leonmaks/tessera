## 1. Fail-first contract for server list, control routes and CLI

- [x] 1.1 Add BDD scenarios (tag `@desktop-cli-runtime` and `@phase-11`) for the server-list surface, health/events/shutdown control routes, the CLI client's semantic-only surface, and the end-to-end backup/restore path. Verify with `pnpm exec openspec validate phase-11-desktop-cli-runtime --strict` and the BDD run for those scenarios (expected red before implementation; green after).<br>
- [x] 1.2 Add failing unit tests in `tests/unit/desktop-route-surface.test.ts` (or extend `tests/unit/desktop-cli-runtime.test.ts`) asserting the server list, health/events/shutdown routes, the CLI client (`apps/cli`) and the end-to-end restore path exist, and that none of the new surfaces exposes a raw graph/sqlite write or raw handle. Verify with `pnpm test -- tests/unit/desktop-route-surface.test.ts tests/unit/desktop-cli-runtime.test.ts tests/unit/backup.test.ts` (red before implementation, green after).<br>

## 2. Implement server list and control routes

- [x] 2.1 Extend the runtime so it exposes a bounded server list and health/events/shutdown on the authenticated transport, alongside the existing semantic invoke; reject raw graph datom mutations and keep the raw-handle-free invariant. Verify with `pnpm typecheck`, `pnpm check:boundaries`, and `pnpm test -- tests/unit/desktop-route-surface.test.ts tests/unit/desktop-cli-runtime.test.ts` (now green).

## 3. Implement the CLI client and backup/restore path

- [x] 3.1 Turn `apps/cli` into a real package/entry that talks only to semantic and control routes (invoke, health, shutdown, backup), and add the end-to-end backup/restore path with tests. Verify with `pnpm typecheck`, `pnpm check:boundaries`, and `pnpm test -- tests/unit/desktop-route-surface.test.ts tests/unit/backup.test.ts` (now green).

## 4. Invariant and boundary property coverage

- [ ] 4.1 Add a fast-check property asserting the CLI client and the new control routes never cause graph mutation or expose a raw database handle across arbitrary client/route call sequences. Verify with `pnpm test -- tests/property/desktop-route-safety.test.ts` and `pnpm check:boundaries`.

## 5. Parity and non-executable upstream boundary

- [ ] 5.1 Confirm `tests/parity/desktop-cli-runtime.test.ts` still passes and reports `compatible: false` (`evidence: test-double`); do not weaken it. Record the Phase 11 desktop/CLI control-plane exit as non-executable (no runnable pinned-upstream daemon/CLI adapter) in `docs/source-map.md` alongside the existing environment blockers. Verify with `pnpm test -- tests/parity/desktop-cli-runtime.test.ts` and `pnpm check:phase-gate`.

## 6. Full qualification

- [ ] 6.1 Run the scoped verify chain and confirm the new delta spec is still valid. Verify with `pnpm test:bdd -- --tags @desktop-cli-runtime`, `pnpm test -- tests/unit/desktop-route-surface.test.ts tests/unit/desktop-cli-runtime.test.ts tests/unit/backup.test.ts tests/property/desktop-route-safety.test.ts`, `pnpm check:boundaries`, `pnpm check:specs`, `pnpm check:phase-gate`, and `pnpm exec openspec validate phase-11-desktop-cli-runtime --strict`. Update the verification ledger with the Phase 11 evidence and, if exit criteria pass, close the task checkoffs.