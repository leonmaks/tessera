# Proposal

## Why

The accepted compact-menu Phase07 change preserved an unexplained CEM07 30000ms timeout. Later PASS results do not identify that failure. The operator now explicitly authorizes a separate diagnosis and repair, with unchanged assertions, fixture, timeouts and performance budgets.

## What Changes

- Capture the current dirty worktree and archived failure evidence before any repair; preserve all prior archives and HEAD.
- Localize the pending operation using a bounded, trace-recorded execution of the original CEM07 scenario and controlled causal reproduction. A passing rerun is diagnostic only, never proof of repair.
- The trace and historical graph now localize a keyboard-opening/helper-pointer-toggle race; evidence/root-cause.md states the exact historical inference boundary. Fresh read-only causal recovery review permits final planning and specific PRE only.
- Add a test-local readiness assertion after Alt+F10, retain every original coordinate/content assertion and the30000ms limit, and add CEM10 with a permanent deterministic scheduling fixture that reproduces the hidden Columns wait before the repair.
- Strengthen the existing BDD wrapper to require both named passed cases with no pending/failed cases. Preserve all application and general helper bytes. Obtain independent PRE/hard PRE before test edits, then full acceptance and independent POST/archive.

## Capabilities

### New Capabilities

None. This change repairs test-driver synchronization under an already specified product contract.

### Modified Capabilities

None; `skip_specs: true` is deliberate. Editor-ui CEM07 and repository-harness requirements remain unchanged; executable BDD gains one regression scenario without changing product requirements.

## Impact

Exact edit scope: tests/unit/table-view-coordinate-options.test.ts, tests/bdd/features/table-view-coordinate-options.feature, tests/bdd/steps/table-view-coordinate-options.steps.ts, new tests/support/table-toolbar-keyboard-race.ts and new tests/fixtures/editor/table-toolbar-keyboard-race.json, plus this owned change and CURRENT_PHASE control. Application code, general menu helper, original coordinate fixture and every old archive remain immutable. Existing editor-ui CEM07, RTS229 and focus/view contracts are the behavior oracle; pinned upstream and existing parity corpus remain required evidence. No persistence, public compatibility/protocol or transaction change. Rollback is a bounded test-source revert. No Git commit or next phase is authorized.
