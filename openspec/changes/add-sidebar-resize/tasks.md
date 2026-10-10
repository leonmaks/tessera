# Tasks — add-sidebar-resize

## 1. Scenarios before code

- [ ] 1.1 Red-first `tests/e2e/sidebar-resize.spec.ts`: hover affordance (bar grows to the bright
      accent, `ew-resize` cursor, removal also delayed), drag right caps at 70% of the window,
      drag left stops where the calendar with paddings is fully visible without horizontal overflow.
- [ ] 1.2 Red run evidence recorded before any production edit.
- [ ] 1.3 Red-first e2e scenario for S8: main pane's computed `overflow-x` is hidden and horizontal
      wheel input cannot scroll it over an unbreakable-token block.

## 2. Renderer implementation

- [ ] 2.1 Resizer element in the shell (sibling of the aside, hidden when closed) + width state and
      the `--sidebar-w` plumbing on the aside; `.sidebar-inner{width:inherit}` tracking.
- [ ] 2.2 Affordance CSS: 2px transparent bar → 6px #e8590c band on hover/drag, transitioned
      `width/background-color .25s ease .5s` both ways, `cursor:ew-resize`, hit zone un-delayed.
- [ ] 2.3 Drag mechanics: pointer capture, live clamped width (cap = 70% window, min = inner padding
      + calendar min-content measured at drag start), transition disabled while dragging,
      touch-action none, release on up/cancel.
- [ ] 2.4 S8: `main{overflow-x:hidden}`, expanded-block overlay `overflow:hidden auto`.

## 3. Verification gates on the branch

- [ ] 3.1 Focused new spec green; red evidence from task 1.2 matches the targeted defects.
- [ ] 3.2 Standing guards stay green: app-shell suite (slide toggle, nav bar), session-restore
      sidebar tests, journal/navigation suites.
- [ ] 3.3 Full chain (build:web BEFORE test:desktop): BDD, full e2e, vitest (single known
      UPSTREAM_PARSER_ORACLE_MISSING), desktop, typecheck, build.
- [ ] 3.4 Commit on the branch; merge into `main` only on the operator's explicit word.
