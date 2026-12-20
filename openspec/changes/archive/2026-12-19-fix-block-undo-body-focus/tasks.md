## 1. Regression and repair

- [x] 1.1 Run strict OpenSpec validation and independent PRE, then `pnpm phase:pre`.
- [x] 1.2 Add the permanent Electron regression and reproduce the old failure with `pnpm test:desktop tests/desktop/block-redo-shortcut.spec.ts`.
- [x] 1.3 Add the document-body branch and check `pnpm build:desktop`, the targeted desktop suite, and block-action unit tests.

## 2. Verification

- [x] 2.1 Verify screenshots at 760 × 190, `pnpm verify`, `pnpm test:parity`, scope audit, strict OpenSpec validation and independent POST with `pnpm phase:post`.
