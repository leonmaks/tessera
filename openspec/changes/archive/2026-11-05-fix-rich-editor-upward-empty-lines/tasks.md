# Tasks

## 1. Planning and independent PRE
- [x] 1.1 Freeze exact sources/inherited baseline and SDD+BDD+TDD; validate `pnpm exec openspec validate fix-rich-editor-upward-empty-lines --strict` and `pnpm check:phase-gate`.
- [x] 1.2 Initial PRE passed; fresh repair PRE R2 for observed start-selection publication, immutable BEFORE fingerprints and actual `pnpm phase:pre` before companion production changes.

## 2. Tests first and bounded repair
- [x] 2.1 Permanent BDD/fixtures, semantic guard/registration RED, permanent selection-companion lifecycle RED and native-arrow RED: `pnpm test packages/editor-ui/src/rich-vertical-navigation.test.ts --maxWorkers=1`; `pnpm test:e2e tests/e2e/rich-vertical-navigation.spec.ts --workers=1 --retries=0`.
- [x] 2.2 Implement only native DOM-event extension and registration; GREEN `pnpm test packages/editor-ui/src/rich-vertical-navigation.test.ts --maxWorkers=1` with200fixed-seed properties and `pnpm typecheck`.

## 3. Actual behavior and compatibility
- [x] 3.1 Browser/caret/typing/snapshot and executable BDD: `pnpm test:e2e tests/e2e/rich-vertical-navigation.spec.ts --workers=1 --retries=0`; `pnpm test:bdd --tags @rich-vertical-navigation`; global BDD dryrun.
- [x] 3.2 Pinned native graph and actual browser navigation invariants: `pnpm test tests/parity/rich-vertical-navigation-invariants.test.ts --maxWorkers=1`; immutable adapter and own multiline corpus, no native keyboard equivalence claim.
- [x] 3.3 Built isolated Electron/restart and actual user-block read-only inspection: `pnpm build:desktop`; `pnpm test:desktop tests/desktop/rich-vertical-navigation.spec.ts tests/desktop/rich-typography.spec.ts --workers=1 --retries=0`; own actual-user-probe on final build, then normal-profile reopening.

## 4. Acceptance and ordered completion
- [x] 4.1 Existing menu/section/article/typography regressions: `pnpm test:e2e tests/e2e/editor-menu.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/rich-article-paste.spec.ts tests/e2e/rich-typography.spec.ts --workers=1 --retries=0`; `pnpm test:parity`; exclusive exact `pnpm verify`; strict-all; preserve failures.
- [x] 4.2 Implementation Verify with honest pending lifecycle tasks, fresh read-only POST and actual `pnpm phase:post`; archive enable only after PASS.
- [x] 4.3 Reviewed sole-delta main sync, `pnpm exec openspec validate --all --strict`, actual `pnpm phase:post` again, checked non-overwriting archive; only then mark checkbox; relocation/final-source integrity, distinct fresh read-only archive check, `pnpm check:phase-gate` HANDOFF_REQUIRED bothflagsfalse. No next phase.
