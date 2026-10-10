# Tasks — add-editor-menu

## 1. Scenarios before code

- [x] 1.1 Red-first `tests/e2e/editor-menu.spec.ts`: M1 view-mode pins (no menu node; 1px outline
      in the background color), M2 edit-entry pins (editable surface, outline exactly
      rgb(89, 122, 97), menu absent), M3 toggle pins (Ctrl+Shift+P shows then hides; synthetic
      «З»/`KeyP` event toggles identically).
- [x] 1.2 Red-first geometry and scroll pins: M4 (menu width == block text width, height within
      1px of the block's line height, bottom above the first line), M5 (first-line Δy == menu
      height on show, restored on hide), M6 (pinned menu top == pane visible boundary under
      scrolled tall content), M7 (caret moved up beneath the pinned menu keeps its line below the
      menu bottom at every step).
- [x] 1.3 Red run evidence recorded before any production edit (6 failed / 1 vacuous-green:
      outlines computed 3px non-background, menu mounted open by default, pill 725px narrower
      than the block, no pinning, no caret correction).

## 2. Renderer implementation

- [x] 2.1 M1/M2 CSS: `.rich-block,.rich-readonly{outline:1px solid #fafbf8}` with the editing
      focus rule repainting the contour rgb(89, 122, 97); append-only cascade.
- [x] 2.2 M3: wrap-level keydown matching `ctrlKey && shiftKey && code === 'KeyP'`, preventDefault,
      toggle `menuOpen`; state resets with each editing pass.
- [x] 2.3 M4–M6: menu rendered as a sticky in-flow first child of `.rich-block-wrap` when open;
      appended overrides retire the absolute floating pill and the expanded-block compact variant
      (full width, top 0, no radius); height set from the edited block's computed line-height.
- [x] 2.4 M7: selectionchange correction while the menu is open — caret client rect vs menu bottom,
      pane scrollTop decreased by the shortfall; one correction immediately after opening.
- [x] 2.5 Standing suites: Ctrl+Shift+P prelude added to the toolbar-driving tests in
      `block-view-formatting.spec.ts` (caught by the first full e2e — role-based lookups evade a
      `.rich-toolbar` grep), `rich-save-boundary.spec.ts` and `session-restore.spec.ts`.

## 3. Verification gates on the branch

- [x] 3.1 Focused new spec green on the shared dev server (7/7).
- [x] 3.2 Standing guards stay green: rich editor, save-boundary, session-restore, app-shell,
      journal/navigation suites (touched suites verified 8/8; the rest via the full e2e in 3.3).
- [x] 3.3 Full chain: typecheck, build:web, fresh-server full e2e (108 passed / 1 skipped after
      the block-view-formatting repair; first run 105/3 exposed the role-based toolbar lookups).
- [ ] 3.4 Commit on the branch; merge into `main` only on the operator's explicit word.
