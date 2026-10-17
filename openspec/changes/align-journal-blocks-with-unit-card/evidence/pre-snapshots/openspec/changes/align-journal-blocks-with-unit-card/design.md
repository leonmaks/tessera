# Design

## Scope and handoff

This is a separately authorized Phase07 checkpoint after the prior reviewed9/9 implementation. Prior uncommitted work/evidence is carried read-only; original BASE_COMMIT stays d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51. The current user decision explicitly supersedes journal selection/drag and selection-based shortcut scenarios in the previous active delta. No archive/next phase. Fresh PRE must approve this bounded handoff before edits.

Production paths:
- apps/web/src/main.tsx
- apps/web/src/style.css
- apps/web/src/basic-block-view.tsx

Test paths:
- tests/unit/basic-block-view.test.tsx
- tests/e2e/basic-journal-blocks.spec.ts
- tests/bdd/features/unit-card-journal.feature
- tests/bdd/steps/unit-card-journal.steps.ts

Process paths: this change/** and CURRENT_PHASE.md only. Preserved manifest freezes every other pre-existing tracked/untracked file, including previous active/archived reports/specs and pure presentation state. New snapshots preserve the current dirty sources; do not use Git HEAD as their visual baseline.

## Implementation

1. Journal rows render no choose button, draggable handle, separate tree-gutter container, selected class or selection bar. Their outer drag/drop handlers and global selection-based content shortcut are unavailable. Stale selected UUIDs may stay in the shared ordinary-page session state but have no journal UI/action. Preserve actual editor text selection and native editor behavior. The hints omit journal selection/drag instructions. Ordinary pages/events keep existing handlers and affordances.
2. Pass an optional typed descendant descriptor from journal RichBlock to BasicBlockView. Render BasicDescendantControl directly within the hover/underline wrapper, including the active editor wrapper. Reuse the exact native11px summary marker and existing collapse action, shown only for actual graph children. Do not add a replacement handle or make text clicks toggle descendants.
3. Use an internal natural marker/text layout (20px marker plus remaining text) only on parent wrappers, with marker8px inside the left boundary, matching Unit Card's marker followed by content. Leaves start at the content padding with no extra column. In shown-menu editing the toolbar spans the block above both marker and editor; marker aligns with text below it. Keep existing26px hierarchy indentation and vertical ancestor guides; those lines are hierarchy cues, not the removed handle strokes. Right-side controls, resize edge, line/preview/full state, hover, underline, rich rendering and save mechanisms remain as before.
4. Do not change graph authority, domain commands, UUIDs, documents, revisions, parser, editor-core, session schema, dependencies or fixed pure-state behavior. All presentation gestures remain local. No live data is seeded/rewritten, no archive/commit is performed.

## Tests and exit

BDD and an added failing SSR assertion precede production; real browser RED precedes renderer integration. Adapt only the old journal selection expectations explicitly removed by the user: use focused right-button Ctrl+Shift+Space instead of selecting a row; replace selected-class setup/assertions with absence assertions while retaining caret/focus/graph checks. Add restored-selection inertness and ordinary-page regression case. Verify triangle geometry inside parent wrapper in read/edit/menu modes, native pointer/keyboard collapse without editing or graph writes, leaves without gutter, and unchanged content/resize/rich-save scenarios.

Commands: focused pnpm test tests/unit/basic-block-view.test.tsx tests/unit/basic-block-presentation.test.ts; pnpm test:e2e tests/e2e/basic-journal-blocks.spec.ts tests/e2e/day-page-layout.spec.ts tests/e2e/block-content-folding.spec.ts tests/e2e/directional-arrow-icons.spec.ts tests/e2e/browser-worker.spec.ts --retries=0; pnpm test:bdd --tags @unit-card-journal; pnpm test:parity; pnpm verify; pnpm build:desktop. Run UI batches sequentially, not alongside Electron or another Playwright output writer. Use known process-only Git/TEMP/PATH setup and VITEST_MAX_WORKERS=2, never alter test tolerances/timeouts. Capture current-build readonly actual-day Electron/screenshot evidence through authenticated existing graph owner. Validate strict all specs, preservation and fresh POST plus actual machinePOST. Tasks deliberately track implementation/validation, not the self-referential POST procedure; complete tasks before OpenSpec Verify/POST so no closure workaround is needed.
