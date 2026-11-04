# OpenSpec verification — refine-editor-menu-surface

Result: PASS for implementation, pending final independent POST/machine transition.

## Requirements and implementation
- Shared menu CSS sets background rgb231236228, margin-top0 and border-bottom1px solid existing sage accent rgb8912297. The journal-only blue override is removed. Exact computed colors, border style/width, zero top inset, full width and line-height geometry pass for ordinary and nested basic journal editors.
- Global border-box includes the lower border inside the existing measured row height. Ordinary block radius5/contours, menu square corners, padding, controls, keyboard recognition, sticky position and caret/draft behavior are unchanged.
- No renderer/domain/state authority change. Real editor toggles/scroll/Escape preserve snapshot content, UUIDs and revision; focused DOM editor remains the same. Existing fixed/auto height, content clipping, draft/autosave and worker integration contracts pass.

## Verification evidence
- Actual fresh PRE PASS and machine-pre.log PASS before test/production changes.
- browser-red.log: genuine pre-CSS journal blue and ordinary gap5px failures. typecheck-before-css.log PASS.
- browser-green.log:2 focused browser cases PASS after CSS.
- regressions-final.log:46 cases PASS, retries0 (25 editor-menu,15 basic journal,4 height-mode,2 browser-worker).
- bdd.log:2 scenarios6steps PASS through real ordinary/journal browsers. Images under evidence/browser; nested sticky image visually inspected for full-width sage1px underline and flush placement.
- verify.log:pnpm verify PASS,144 files631 tests; boundaries/spec checks/safe gate/typecheck included.
- parity.log:21 files41 tests PASS. Existing test-double/compatible:false classifications retained; operator-selected UI palette/geometry is not claimed as executed upstream visual parity.
- openspec-all.log:39 items PASS,0failed.
- build.log:pnpm build:desktop PASS. This is a built desktop, not a separately packaged release.
- Final scope audit and CRLF-aware source whitespace check required before POST; own logs preserve the actual result.

## Preserved failure and repair
The first full suite passed45 cases but the new nested fixture's sticky check failed on a populated date. It assigned viewport-space w.y+200 to absolute scrollTop after activation had already scrolled. Corrected only test preparation to add current scrollTop plus block viewport top minus pane top plus200. Identical assertions, timeouts, fixture content and frozen CSS then pass all46 cases. Original log/context/trace and independent root-cause confirmation retained in evidence/scroll-fixture-failure. No baseline, tolerance, expected value or production patch used to hide the failure.

## Exit scope
Bounded phase07 continuation satisfies real editor/browser-worker exit checks. No architecture decision/doc change or graph migration. Previous changes remain read-only dependencies. Fresh independent POST and actual phase:post are final checks. No archive, sync, commit, push or next-phase progression is requested.
