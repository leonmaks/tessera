## 1. Planning and preservation
- [x] 1.1 Preserve normal-window note/draft state without restart; freeze inherited overlay and approved mutable baselines; validate SDD/BDD/TDD with pnpm exec openspec validate --all --strict, obtain fresh PRE PASS and run pnpm phase:pre.
- [x] 1.2 Preserve original PRE521 and source checkpoint; extend explicit Phase02/03 scope for the rich-code reference invariant; fresh independent PRE PASS and pnpm phase:pre before outliner edits.
## 2. Regression-first implementation
- [x] 2.1 Add RP01-RP06 article fixture/BDD and minimal failing unit/property/browser tests; record node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/rich-article.test.ts tests/property/rich-article.test.ts --maxWorkers=1 and pnpm test:e2e tests/e2e/rich-article-paste.spec.ts --workers=1 --retries=0 RED.
- [x] 2.2 Add dependencies, canonical table/link/code support and bidirectional adapters; implement safe HTML/GFM/literal clipboard slice and local paste undo; pass focused command from2.1 plus pnpm typecheck.
- [x] 2.3 Implement shared reading/editing article rendering/styles and link policy; pass pnpm test:e2e tests/e2e/rich-article-paste.spec.ts --workers=1 --retries=0 including save/reload/rejection/retry/layout.
- [x] 2.4 Record node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/rich-article-reference.test.ts --maxWorkers=1 RED, repair document-aware semantic reference projection and pass focused reference/outliner tests without changing legacy behavior.
## 3. Integration and closure
- [x] 3.1 Pass pnpm verify, pnpm test:parity, pnpm exec openspec validate --all --strict, affected rich/block/menu/navigation/browser-worker UI and isolated real article BDD; pnpm build:desktop and actual isolated offline desktop visual/restart smoke; preserve inherited hashes and normal drafts.
- [x] 3.2 Run OpenSpec Verify, fresh independent POST PASS, pnpm phase:post and final pnpm check:phase-gate; close tasks with reviewed admin snapshots; no commit/archive/next phase or normal app restart.
