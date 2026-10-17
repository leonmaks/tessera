# Tasks

## 1. Planning and fresh handoff

- [x] 1.1 Freeze Unit Card, current source/control and carried dependencies; validate planning and get fresh read-only handoff/PRE, then `pnpm phase:pre` PASS. Verify `pnpm exec openspec validate refine-basic-editing-blocks --strict` and preservation manifest.

## 2. Behavioral tests and implementation

- [x] 2.1 Add BDD and smallest failing state/geometry and SSR tests before production; record genuine RED with `pnpm test -- tests/unit/basic-block-presentation.test.ts tests/unit/basic-block-view.test.tsx`.
- [x] 2.2 Implement pure view state, bounded scale-aware sizing and native descendant control; make the same focused unit/property/SSR command PASS.
- [x] 2.3 Add failing real journal browser cases, then opt the day block list into the renderer with bottom-edge resize, underlines, guides and accessible selection. Verify `pnpm test:e2e -- tests/e2e/basic-journal-blocks.spec.ts --retries=0`.
- [x] 2.4 Verify canonical editing and save/reload invariants, chosen-height restoration, pointer cancellation and narrow/zoom layout in the same browser suite; verify `pnpm test:bdd -- --tags @basic-journal-blocks`.
- [x] 2.5 Obtain fresh R1 scope-repair PRE and `pnpm phase:pre` PASS before editing the existing day layout test. Capture its unmodified genuine RED, preserve both original gutter assertions on ordinary pages, keep journal heading cases unchanged, then verify `pnpm test:e2e tests/e2e/day-page-layout.spec.ts tests/e2e/basic-journal-blocks.spec.ts --retries=0` and the explicit 8167-file preservation plus original-file exception.

## 3. Integration and closure

- [x] 3.1 Preserve ordinary pages/event fields and all carried work; run `pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/directional-arrow-icons.spec.ts tests/e2e/journal-feed-layout.spec.ts tests/e2e/block-structure-keys.spec.ts tests/e2e/editor-menu.spec.ts tests/e2e/browser-worker.spec.ts tests/e2e/day-page-layout.spec.ts --retries=0` (the R1 layout check may run as a separate sequential batch), `pnpm test:parity`, and `pnpm verify`.
- [x] 3.2 Build current desktop and verify the requested date against the real owner without raw writes; record an actual Electron interaction check after `pnpm build:desktop` and `pnpm test:desktop -- tests/desktop/project-journals.spec.ts --retries=0`.
- [ ] 3.3 Perform OpenSpec Verify and fresh read-only POST over frozen current evidence; require `pnpm phase:post` PASS and strict all-spec validation. Sync/archive only if commit-related archive preconditions are met; otherwise leave reviewed implementation ready for the user's next checkpoint with honest status. Verify `pnpm exec openspec validate --all --strict` and `pnpm check:phase-gate`.





