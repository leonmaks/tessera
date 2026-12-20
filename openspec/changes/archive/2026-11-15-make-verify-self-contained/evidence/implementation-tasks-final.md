# Tasks
## 1. Plan and review
- [x] 1.1 Capture baseline/control, strict validate with `pnpm exec openspec validate make-verify-self-contained --strict`, fresh read-only PRE and actual `pnpm phase:pre`.
## 2. BDD and regression first
- [x] 2.1 Add @verify-runner scenarios and unit contracts; expected missing-runner RED with direct Node/shim Vitest run tests/unit/verify-runner.test.ts before implementation.
- [x] 2.2 Implement only runner/package entry; same focused unit GREEN and direct Node/shim Cucumber --tags @verify-runner PASS.
## 3. Full acceptance
- [x] 3.1 Run literal `pnpm verify` with external worker override removed and caller Git usr/bin absent; complete unchanged full suite, typecheck, boundaries/specs/gate PASS, inspect package exact diff and inherited integrity.
- [x] 3.2 Run `pnpm test:parity`, strict OpenSpec and machine audit; implementation verification report.

Mandatory lifecycle after implementation (not checked early): fresh read-only POST and actual hard POST, archive only this change without spec sync, then locked HANDOFF_REQUIRED/NEXTfalse and fresh closure audit. Preserve old failures and immutable evidence; no Git commit.
