## Context
See proposal.md. Child-level guides are drawn at level*26+7px with a1px border, so the guide center is at parent content-left+7.5px. The footer currently has8px left padding; its11px rotated triangle's painted horizontal center is at+13.5px. The6px discrepancy is the operator-reported issue.

## Decisions
- Reduce only footer left padding8px to2px:2+11/2 equals the existing guide center7.5px. Preserve every other dimension, guide/indent calculation, summary hit area, pseudo-element shape/rotation, vertical alignment, footer20px, right-aligned timestamps and current editor behavior. A new icon, transformed hit target or JS positioning is unnecessary.
- Test actual marker pseudo-element center against the next child's own guide center at each nesting depth, including read/edit, both disclosure states, resize/menu and zoom. Capture the expected guide axis while expanded, then verify the closed marker remains on that axis. Leaves still have no marker; graph snapshot, UUIDs, content, times and editor identity stay unchanged.
- The existing regression's >=8px inset expectation is explicitly superseded. Replace it with containment plus exact marker/guide axis geometry, not a relaxed inset tolerance. Prior menu/footer/worker code is read-only.
- CSS presentation only: no transaction, retry, migration, persisted preference or new graph authority. Worker remains sole mutation owner; immutable snapshots unchanged. Rollback is one padding declaration.

## Risks / Verification
Zoom/scaling and nested guide association could mask an error: measure physical rendered bounds and scale the pseudo-element CSS width by actual summary geometry; select the guide of that parent's descendant level, not an ancestor. Smallest meaningful real-browser regression provides RED before CSS and GREEN after. BDD delegates to that real scenario. Run focused browser then relevant basic-journal/height/menu/browser-worker regressions, BDD, pnpm verify, parity, strict OpenSpec and desktop build. Retain honest pinned parity test-double/compatible:false limits; operator visual alignment is specified directly. Fresh PRE/machine PRE before production; fresh POST/machine POST after checks. No archive/commit/next phase. Full verify environment uses process PATH for D:/Program Files/Git/usr/bin and VITEST_MAX_WORKERS=2, without test/timeout/seed changes.

## Follow-up decisions: footer appearance
- Use the existing normal divider color #e4e9de for .basic-descendants and .basic-block-timestamps, and8px metadata. Keep glyph currentColor,20px controls and line-height,2px left padding, all guide/underline definitions and hover accents unchanged. Only the two existing CSS rules change; no global token or breadcrumb change is needed.
- Prior preservation requirements apply to data, alignment and mechanics; the operator explicitly overrides the metadata color/font and descendant fill. Inline text-overflow triangles are outside this request.
- Extend the real footer browser contract to compare computed guide border, normal underline pseudo background, descendant pseudo fill and all metadata descendants, using8px. Add a BDD scenario that executes that contract. Record RED before CSS and GREEN afterwards. Keep existing nested/zoom geometry test.
- Follow-up logs use followup- names to preserve earlier checkpoint evidence. Run the same49 browser regressions, tagged BDD, pnpm verify, parity, strict OpenSpec/build and independent fresh PRE/POST gates. No commit/archive/sync.

