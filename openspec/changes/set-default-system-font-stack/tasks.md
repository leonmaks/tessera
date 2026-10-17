## 1. Default font
- [x] 1.1 Obtain fresh PRE and machine approval: pnpm phase:pre; capture before/after computed-style evidence and replace only the root declaration.
- [x] 1.2 Verify existing behavior: pnpm test:e2e tests/e2e/basic-journal-blocks.spec.ts --retries=0; pnpm verify; pnpm test:parity; pnpm exec openspec validate --all --strict; pnpm build:desktop.
- [x] 1.3 Verify preserved files, OpenSpec coverage and independent POST: pnpm check:phase-gate; pnpm phase:post.
