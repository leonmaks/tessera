## Context
The shared menu has margin-top5px and an ordinary sage background. Basic journal blocks override it to blue. Menu height is measured from the edited line and CSS uses border-box. Existing menu tests pin the now obsolete5px gap.

## Decisions
- Change shared `.rich-block-wrap--menu>.rich-toolbar` to zero top margin, requested background and1px solid bottom border using the existing sage accent token. Remove the conflicting journal background override. No JS/height/caret changes are needed. Preserve panel square corners, ordinary block contours/radii, sticky top0, full interior width, selected buttons, command handlers and keyboard activation.
- The bottom border is part of the measured menu height; first line shifts by exactly that height with no additional gap. Padding/line-height and natural/fixed journal height semantics stay unchanged.
- UI presentation only: immutable renderer snapshots, graph-worker authority and semantic commands remain unchanged. Opening/closing/scrolling menu must not change UUIDs/content/revision. No distributed retry, schema migration or new preference; rollback is reverting scoped CSS/tests.

## TDD / exit
Before CSS, update existing ordinary-menu geometry assertions only from5px to0 and assert exact colors/border/height; add a nested basic-journal real-editor regression exercising Ctrl+Shift+P, sticky scroll, caret/focus and unchanged snapshot. Observable BDD covers ordinary and journal menus through those real Playwright cases. This is the smallest meaningful browser contract for the visual defect; no redundant CSS-mirroring unit test. Preserve all other expectations.

Run failing focused browser tests, then minimal CSS, focused green and all editor-menu/basic-journal/height-mode/browser-worker regressions. Run pnpm verify, pinned parity (do not relabel test-double/compatible:false evidence), strict OpenSpec and desktop build. Screenshot visual check. Fresh PRE + actual machine PRE before production; fresh POST + actual machine POST after verification. Use immutable review snapshots for mutable administrative artifacts. Previous changes are read-only dependencies; main specs are not synced in this task. No architecture decision changes.

## Risks
- Specific journal selector overrides shared color -> remove it and test actual nested journal rendering.
- Border adds height -> border-box and exact line-height geometry assertions protect row height/push-down/sticky caret behavior.
- Width/zoom/pinned position regression -> retain legacy tests and scoped final screenshot/geometry evidence.
