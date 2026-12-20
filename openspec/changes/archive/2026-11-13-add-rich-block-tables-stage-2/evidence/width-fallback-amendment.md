# Responsive width amendment — bounded supplemental PRE

Executable RTS226 diagnostics show that360px/zoom2 yields a39CSSpx table viewport while the left header is60CSSpx. Keeping it sticky covers every data caret. The earlier zoom-unit defect is independently repaired (screen deltas divided by root zoom); the remaining failure is a physical width constraint, not a tolerance problem. See post-review-geometry-diagnostic.json focus-360-2 attachment. All failed reports remain evidence.

This refines the already authorized pinned-table/visible-focus feature; it adds no graph API, schema, dependency, persistence version, product feature or source path. No previously shipped compatibility behavior changes. Requested personal pin choices, sorting, filtering, copying and full table semantics remain intact. The existing height-based fallback remains unchanged.

Decision before implementation:
- Compute ephemeral canPinLeft independently from height-based canPin.
- Available width is the actual local viewport clientWidth in unzoomed CSS units. Require actual left-header width plus24CSSpx if another column is visible; with only the left column visible require its width alone.
- Insufficient width suspends only LEFT sticky positioning. TOP stays effective if height permits. Announce the temporary width fallback accessibly; retain aria-pressed/requested preference and restore left positioning automatically when width is sufficient.
- Keep the bounded local viewport while a pin is requested and height permits, even if left effect is suspended. This avoids scrollbar-width feedback loops. Reader and editor share the same transient decision and one semantic DOM table.
- A refresh reveals the focused table caret after viewport changes without moving focus from controls. Occlusion calculations use only effective sticky bands and convert physical rectangles to CSS scroll units.
- Viewport flags never enter preference storage, graph commands, export, Undo or sync.

Implementation remains strictly inside six previously approved production files: packages/editor-ui/src/{rich-table-selection.ts,rich-table-view-extension.ts,rich-block-editor.tsx}; apps/web/src/{rich-table-view-preferences.ts,rich-table-view-controls.tsx,rich-readonly-view.tsx}. Existing approved tests/unit/rich-table-view-preferences.test.ts, tests/e2e/rich-block-table-views.spec.ts and BDD feature cover it. No extra source allowance.

BDD RTS226 retains hidden/resized reader/editor360/1280×0.5/1/2, alignment, real Tab focus geometry, main-pane containment, and adds explicit width-fallback reason/request preservation/restoration. The old height190 fallback test remains unchanged. A deferred viewport-notification RED and physical geometry RED already exist. All frozen20+100 samples, fixture sizes, seeds and budgets remain unchanged.

Governance: preserve the original PRE report byte-for-byte as pre-implementation-gate-before-width.json and original pre-manifest/handoff chain. A fresh read-only reviewer must approve this bounded planning amendment, proposed PLANNING control and exact manifest before width-fallback production. Record its exact report as a new PRE version, run actual phase:pre in PLANNING, then return the SAME active change to IMPLEMENTATION. Original baseline14bb4077f89d4c43be28e6ad2ed57914a8799fed, upstream pin, scope, models, ARCHIVE_ALLOWED=false and NEXT_PHASE_ALLOWED=false remain fixed. Other current source repairs are NOT approved by this amendment; final complete tests and a fresh independent POST remain mandatory.
