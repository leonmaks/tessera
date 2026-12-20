# Verification: compact-block-editor-menu

2026-11-13. **BLOCKED: implementation present; phase acceptance incomplete.** This is the implementer's advisory OpenSpec verification, not POST approval. CLI planning completion does not mean implementation acceptance. No sync/archive or next-phase transition occurred.

| Dimension | Result |
|---|---|
| Completeness | 3/6 tracked tasks accepted; 2/2 added requirements implemented. Tasks 2.2, 3.1, 3.2 remain open for required exit and POST. |
| Correctness | Both requirements mapped; all four CEM scenarios covered. Functional checks pass; required large-table performance fails. |
| Coherence | Complete grouped inventory, code-native uniform icons, top-layer placement, focus lifecycle and unchanged semantic handlers follow the design. No graph or persistence changes. |

## Requirement mapping

**Editor commands remain reachable in a compact grouped toolbar:** `apps/web/src/main.tsx`, `apps/web/src/style.css`, `packages/editor-ui/src/rich-table-controls.tsx` and `editor-menu-icons.tsx`. Bold/italic remain direct; Text, Insertion and contextual Table contain the recorded inventory. `handler-comparison.json` confirms all 32 main and 21 table labelled handlers unchanged. CEM01 checks complete groups and viewport fit at 360/640/799px; CEM02 checks selection, editor identity, formatting and save. Existing table/typography/section/parity/desktop tests cover retained command semantics.

**Editor dropdowns retain focus and fit the visible window:** `packages/editor-ui/src/editor-menu-popover.tsx` and the main editor Escape capture handler. Top-layer panels retain editor DOM ancestry and mounted fields, clamp/reposition on resize/zoom/scroll, and dismiss innermost first with focus restoration. CEM03 covers nested keyboard dismissal, parent expanded state and unchanged revision; CEM04 covers zoom 0.5/1/2, resize/scroll, explanations and invalid-size cancellation. Unit placement properties run 300 seeded cases.

Coverage: `tests/unit/compact-editor-menu.test.tsx`, `tests/e2e/compact-editor-menu.spec.ts`, `tests/bdd/features/compact-editor-menu.feature` and its step definitions. Existing consumer adaptations navigate the new groups. One obsolete reversed-range section expectation was reconciled with the accepted contract through independent PRE R4; see `compatibility-conflict-decision.md`.

## Evidence

| Check | Evidence | Result |
|---|---|---|
| Compact UI | `ui-final-verified.log` | 6/6 PASS |
| Functional regression; performance explicitly separate | `functional-complete.log` | 126/126 PASS |
| Compact BDD | `bdd-menu-final.log` | 4 scenarios, 17 steps PASS |
| Compatibility BDD | `bdd-compat-final.log` | 5 scenarios, 29 steps PASS |
| Repository verify | `verify-current.log` | Boundaries/specs/safe phase audit/typecheck PASS; 213 files, 995 tests PASS |
| Parity | `parity-final.log`; included again in current verify | 29 files, 49 tests PASS |
| Build / Electron | `build-current.log`, `desktop-current.log` | Build PASS; 4/4 PASS |
| Strict active-change validation | `pnpm exec openspec validate compact-block-editor-menu --strict` | PASS |
| Safe phase audit after supplemental accounting | `pnpm check:phase-gate` | PASS; structural audit is not POST |
| Exact scope and inherited state | `integrity-complete.json` | 14,217 inherited fingerprints; no drift/outside paths |
| Required table performance | `performance-final.log`, raw attachment | FAIL: mount 1720 > 1500ms; input p95 168.2 > 100ms; paste 370.4 < 1000ms |

The original baseline also exceeded the mount budget (1530ms); this does **not** exclude candidate regression. No performance tolerance, fixture, seed or oracle baseline was weakened. Historical failures are preserved. Environment details are in `verification-environment.md`. The additional 23 historical long paths have independently anchored accounting-only provenance; the original frozen baseline remains unchanged.

## Critical issues

1. **Task 2.2:** functional/BDD checks pass, but the required table suite includes the failing performance case. Diagnose under a controlled host and repair within an explicit reviewed scope before accepting the full suite.
2. **Task 3.1:** the listed verify/parity/strict commands pass and coverage is recorded here; full phase exit remains unaccepted because required performance fails. Preserve successful evidence and repeat checks justified by any subsequent repair.
3. **Task 3.2:** obtain fresh POST PASS and pass the hard POST gate only after all required exits succeed. Do not sync/archive or enable the next phase while blocked.

No uncovered added requirement/scenario or design divergence was found. All applicable advisory mapping checks ran. Three incomplete tracked tasks prevent archive; the hard POST transition is deliberately not attempted while a required test fails.
