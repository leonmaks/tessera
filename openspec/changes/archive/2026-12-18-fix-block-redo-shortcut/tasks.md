# Tasks

## 1. Handoff and regression

- [x] 1.1 Freeze the exact scope and obtain independent PRE. Run `pnpm exec openspec validate fix-block-redo-shortcut --strict`, `node openspec/changes/fix-block-redo-shortcut/scope.mjs` and `pnpm phase:pre`.
- [x] 1.2 Add BDD and prove the keyboard regression fails on the previous build. Run `pnpm test:desktop tests/desktop/block-redo-shortcut.spec.ts` and `pnpm exec vitest run tests/unit/block-actions.test.ts` with the repository Windows shim.

## 2. Implementation and verification

- [x] 2.1 Update page shortcut handling and help. Run the focused desktop regression, block-action tests and `pnpm typecheck`.
- [x] 2.2 Verify the same block in a 760 × 190 Tessera window before redo, after redo, and after full restart. Run `pnpm test:parity` and `pnpm verify`. Review OpenSpec coverage and run `pnpm check:phase-gate` and `pnpm phase:post` with independent evidence.
