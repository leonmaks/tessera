# OpenSpec verification: align-journal-blocks-with-unit-card

Using openspec-verify-change, with status-final.json and apply-final.json from the current local OpenSpec root. All four context artifacts were read. This is implementer verification, not the independent POST review.

| Dimension | Result |
| --- | --- |
| Completeness | PASS: 3/3 tasks; 3/3 ADDED/MODIFIED requirements implemented |
| Correctness | PASS: all 8 scenarios mapped to code and executable coverage |
| Coherence | PASS: bounded design, existing renderer patterns and authority contracts retained |

## Requirement and scenario mapping

1. **Selection and hierarchy are view state.** main.tsx scopes the selection bar, selected class, legacy button and outer drag/drop to ordinary pages, and excludes journal days from selection-driven shortcut routing. Existing immutable snapshot/collapse/local view state is unchanged. The new restored-selection browser case verifies inert journal state and ordinary selection. The native hierarchy browser case and existing directional-arrow descendant regression verify renderer-local collapse without graph changes, including preserved descendants/content identity. The retained collapse scenario is covered by those checks together with the unchanged ordinary selection path; no selection state enters graph authority.
2. **The block gutter aligns bullets to the left edge.** Ordinary/event branches retain their original fold/bullet handlers, geometry and rendering. The two unchanged ordinary-page cases in day-page-layout.spec.ts verify the 28px bullet boundary and 22px fold control before it. Both pass in regressions.log. No journal gutter is retained through this requirement.
3. **Journal blocks use the Unit Card interaction surface.** All five scenarios are covered by basic-journal-blocks.spec.ts, executed again after the final typing repair through bdd-final.log:
   - No legacy selection surface: absent choose controls, handle/gutter, selected class/bar, draggable row controls and obsolete hints; no replacement affordance.
   - Parent triangle belongs to block: direct child of shared wrapper, marker >=8px inside, leaves have no reserved column, native click/Enter/Space, descendants and content modes preserved, identical graph snapshot.
   - Editing keeps triangle inside: same internal control in active editor, menu above marker/text, retained editor DOM identity through menu toggles and collapse; existing rich-save/caret tests remain intact.
   - Restored selection inert: a valid older session with selected journal UUID produces no selection UI and no global selection shortcut action; row drop remains uncancelled and issues no semantic operation.
   - Ordinary controls unchanged: selection, toolbar and draggable bullet remain available in the ordinary-page regression, while existing ordinary hierarchy/icon and geometry checks pass.

## Design and code patterns

Only main.tsx, basic-block-view.tsx and style.css changed in production relative to frozen dirty baselines. The typed optional BasicDescendants descriptor reuses BasicDescendantControl. Parent-only internal grid and the existing native 11px marker replace the external gutter; the active menu spans the grid above text and marker. Leaves have no marker/placeholder column. Only journal-specific legacy CSS was removed; indentation/guides, palette, hover/underline, right arrows, resize, rich editing, autosave and graph authority remain intact. No architecture decision changed and no architecture document update is needed. Domain/schema/parser/protocol/dependencies and every prior artifact remain byte-identical.

## Executed evidence

- Fresh PRE and actual machine PRE PASS: pre-review.md, pre-implementation-gate.json, machine-pre.log.
- Genuine SSR/browser RED before production: unit-red.log and browser-red.log; chronology in tdd.md.
- Final focused tests: 10 PASS in unit-final.log. Browser acceptance: seven PASS in browser-green.log and rerun through final BDD after the optional-prop typing repair.
- Final BDD: one scenario/three steps PASS, bdd-final.log. Existing regressions: 33 PASS, regressions.log.
- Parity: 21 files/41 tests PASS, parity.log; the final full suite also reruns parity after the last source edit.
- Final pnpm verify: architecture boundaries, 25 capability specs, safe phase gate, strict typecheck, 143 files/625 tests PASS, verify.log. Initial strict optional-prop failure retained in verify-first.log; final repair did not weaken typing/tests.
- Current desktop build PASS, build-final.log. Actual Electron requested day has three roots/six blocks, parent-only internal triangle and no old handles/gutter. Native disclosure/right content/height controls were exercised without an editor or renderer graph command. Entire graph snapshot and revision107 unchanged: live-desktop-result.json, live-desktop.log and live-unit-card-blocks.png. Screenshot visually inspected.
- Strict all-spec validation: 32 PASS/0 failed, strict-all.log. All 8,287 preserved files match: preservation-result.json.

CRITICAL: none. WARNING: none. SUGGESTION: none. Skipped checks: none. Implementation verification PASS. Fresh independent POST and actual machine POST remain the next workflow checks. Archive, sync, commit and next phase remain disabled; this report does not authorize them.
