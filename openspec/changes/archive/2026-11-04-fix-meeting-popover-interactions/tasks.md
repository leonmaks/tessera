## 1. Plan and gate
- [x] 1.1 Freeze scope/SDD/BDD/TDD and inherited state; `pnpm exec openspec validate fix-meeting-popover-interactions --strict`, fresh PRE and actual `pnpm phase:pre` PASS.
## 2. Regression-first implementation
- [x] 2.1 Add MP01–MP04 BDD and smallest SSR/browser failing fixtures before production; capture RED using `pnpm test tests/unit/meeting-popover-interactions.test.tsx` and `pnpm test:e2e tests/e2e/meeting-popover-interactions.spec.ts --retries=0 --max-failures=1`.
- [x] 2.2 Implement perimeter drag, retained non-saving Close, compact footer, upward duration overlay and visibility-aware hour cursor; pass `pnpm test tests/unit/meeting-popover-interactions.test.tsx` and `pnpm test:e2e tests/e2e/meeting-popover-interactions.spec.ts --retries=0` plus `pnpm typecheck`.
## 3. Integration and completion
- [x] 3.1 Pass `pnpm test:e2e tests/e2e/meeting-time-picker.spec.ts tests/e2e/meeting-time-range.spec.ts tests/e2e/journal-block-types.spec.ts tests/e2e/time-input-24.spec.ts --retries=0`, isolated active-config Cucumber BDD command recorded in evidence, `pnpm verify`, `pnpm test:parity`, `pnpm exec openspec validate --all --strict`, `pnpm build:desktop`; inspect final built offline desktop/geometry screenshots.
- [x] 3.2 Complete OpenSpec Verify, fresh POST, actual `pnpm phase:post`, safe normal-app refresh preserving the approved exact raw draft, and `pnpm check:phase-gate`; keep archive/next phase disabled.
