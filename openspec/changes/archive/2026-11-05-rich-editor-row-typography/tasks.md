# Tasks

## 1. Planning and fresh PRE

- [x] 1.1 Freeze exact scope/inherited/source hashes and final SDD+BDD+TDD; validate via `pnpm exec openspec validate rich-editor-row-typography --strict` and `pnpm check:phase-gate`.
- [x] 1.2 Obtain fresh read-only PRE covering D3 additive codec, D4 guard construction, D6 native-caret proof and separate handoff; record immutable review then actual `pnpm phase:pre` before production.

## 2. Strict typography and commands, tests first

- [x] 2.1 Add executable BDD/fixtures and semantic RED codec/real-PM command/property cases; run `pnpm test tests/unit/rich-typography-codec.test.ts packages/editor-ui/src/rich-typography.test.ts tests/property/rich-typography.test.ts --maxWorkers=1` before relevant production.
- [x] 2.2 Implement only D3 schema/types/HTML font override projection with heading level contract unchanged; GREEN `pnpm test tests/unit/rich-typography-codec.test.ts tests/unit/rich-document-schema.test.ts tests/unit/rich-roundtrip.test.ts tests/unit/rich-export.test.ts --maxWorkers=1`.
- [x] 2.3 Implement safe read/edit row style, canonical font marks, row typography command and mapped generic intent; strengthen actual-mark coverage construction as D4. Verify `pnpm test packages/editor-ui/src/rich-typography.test.ts tests/property/rich-typography.test.ts tests/unit/rich-typography-render.test.tsx tests/unit/rich-editor-mark-coverage.test.ts --maxWorkers=1` and `pnpm typecheck`.

## 3. Visible fields and native caret, tests first

- [x] 3.1 Add actual browser RED for missing fields and native17→24px caret with synthetic copy of target shape; run `pnpm test:e2e tests/e2e/rich-typography.spec.ts --workers=1 --retries=0` before UI/CSS repair. No user-profile mutation.
- [x] 3.2 Add font/size fields to existing toolbar with effective/mixed sync, numeric Enter/Escape/blur, valid guards/selection/ACK and narrow layout; GREEN `pnpm test:e2e tests/e2e/rich-typography.spec.ts --workers=1 --retries=0`.
- [x] 3.3 Apply bounded separator display fix, retain spacing/DOM/document and actual keyboard/pointer typing; verify pixel/DOM regression with the same `pnpm test:e2e tests/e2e/rich-typography.spec.ts --workers=1 --retries=0`, plus actual trace/screenshot inspection.

## 4. Semantic persistence and compatibility

- [x] 4.1 Add real SQLite semantic-save/no-op/undo/publication/failure/stale tests before acceptance; run `pnpm test tests/contracts/rich-typography.test.ts tests/parity/rich-typography-invariants.test.ts --maxWorkers=1`. Existing native adapter immutable; no fake native typography parity.
- [x] 4.2 Run actual BDD RTY01…12: `pnpm test:bdd --tags @rich-editor-row-typography`; no empty Given/When, zero tests, skipped or duplicate-step ambiguity accepted.
- [x] 4.3 Verify isolated built Electron typography keyboard/restart/caret scenario: `pnpm build:desktop` then `pnpm test:desktop tests/desktop/rich-typography.spec.ts --workers=1 --retries=0`; no normal user app restart.
- [x] 4.4 Existing regressions: `pnpm test:e2e tests/e2e/editor-menu.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/rich-article-paste.spec.ts --workers=1 --retries=0`; `pnpm test:parity`; exact exclusive `pnpm verify`. Keep failed evidence, no expectation/seed/deadline relaxation.

## 5. Independent completion and archive

- [x] 5.1 Implementation Verify, strict all validation and fresh read-only POST with full source/evidence fingerprints; actual `pnpm phase:post` only after report. Record truthful remaining lifecycle tasks, not premature completion.
- [x] 5.2 Verified main-spec sync, strict validation and actual machine POST again; checked non-overwriting archive; only then complete this checkbox. Fresh read-only archive check with original base/inherited/final-source and snapshot relocation hashes; `pnpm check:phase-gate` with HANDOFF_REQUIRED and both flagsfalse, no next phase.
