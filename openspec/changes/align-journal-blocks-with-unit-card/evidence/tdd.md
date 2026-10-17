# Red / green chronology

Fresh PRE PASS and actual machine PRE PASS preceded all production/test edits. The BDD feature and its browser-backed step were written with the regression assertions before production.

1. `unit-red.log`: the new SSR test genuinely failed because BasicBlockView did not render a descendant marker within its wrapper. Existing nine assertions/tests passed.
2. `browser-red.log`: the new browser regression genuinely failed on six external gutter/handle elements where zero were required. No production edit preceded either captured RED run.
3. Only the three approved renderer paths changed. The journal choose/drag surface, selected styling/bar, outer drop handlers and selection-based shortcut are unavailable. Native text editing remains; ordinary pages and event fields keep their existing behavior. The existing native parent marker is inside the read/edit wrapper with a parent-only layout; the shown menu spans above it. Leaves have no placeholder column.
4. `unit-green.log`: all 10 focused tests pass. `browser-green.log`: all seven browser cases pass, including stale restored selection, inert row drop, ordinary selection, parent/leaf geometry, native pointer/keyboard disclosure, active editor/menu identity, caret, resize/fullscreen, rich autosave/rejected drafts and no graph writes from view gestures.
5. `regressions.log`: all 33 existing regressions pass, including ordinary geometry, content folding, directional icons and browser worker authority.

Existing browser expectations were adapted only where the user explicitly removed journal selection. The right control's shortcut is tested on that control instead of through selected-row routing. The unrelated-editor resize case retains its focus, caret, editor DOM, snapshot and zero-write assertions while asserting selection absence. No previous change evidence, canonical specification, pure state helper, fixture, parity baseline or unrelated test was edited.

The first full verification stopped at strict TypeScript `exactOptionalPropertyTypes`: an absent descendant descriptor was passed explicitly as undefined. `verify-first.log` preserves that failure. The scoped repair conditionally includes that prop, keeping its strict type and behavior. Focused tests and the browser-backed BDD were rerun in `unit-final.log` and `bdd-final.log`; the permanent full typecheck remains the regression check for this typing defect. No compiler setting or test was weakened. Fresh POST must review this final repair with the completed final verification evidence.
