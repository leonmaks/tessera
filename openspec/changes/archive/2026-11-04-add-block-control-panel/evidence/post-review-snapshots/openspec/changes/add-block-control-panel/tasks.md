## 1. Planning and defenses
- [x] 1.1 Validate plans and explicit cross-phase read-only metadata scope using `pnpm exec openspec validate add-block-control-panel --strict`, obtain fresh PRE and `pnpm phase:pre` PASS.
## 2. Authoritative metadata
- [x] 2.1 Add metadata BDD and smallest failing persisted/replay/no-write/formatter/schema contracts; record RED with `pnpm test tests/unit/block-control-panel.test.tsx` before production.
- [x] 2.2 Implement shared read-only timestamp projection, optional validated block fields and worker assembly; verify GREEN with `pnpm test tests/unit/block-control-panel.test.tsx` plus existing graph/browser adapter/runtime/client contracts.
## 3. Journal footer
- [x] 3.1 Add footer BDD and failing real-editor layout/metadata/height/descendant regression with `pnpm test:e2e tests/e2e/basic-journal-blocks.spec.ts --grep 'block control panel' --retries=0` before UI production.
- [x] 3.2 Render20px footer, format real dates and relocate marker; update only superseded hierarchy assertions; verify focused GREEN and screenshots with the same browser command.
## 4. Integration
- [ ] 4.1 Pass `pnpm test:e2e tests/e2e/editor-menu.spec.ts tests/e2e/basic-journal-blocks.spec.ts tests/e2e/journal-height-modes.spec.ts tests/e2e/browser-worker.spec.ts --retries=0`, `pnpm test:bdd --tags @block-control-panel`, `pnpm verify`, `pnpm test:parity`, `pnpm exec openspec validate --all --strict`, `pnpm build:desktop`; write OpenSpec Verify and obtain fresh POST plus `pnpm phase:post` PASS. Preserve honest parity/environment qualifications; no archive or next phase.
