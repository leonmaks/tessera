# Design

## Operator decision and scope

Latest operator request supersedes only journal basic-block right-button cycling/fullscreen controls, square bottom corners, read-only resize and ephemeral height from earlier deltas. Canonical journal-day blocks (including 2026-10-14) only. Ordinary pages and inline event fields keep legacy behavior. This explicitly scoped product presentation decision is not an upstream parity claim. Graph/keyboard editing contracts remain intact. BASE_COMMIT stays d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51 and upstream pin stays unchanged.

Production: apps/web/src/{main.tsx,style.css,basic-block-view.tsx,basic-block-presentation.ts}; optional new apps/web/src/basic-block-geometry.ts for DOM measurement only.
Tests: tests/unit/{basic-block-view.test.tsx,basic-block-presentation.test.ts}; tests/e2e/basic-journal-blocks.spec.ts; new tests/bdd/features/journal-block-height.feature and tests/bdd/steps/journal-block-height.steps.ts.
Process: this change/** and docs/phase-control/CURRENT_PHASE.md. Every other pre-existing tracked/untracked path is frozen in evidence/preserved.json. Existing sources and tests are copied before edits. Prior reviews remain historical and untouched.

## Presentation and persistence

Keep a stable BasicBlockView frame for both reading and editing; mount TipTap only for active block. The editable DOM must retain identity through resize, mode and toolbar changes. Same descendant control remains inside frame, with original indentation/guides. Read and editable text viewport use identical height/padding. Menu occupies extra flow space above text, without altering remembered text height. Mutations, autosave/rejection handling and focus remain existing RichBlock responsibilities.

State remains {mode: line|preview|full, height: CSS pixels}. Drag updates preview and remembered height; pointerdown alone never updates it. Double-click toggles line/preview; from full goes line, retaining height. Default remembered height remains84px before first resize. Disclosure enters full without overwriting height. Left restore enters preview. Existing resize safety clamp and pointer-cancel cleanup remain. Keyboard bottom-edge Home/End and arrow adjustments remain; Enter/Space toggles line/preview. Remove journal right buttons including fullscreen toolbar button; ordinary fullscreen unchanged. If legacy session max targets a journal block, do not apply overlay to it.

Use separate versioned renderer preference storage keyed by canonical graphId with UUID-addressed entries; runtime validate unknown persisted values and bound height. Restore after workspace identity, before ready render; persist on view state change. Never store content/drafts here. Storage unavailable keeps in-memory state without blocking editing; corrupt values fall back safely. Other graphs never receive these preferences. This is local UI state, not graph authority or a sync transaction.

## Geometry and controls

Use equal5px radii on all corners. Keep1px gray underline; hover/drag paints3px blue rounded segment inset by corner radius so it cannot protrude. The hit zone stays8px tall, ns-resize in read/edit, with no corner grip. Hover is same at every depth.

Overflow is measured against actual text viewport at current height, including wrapped text and multiline/rich content. Use DOM layout, not character-count heuristics. Recompute on content/input, viewport/sidebar resize, fonts and zoom. Place disclosure next to the last visible text fragment with reserved glyph space; never a fixed right column. Full active restore is next to final rendered text line. Empty/non-text trailing content uses its final rendered content boundary. Triangle reuses native details/summary Unit Card marker11px; rotate closed marker180deg for left. Pale #94a3b8 is lighter than text. Controls live outside contenteditable and serialization, prevent focus theft and do not mutate content. Accessible labels and Enter/Space work. If text fits, no right triangle. Full read mode has no restore triangle; entering edit reveals left restore. Full height is natural, unbounded by6000px resize cap, scrolls main pane.

## TDD / verification

Before production: BDD scenarios; failing pure state/storage tests and browser regression for editing resize/height. Freeze inputs and independent fresh PRE plus actual phase:pre before implementation. Adapt obsolete journal-only cycle/fullscreen assertions to the explicitly requested replacement, preserving prior tests in baseline; keep ordinary/event regression, hierarchy, caret, saves, cancellation and graph invariance checks. Add tests for equal radii/inset edge, read/edit hover, chosen-height stability through repeated focus/navigation/reload, double-click no-drag semantics, fit/overflow transitions, measured text-end position, full-edit left return, very tall formatted text, font/zoom/width changes, graph-isolated/corrupt storage and zero graph writes. Property tests cover transition height invariants.

Exit: focused unit; browser basic-journal-blocks; BDD @journal-block-height; browser regressions block-content-folding,day-page-layout,directional-arrow-icons,browser-worker; pnpm test:parity; pnpm verify; strict all OpenSpec; pnpm build:desktop; preservation audit; OpenSpec Verify; fresh POST and machine phase:post. UI writers sequential; Vitest2workers, standard process-only Git/TEMP/PATH setup. Capture and inspect browser screenshots. Do not edit user's journal content to test.
