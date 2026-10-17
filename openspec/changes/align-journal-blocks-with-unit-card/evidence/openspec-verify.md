# OpenSpec verification R1: align-journal-blocks-with-unit-card

Using openspec-verify-change, with r1/status.json and r1/apply.json from the current local OpenSpec root. All four context artifacts were read. This is implementer verification, not the independent POST review. It supersedes the first verification rejected by POST; that report and the failed candidate/review are preserved in failed-post/. The R1 implementation fixes the original preservation requirement rather than changing scope.

| Dimension | Result |
| --- | --- |
| Completeness | PASS: 3/3 tasks; 3/3 ADDED/MODIFIED requirements implemented |
| Correctness | PASS: all 8 scenarios mapped to code and executable coverage |
| Coherence | PASS: bounded design, existing renderer patterns and authority contracts retained |

## Requirement and scenario mapping

1. **Selection and hierarchy are view state.** main.tsx derives actionable local selection from selectedIds. Outside a journal day it returns the exact original array. On a day only current inline event-field UUIDs (reserved body/minutes or canonical capture-owned blocks) remain eligible. Day basic UUIDs and unrelated restored UUIDs are inert. The shared selection bar, shortcut and event drop use this same derived array, preserving inline event behavior; day basic rows still have no selected class, legacy button or outer drag/drop. Existing immutable snapshot/collapse/local view state is unchanged. The new restored-selection browser case verifies inert journal state and ordinary selection. The native hierarchy browser case and existing directional-arrow descendant regression verify renderer-local collapse without graph changes, including preserved descendants/content identity. The retained collapse scenario is covered by those checks together with the unchanged ordinary selection path; no selection state enters graph authority.
2. **The block gutter aligns bullets to the left edge.** Ordinary/event branches retain their original fold/bullet handlers, geometry and rendering. The two unchanged ordinary-page cases in day-page-layout.spec.ts verify the 28px bullet boundary and 22px fold control before it. Both pass in regressions.log. No journal gutter is retained through this requirement.
3. **Journal blocks use the Unit Card interaction surface.** All five scenarios are covered by basic-journal-blocks.spec.ts, executed again on the final R1 source through r1/bdd.log (all eight browser cases):
   - No legacy selection surface: absent choose controls, handle/gutter, selected class/bar, draggable row controls and obsolete hints; no replacement affordance.
   - Parent triangle belongs to block: direct child of shared wrapper, marker >=8px inside, leaves have no reserved column, native click/Enter/Space, descendants and content modes preserved, identical graph snapshot.
   - Editing keeps triangle inside: same internal control in active editor, menu above marker/text, retained editor DOM identity through menu toggles and collapse; existing rich-save/caret tests remain intact.
   - Restored selection inert: a valid older session with selected journal UUID produces no selection UI and no global selection shortcut action; row drop remains uncancelled and issues no semantic operation.
   - Ordinary controls unchanged: selection, toolbar and draggable bullet remain available in the ordinary-page regression, while existing ordinary hierarchy/icon and geometry checks pass. The additional inline-event case restores an obsolete day selection, confirms a real quick capture without leaving the day, Ctrl-selects its legacy field bullet, verifies bar count1 and selected-field Ctrl+Shift+Space, with the day block inert and graph snapshot unchanged.

## Design and code patterns

Only main.tsx, basic-block-view.tsx and style.css changed in production relative to frozen dirty baselines. The typed optional BasicDescendants descriptor reuses BasicDescendantControl. Parent-only internal grid and the existing native 11px marker replace the external gutter; the active menu spans the grid above text and marker. Leaves have no marker/placeholder column. Only journal-specific legacy CSS was removed; indentation/guides, palette, hover/underline, right arrows, resize, rich editing, autosave and graph authority remain intact. R1 adds only a memoized eligibility projection of existing local selection from the immutable snapshot and existing capture reservation. This creates no graph authority or protocol. No architecture decision changed and no architecture document update is needed. Domain/schema/parser/protocol/dependencies and every prior artifact remain byte-identical.

## Executed evidence

- Fresh PRE and actual machine PRE PASS: pre-review.md, pre-implementation-gate.json, machine-pre.log.
- Genuine SSR/browser RED before production: unit-red.log and browser-red.log; chronology in tdd.md.
- Initial unit/browser evidence, optional-property typing failure/repair and first full verification remain retained; the subsequent fresh POST FAIL is preserved byte-for-byte in failed-post/ and identified the two over-broad route guards.
- R1 permanent regression RED: r1-browser-red.log genuinely fails because the inline field selection bar is absent, before production repair. r1-browser-green.log passes after the targeted fix. The earlier r1-browser-setup-failure.log is a fixture error involving canonical paragraph separators; it is not counted as regression RED. Setup now confirms a single-line UI capture, then supplies a canonical multiline document through a semantic command, preserving the tested behavior.
- Final R1 focused tests:10 PASS, r1/unit.log. Final browser-backed BDD:1 scenario/3 steps PASS, invoking all eight browser cases with retries0, r1/bdd.log. Existing regressions:33 PASS, r1/regressions.log.
- Standalone parity evidence:21 files/41 tests PASS in parity.log. The final R1 full suite reruns these parity cases after the last source edit.
- Final R1 pnpm verify: architecture boundaries,25 capability specs, safe phase gate, strict typecheck,143 files/625 tests PASS, r1/verify.log. No assertions, compiler settings, parity expected values, seeds or tolerances were weakened.
- Current R1 desktop build PASS, r1/build.log. Actual Electron requested day has3 roots/6 blocks, parent-only internal triangle and no old handles/gutter. Native disclosure/right content/height controls exercised without an editor or renderer graph command. Entire graph snapshot and revision107 unchanged: r1/live-desktop-result.json, r1/live.log and r1/live-unit-card-blocks.png. Current screenshot visually inspected.
- R1 strict all-spec validation:32 PASS/0 failed, r1/strict-all.log. All8,287 preserved files match: preservation-result.json.

CRITICAL: none. WARNING: none. SUGGESTION: none. Skipped checks: none. R1 implementation verification PASS. The first POST correctly rejected its earlier candidate; fresh independent POST and actual machine POST remain the next workflow checks. Archive, sync, commit and next phase remain disabled; this report does not authorize them.
