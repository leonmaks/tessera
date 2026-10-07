## 1. Handoff checkpoint and PRE qualification

- [x] 1.1 Open Phase 12 as an active carrier in `docs/phase-control/CURRENT_PHASE.md`: `ACTIVE_CHANGE: phase-12-rtc-sync`, `ACTIVE_PHASE: 12`, `PHASE_STATUS: PLANNING`, freeze `BASE_COMMIT` at the current implementation HEAD, and add the change root + sync packages to the control scopes. Verify with `pnpm exec openspec validate phase-12-rtc-sync --strict` and `pnpm check:phase-gate --audit`. Record the handoff decision in `evidence/handoff-pre-decision-2026-10-07.md` and materialize a fresh read-only PRE review (`evidence/pre-implementation-gate.json`, `gateStatus: PASS`) before running `pnpm phase:pre`.
- [x] 1.2 Confirm the `@phase-12`/`@sync` contract is already green with no product change. Verify with `pnpm test:bdd -- --tags @sync` (5 scenarios/17 steps) and `pnpm test -- tests/unit/sync-runtime.test.ts tests/property/sync-convergence.test.ts` (expected green).

## 2. Qualification verification

- [x] 2.1 Run the Phase 12 roadmap exit command and the scoped verification chain, confirming no behavioural gap remains. Verify with `pnpm test:bdd -- --tags @sync`, `pnpm test -- tests/unit/sync-runtime.test.ts tests/property/sync-convergence.test.ts tests/unit/graph-worker.test.ts`, `pnpm check:boundaries`, `pnpm check:specs`, `pnpm check:phase-gate`, `pnpm exec openspec validate phase-12-rtc-sync --strict`, and `pnpm typecheck` (all expected green). If any gap appears, add a fail-first regression and fix it scoped to the sync packages before this task closes.

## 3. Parity and non-executable upstream boundary

- [x] 3.1 Confirm `tests/parity/sync.test.ts` still passes and reports `compatible: false` (`evidence: test-double`); do not weaken it. Reconfirm the Phase 12 sync-parity exit is recorded as non-executable (no runnable pinned-upstream sync adapter) in `docs/source-map.md` alongside the existing environment blockers. Verify with `pnpm test -- tests/parity/sync.test.ts` and `pnpm check:phase-gate`.

## 4. Full qualification and archive

- [x] 4.1 Run the full scoped verify chain, update `docs/VERIFICATION-LEDGER.md` with the Phase 12 qualification evidence, run the POST gate (`pnpm phase:post` after a fresh read-only POST review materializes `evidence/post-implementation-gate.json`), and archive the change. Verify with `pnpm test:bdd -- --tags @sync`, `pnpm test -- tests/unit/sync-runtime.test.ts tests/property/sync-convergence.test.ts tests/parity/sync.test.ts`, `pnpm check:boundaries`, `pnpm check:specs`, `pnpm check:phase-gate`, `pnpm phase:post`, and `pnpm exec openspec validate phase-12-rtc-sync --strict`; then close the task checkoffs and archive.