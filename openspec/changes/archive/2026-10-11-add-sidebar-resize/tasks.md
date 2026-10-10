# Tasks — add-sidebar-resize

## 1. Scenarios before code

- [x] 1.1 Red-first `tests/e2e/sidebar-resize.spec.ts`: hover affordance (bar grows to the bright
      accent, `ew-resize` cursor, removal also delayed), drag right caps at 70% of the window,
      drag left stops where the calendar with paddings is fully visible without horizontal overflow.
- [x] 1.2 Red run evidence recorded before any production edit.
- [x] 1.3 Red-first e2e scenario for S8: main pane's computed `overflow-x` is hidden and horizontal
      wheel input cannot scroll it over an unbreakable-token block.
- [x] 1.4 Red-first e2e for S9 (boundary tracks the pointer at zoom 1.3, ±2px) and the operator's
      sky-600 accent replacing the delegated orange.
- [x] 1.5 Red-first e2e for S10 (affordance reaches full/empty within ~400ms — no delay) and S11
      (capacity strip: 1/2/3 months by width, composition base±1, default DOM identity).
- [x] 1.6 Red-first for the third follow-up round: teal-300 accent components in the hover pin,
      per-month visible titles in the capacity pin, `tests/e2e/settings.spec.ts` (menu entry opens
      `/settings`; format control restyles a day without graph writes and persists; storage facts
      moved off the sidebar), the reworked journal display-format path, and domain route cases for
      `/settings` in `tests/unit/app-routes.test.ts`.
- [x] 1.7 Red-first for S15: the hover pin expects exactly rgb(89, 122, 97) and exactly a 3px band.
- [x] 1.8 Red-first for S16: the top bar's computed vertical padding is exactly 2px, its rendered
      height follows its content (37px = 32 buttons + 4 padding + 1 bottom border; 33px ≤480px)
      and `--topbar-height` stays in step.

## 2. Renderer implementation

- [x] 2.1 Resizer element in the shell (sibling of the aside, hidden when closed) + width state and
      the `--sidebar-w` plumbing on the aside; `.sidebar-inner{width:100%}` tracking.
- [x] 2.2 Affordance CSS: 2px transparent bar → 6px #e8590c band on hover/drag, transitioned
      `width/background-color .25s ease .5s` both ways, `cursor:ew-resize`, hit zone un-delayed.
- [x] 2.3 Drag mechanics: pointer capture, live clamped width (cap = 70% window, min = inner padding
      + calendar min-content measured at drag start), transition disabled while dragging,
      touch-action none, release on up/cancel.
- [x] 2.4 S8: `main{overflow-x:hidden}`, expanded-block overlay `overflow:hidden auto`.
- [x] 2.5 S9: divide drag targets, calendar-min rects and the 70% cap by the live root zoom.
- [x] 2.6 Accent color → oklch(58.8% 0.158 241.966) (sky-600) in the affordance rule.
- [x] 2.7 S10: affordance transition retimed to `.2s ease` with NO delay in both directions.
- [x] 2.8 S11: calendar area refactored into a capacity-driven flex strip (shared single header,
      equal flex month boxes, unit probe, k = clamp(...,1,3), shifts 1→[base], 2→[base,+1],
      3→[base−1,base,+1], `data-journal-month` markers).
- [x] 2.9 S12: affordance color → oklch(77.7% 0.152 181.912) (teal-300) in CSS and in the e2e pin.
- [x] 2.10 S13: visible per-box month titles (`cal-month-name`) + visually hidden header label.
- [x] 2.11 S14: `settings` route kind in the domain table; More-menu entry becomes a first-party
      link; minimal `.settings` screen with the journal-format select and the storage block;
      sidebar drops its format select and footer lines.
- [x] 2.12 S15: affordance color → rgb(89, 122, 97) and shown band 6px → 3px.
- [x] 2.13 S16: `.topbar` vertical padding 8px → 2px; `--topbar-height` follows the real rendered
      height incl. the 1px bottom border: 48px → 37px (44px → 33px at ≤480px).

## 3. Verification gates on the branch

- [x] 3.1 Focused new spec green; red evidence from task 1.2 matches the targeted defects.
- [x] 3.2 Standing guards stay green: app-shell suite (slide toggle, nav bar), session-restore
      sidebar tests, journal/navigation suites.
- [x] 3.3 Full chain (build:web BEFORE test:desktop): BDD, full e2e, vitest (single known
      UPSTREAM_PARSER_ORACLE_MISSING), desktop, typecheck, build.
- [x] 3.4 Commit on the branch; merge into `main` only on the operator's explicit word.
