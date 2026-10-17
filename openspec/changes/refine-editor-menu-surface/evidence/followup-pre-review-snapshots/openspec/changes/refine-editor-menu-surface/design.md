## Context
The shared menu has margin-top5px and an ordinary sage background. Basic journal blocks override it to blue. Menu height is measured from the edited line and CSS uses border-box. Existing menu tests pin the now obsolete5px gap.

## Decisions
- Change shared `.rich-block-wrap--menu>.rich-toolbar` to zero top margin, requested background and1px solid bottom border rgb(220,228,215). This explicit operator refinement replaces the earlier rgb(89,122,97) menu rule only; resize accents stay unchanged. Remove the conflicting journal background override. No JS/height/caret changes are needed. Preserve panel square corners, ordinary block contours/radii, sticky top0, full interior width, selected buttons, command handlers and keyboard activation.
- Descendant disclosure keeps details/summary, its lower-left slot, aria state, pointer and Enter/Space behavior. Replace the unrotatable UA marker with one decorative CSS triangle, rotated down for hidden children and up for visible children; use the same currentColor fill,11px size and triangle shape at every depth. Hide the UA marker so there is exactly one triangle. Text overflow indicators, project/feed arrows and other navigation are unchanged. This operator refinement supersedes only journal descendant marker direction.
- The bottom border is part of the measured menu height; first line shifts by exactly that height with no additional gap. Padding/line-height and natural/fixed journal height semantics stay unchanged.
- UI presentation only: immutable renderer snapshots, graph-worker authority and semantic commands remain unchanged. Opening/closing/scrolling menu must not change UUIDs/content/revision. No distributed retry, schema migration or new preference; rollback is reverting scoped CSS/tests.

## TDD / exit
Before CSS, update existing ordinary-menu geometry assertions only from5px to0 and assert exact colors/border/height; add a nested basic-journal real-editor regression exercising Ctrl+Shift+P, sticky scroll, caret/focus and unchanged snapshot. Observable BDD covers ordinary and journal menus through those real Playwright cases. This is the smallest meaningful browser contract for the visual defect; no redundant CSS-mirroring unit test. Preserve all other expectations.

Run failing focused browser tests, then minimal CSS, focused green and all editor-menu/basic-journal/height-mode/browser-worker regressions. Run pnpm verify, pinned parity (do not relabel test-double/compatible:false evidence), strict OpenSpec and desktop build. Screenshot visual check. Fresh PRE + actual machine PRE before production; fresh POST + actual machine POST after verification. Use immutable review snapshots for mutable administrative artifacts. Previous changes are read-only dependencies; main specs are not synced in this task. No architecture decision changes.

## Risks
- Specific journal selector overrides shared color -> remove it and test actual nested journal rendering.
- Border adds height -> border-box and exact line-height geometry assertions protect row height/push-down/sticky caret behavior.
- Width/zoom/pinned position regression -> retain legacy tests and scoped final screenshot/geometry evidence.

## Follow-up checkpoint (2026-10-17)
The previous checkpoint passed and remains preserved under evidence/checkpoint-1. No baseline move or commit is authorized. Expand the existing phase07 scope to basic-journal browser assertions and rerun fresh PRE before production. Add smallest failing exact menu-color assertions and descendant direction/one-shape/keyboard/graph-immutability assertions to the existing native-descendants regression. BDD adds that observable disclosure scenario. Capture read/edit nested screenshots, then focused/regression browsers, BDD, verify, parity, strict specs, desktop build and fresh POST/machine POST. Existing first-checkpoint RED/green and failure analysis remain historical evidence, not evidence for the new color/directions. No architecture change or new phase.
