# Tasks

## 1. Planning and regression evidence
- [x] 1.1 Freeze operator decision, exact inherited/source fingerprints, SDD+BDD+TDD and validate: pnpm exec openspec validate enable-saved-nested-sections --strict; pnpm check:phase-gate.
- [x] 1.2 Permanent regression RED: pnpm test tests/unit/rich-nested-document.test.ts packages/editor-ui/src/rich-nested-sections.test.ts --maxWorkers=1; pnpm test:e2e tests/e2e/rich-nested-sections.spec.ts --grep depth3 --max-failures=1 --workers=1 --retries=0; fresh read-only PRE and actual pnpm phase:pre before production.

- [x] 1.3 Preserve acceptance failure/RCA and existing PRE bytes; fresh repair PRE and actual pnpm phase:pre before CSS first-service-IMG correction; pnpm test:e2e tests/e2e/rich-nested-sections.spec.ts --grep "leading|trailing|4 blank" --workers=1 --retries=0 --output=test-results/nested-repair.

## 2. Safe nested editing
- [x] 2.1 Add strict recursive canonical details validation and admit only safe nested saved sections and editor body schema; GREEN pnpm test tests/unit/rich-nested-document.test.ts packages/editor-ui/src/rich-nested-sections.test.ts packages/editor-ui/src/rich-section-extension.test.ts --maxWorkers=1; pnpm typecheck.
- [x] 2.2 Real arrows/painted cursor/effective typography/dependent disclosure/independent style/save/reload/undo: pnpm test:e2e tests/e2e/rich-nested-sections.spec.ts --workers=1 --retries=0; pnpm test:bdd --tags @rich-nested-sections.
- [x] 2.3 Electron built nested title/body and restart: pnpm build:desktop; pnpm test:desktop tests/desktop/rich-nested-sections.spec.ts --workers=1 --retries=0. Normal user graph untouched.

## 3. Compatibility and acceptance
- [x] 3.1 Genuine pinned native graph/candidate nested navigation parity: pnpm test tests/parity/rich-nested-sections.test.ts --maxWorkers=1; pnpm test:parity.
- [x] 3.2 Existing navigation/section/typography UI and full BDD dryrun: pnpm test:e2e tests/e2e/rich-vertical-navigation.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/rich-typography.spec.ts --workers=1 --retries=0; pnpm test:bdd --dry-run; exclusive pnpm verify; strict all.

## 4. Ordered completion
- [x] 4.1 Implementation-only OpenSpec Verify with pending lifecycle honestly stated; fresh read-only POST, actual pnpm phase:post PASS before archive enable.
- [x] 4.2 Sync sole MODIFIED+ADDED editor-ui delta with reviewed untouched requirements, strict all and actual pnpm phase:post again; checked non-overwrite archive, mark only after actual move; exact report/manifest relocation integrity, fresh read-only archive check, pnpm check:phase-gate HANDOFF_REQUIRED bothfalse. No next phase.
