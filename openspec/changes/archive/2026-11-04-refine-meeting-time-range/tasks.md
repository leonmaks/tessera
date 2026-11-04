## 1. Planning and review
- [x] 1.1 Freeze inherited state, SDD/BDD/TDD and exact scope; validate with `pnpm exec openspec validate refine-meeting-time-range --strict`; obtain fresh PRE and run `pnpm phase:pre`.

## 2. Regression-first helpers and UI
- [x] 2.1 Add MR01–MR07 BDD/browser scenarios and smallest failing range/placement/overnight unit/property tests; capture RED with `pnpm test tests/unit/meeting-range-draft.test.ts tests/unit/popover-position.test.ts tests/property/meeting-range-draft.test.ts tests/unit/journal-block-overnight.test.ts tests/property/journal-block-overnight.test.ts` and `pnpm test:e2e tests/e2e/meeting-time-range.spec.ts --retries=0` before production edits.
- [x] 2.2 Implement duration/placement helpers, typed overnight offsets and atomic semantic persistence, draggable range window, compact labels, quarter-hour options and footer; pass focused tests above plus `pnpm typecheck`, adapt existing tests only for explicit new behaviors, preserve invalid/delayed capture and semantic save contracts.

## 3. Integration and completion
- [x] 3.1 Run `pnpm test:e2e tests/e2e/meeting-time-range.spec.ts tests/e2e/meeting-time-picker.spec.ts tests/e2e/time-input-24.spec.ts tests/e2e/journal-block-types.spec.ts tests/e2e/event-card.spec.ts tests/e2e/project-journals.spec.ts tests/e2e/journal-height-modes.spec.ts --retries=0`, `node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config openspec/changes/refine-meeting-time-range/evidence/bdd-config.mjs`, `pnpm test:parity`, `pnpm verify`, `pnpm exec openspec validate --all --strict`, `pnpm build:desktop`; inspect real built offline desktop screenshots and lazy/no-library bundle evidence.
- [x] 3.2 Complete OpenSpec Verify, fresh POST and actual `pnpm phase:post`; safely refresh the normal journal2026-10-14, record completion and `pnpm check:phase-gate`; leave archive/next phase disabled.
