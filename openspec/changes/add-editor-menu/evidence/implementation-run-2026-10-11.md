# Implementation run — add-editor-menu §4 defect repair (2026-10-11)

Transcript record for the menu-lifetime repair (tasks §4), booked as run evidence per PRE
advisory 4. All commands executed on this host on 2026-10-11 against the branch tree.

## Red baseline (before any production edit of §4)

- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **2 failed / 8 passed** (retries included):
  - red: «клик на другой элемент убирает МР» — `.rich-toolbar` stayed count 1 after clicking the
    page search field with МР shown (operator items 3–4);
  - red: re-entry test stalled at the same first assertion (operator item 5 upstream of the same
    root cause);
  - the guard scenario «using the menu buttons does not end the pass» was vacuously green
    pre-fix by design;
  - all seven M1–M7 pins stayed green.

## Green runs (after apps/web/src/main.tsx repair)

- `pnpm typecheck` → exit 0.
- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **10 passed** (all lifetime pins green).
- `pnpm test:e2e tests/e2e/block-view-formatting.spec.ts tests/e2e/rich-save-boundary.spec.ts
  tests/e2e/session-restore.spec.ts` → **13 passed** (standing toolbar-driving suites).
- `pnpm build:web` → exit 0 (186 modules; chunk-size warning pre-existing).
- `pnpm test:e2e` (full chain, fresh vite server on 4180, fresh sqlite graph) →
  **111 passed / 1 skipped** (skip = the pre-existing backlink-panel test).
- `pnpm exec openspec validate --all --strict` → initially **23 passed / 1 failed**: the MAIN
  `openspec/specs/editor-ui/spec.md` failed under `--strict` with two RFC-2119 warnings
  introduced by the previous sync commit 894c3e0 (requirements 31/32 without SHALL/MUST). After
  the scoped word-level SHALL repair (task 4.6): **24 passed / 0 failed (24 items)**.
- `pnpm check:phase-gate` (audit) → **GATE_STATUS: PASS** after the operator-directed handoff
  (was FAIL before it with ~90 scope-drift findings predating this carrier).
- `pnpm test` (vitest) → **416 passed / 2 failed**, both outside this carrier:
  - `tests/parity/parser-references.test.ts` — `UPSTREAM_PARSER_ORACLE_MISSING`, the carried
    Phase 03 environment blocker (red before and after);
  - `tests/unit/phase-quality-gate.test.ts` «passes the locked handoff audit…» — 60 s load
    timeout under parallel execution; standalone rerun → **16 passed / 16**.
- `pnpm phase:pre` → **GATE_STATUS: PASS** (over the machine-hashed pre report, 9 artifacts).
- `node scripts/phase-quality-gate.mjs --audit` at VERIFICATION → recorded after POST booking.

## Review passes

1. Fresh read-only assessor pass (full coverage: spec/design/tasks/code/tests/scope): PASS,
   mustFix none, four advisories (booked verbatim in pre-implementation-gate.json
   openNiceToHaveItems).
2. Fresh read-only confirmation pass over the scoped SHALL repair: PASS, no findings.
