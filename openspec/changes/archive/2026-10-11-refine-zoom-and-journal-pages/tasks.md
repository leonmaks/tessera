# Tasks — refine-zoom-and-journal-pages

## 1. Scenarios before code

- [x] 1.1 Red-first `tests/unit/rich-readonly-view.test.ts`: mapper output for marks/heading/hardBreak/
      editor-native list containers/opaque walk; script markup never becomes an element.
- [x] 1.2 Red-first `tests/e2e/zoom-layout.spec.ts`: shell height == inner height at 1.3 and 0.7,
      wheel accumulation pin (12×25 → two steps), caret-at-zoom pin.
- [x] 1.3 Red-first `tests/e2e/journal-feed-layout.spec.ts`: paddings 28/20, full pane width,
      default-collapsed entries, per-entry fold, «Раскрыть всё»/«Свернуть всё», calendar glyphs.
- [x] 1.4 Red-first `tests/e2e/day-page-layout.spec.ts`: paddings 28/20 on `.document`, calendar icon
      in the day title, top-level bullet left edge at 28px, 22px fold strictly left of its bullet.
- [x] 1.5 Red-first `tests/e2e/block-view-formatting.spec.ts`: bold/italic/heading/line breaks survive
      blur; script payload stays literal text.

## 2. Renderer implementation

- [x] 2.1 `apps/web/src/icons.tsx`: ChevronIcon (right/down), ChevronsDownDoubleIcon (40px), Calendar
      Icon (size prop, 18/26 uses) — inline SVG, no new dependency (design J5/G3).
- [x] 2.2 Zoom fixes inside the pinned contract: percentage height chain `html,body,#root{height:100%}`
      with `.app{height:100%}` replacing both `100vh` rules and the empty-state margin; wheel
      accumulator with WHEEL_TICK=120 and line-mode scaling (Z2/Z3).
- [x] 2.3 Journal feed: split `.journal-feed` geometry (padding, no max-width, min-height), entry head
      [fold 22px][calendar+date link][count], collapsed-by-default view state set, «Раскрыть всё» /
      «Свернуть всё» toggle under the title, drop the 4-item preview cap (J1–J4).
- [x] 2.4 Day/page canvas: `.document` padding 28/20; calendar icon before the static day title;
      fold button absolutely positioned into the left margin (depth-aware), chevron SVG glyphs,
      bullet as first flow item (G1–G3).
- [x] 2.5 Read-only rich view: new `apps/web/src/rich-readonly-view.tsx`; RichBlock renders it inside
      the unchanged wrapper; `caretInsideText` charges `<br>` as one logical character (R1/R2).

## 3. Verification gates on the branch

- [x] 3.1 Focused new specs green (unit + four e2e files), red run evidence recorded before the fix.
- [x] 3.2 Standing guards stay green: `zoom.spec.ts`, `session-zoom.spec.ts` (desktop), app-shell ×2,
      caret fixtures ×2, journal/navigation suites.
- [x] 3.3 Full chain via PowerShell per-step capture (build:web BEFORE test:desktop): BDD, full e2e,
      vitest (single known UPSTREAM_PARSER_ORACLE_MISSING), desktop, typecheck, build.
- [x] 3.4 Commit on the branch; merge into `main` only on the operator's explicit word
      (word received 2026-10-11).

## 4. Spec sync

- [x] 4.1 After all exit criteria pass: sync the editor-ui delta into the main spec and archive the
      change (operator checkpoint executed 2026-10-11: main-spec sync validated 21/0, then archived).
