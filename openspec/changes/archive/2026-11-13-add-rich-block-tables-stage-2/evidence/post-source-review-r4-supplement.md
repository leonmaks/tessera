SUPPLEMENTAL R4 REVIEW: broad source scan complete — still FAIL.

Same fresh read-only reviewer, GPT-6 Astra / `gpt-6-astra`. Inspected the immutable R4 production integration, tests/fixtures, BDD bindings, design/tasks/deltas, relevant main specifications and handoff/PRE reports. No edits, tests, gates, browsers or delegation. This is not a fingerprint/inherited-inventory audit or runtime acceptance.

Three additional blockers:

1. **[P2] Default-view typing loses its known local lineage.** `rich-table-view-extension.ts` publishes an identity map for ordinary typing only when `options.read(index)` returns a view. The real adapter returns `undefined` for default settings; the hook’s returned `local()` function is never invoked by `main.tsx`. Consequently, ordinary cell typing saved before enabling preferences is classified as foreign. Enabling hiding/pins afterward and performing saved Undo cannot traverse an own-edit edge and resets valid preferences. Cover default-view typing → save → enable preferences → saved Undo/Redo using the actual adapter semantics.

2. **[P2] Header controls silently reject hidden-view actions.** In `rich-table-controls.tsx`, both header-toggle buttons derive disabled state and title from `tableActionReason`, which excludes personal visibility. Their commands separately reject `richTableViewStructureReason`. With omitted data, the controls therefore remain enabled without a reveal-first explanation and silently do nothing. Apply the structural visibility reason to those controls while retaining permitted width edits.

3. **[P2] RTS226 lacks its required combined geometry/focus coverage.** Its viewport/zoom test pins the top band and checks a control’s visibility, document overflow and header scope. It never hides/resizes columns, keyboard-navigates cells, measures focus/offset geometry or enters reader mode. The separate short-height test and fixed-zoom performance test do not supply that missing combination. Exercise the specified hidden/resized pinned reader/editor matrix at 360/1280px and zoom 0.5/1/2 with actual alignment and focused-cell geometry assertions.

The original saved-Undo reconciliation finding remains blocking. No further concrete blocker was identified in this completed broad scan. Source clearance, POST approval and archive eligibility remain withheld.
