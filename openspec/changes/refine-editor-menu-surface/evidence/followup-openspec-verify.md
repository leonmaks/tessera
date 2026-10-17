# Follow-up OpenSpec Verify

Active phase07 change refine-editor-menu-surface. Baseline03dc413384475f716e0a30f8b55c11e8945fa128 remains frozen. Previous checkpoint remains preserved in checkpoint-1. Source is frozen for POST.

## Requirements to implementation and observable checks
- Menu background rgb(231,236,228), zero top gap and1px bottom rule now rgb(220,228,215): shared CSS selector .rich-block-wrap--menu>.rich-toolbar. Real ordinary and nested journal Ctrl+Shift+P tests assert exact colors, line thickness, full width/height, text placement and sticky behavior.
- Descendant direction: .basic-descendants summary hides the UA marker and paints one11px currentColor triangle; details[open] rotates that same pseudo-element from90 to270 degrees. Native details/summary handler, aria name/expanded state and lower-left grid slot are unchanged. No JS/domain/runtime mutation code changed.
- Nested parent/child/leaf browser test checks both directions in reading/editing using pointer/Enter/Space; retained checks cover leaf absence, indentation, slot bounds, content indicators, same editor identity and full graph snapshot equality. Screenshots independently inspected: descendants-hidden-down.png, descendants-visible-up.png, descendants-editing-up.png.
- BDD feature has ordinary and journal menu scenarios plus descendant pointer/keyboard scenario, delegating to those actual browser interactions.

## Executed results
- Fresh PRE and actual machine PRE PASS before follow-up tests/production.
- followup-browser-red.log:3 expected behavior failures before CSS. Initial sandbox Edge launch failure is separately preserved and is not claimed as behavioral RED.
- followup-browser-green.log:3 focused PASS.
- followup-regressions.log:46 browser PASS, retries0 (25 menu,15 basic journal,4 height modes,2 browser worker).
- followup-bdd.log:3 scenarios9 steps PASS.
- followup-verify-final.log:pnpm verify PASS,144 files631 tests; includes boundaries/spec audit/machine safe gate/typecheck.
- followup-parity.log:21 files41 tests PASS against unchanged pinned harness. Existing compatible:false/test-double provenance is retained; this is not a claim of upstream visual equality for these operator-designed styles.
- followup-openspec-all.log:39 items PASS,0 failed.
- followup-build.log:desktop build PASS. This is a local build, not a separately packaged release.
- Source whitespace check PASS with core.whitespace=cr-at-eol; safe audit PASS.

## Preserved failures and repair
Initial verify failed5 tests:3 unavailable POSIX-shell launcher checks and2 property timeouts with default concurrency. Process PATH now includes installed D:/Program Files/Git/usr/bin and VITEST_MAX_WORKERS=2. Full144-file recheck and fresh full verify both passed without test/source/config/seed/timeout/baseline changes. See followup-environment-analysis.md and original followup-verify.log. Invalid planning state PLAN was repaired to documented PLANNING before fresh PRE; original audit remains preserved. No unresolved required failure remains.

Independent fresh POST and actual machine POST are the final transitions. No archive, main-spec sync, commit or next phase is authorized by this report.
