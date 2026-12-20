## 1. Freeze and test

- [x] 1.1 Review the separate renderer handoff, scenarios and scoped repairs, freeze inherited work and run `openspec validate add-journal-outline-tabs --strict` and `pnpm phase:pre`.
- [x] 1.2 Add executable behavior tests before production, capture RED with `pnpm test tests/unit/journal-outline.test.ts` and `pnpm test:e2e tests/e2e/journal-outline-tabs.spec.ts`.

## 2. Implement and verify

- [x] 2.1 Implement caret, disclosure, context menu, dates and guarded day/block tabs. Migrate superseded placement tests and run `pnpm typecheck` and `pnpm test:e2e tests/e2e/journal-outline-tabs.spec.ts`.
- [x] 2.2 Verify affected suites and snapshots with `pnpm test:parity`, `pnpm verify`, `node openspec/changes/add-journal-outline-tabs/scope.mjs`, and independent `pnpm phase:post` before any archive.

## 3. Restore the journal tabs after restart

- [ ] 3.1 Review the persistence extension and record a fresh PRE PASS. Add executable restart behavior and a failing storage contract before production edits.
- [ ] 3.2 Persist and restore graph-scoped tab identifiers. Test the active day and block, order, closed and missing tabs, and explicit navigation.
- [ ] 3.3 Verify the desktop relaunch, scope, parity, `pnpm verify` and a fresh independent POST.
