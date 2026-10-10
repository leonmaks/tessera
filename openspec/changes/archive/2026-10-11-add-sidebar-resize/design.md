# Design — add-sidebar-resize

Operator requirement (verbatim, 2026-10-10): resizable left sidebar. Hovering the right boundary
makes it thick and brightly highlighted (color is my call), the thickness/highlight are applied and
removed smoothly with a 500ms delay, the horizontal-resize cursor shows; the boundary moves by
press-and-drag: left — down to the minimum width where the calendar with its horizontal paddings is
fully visible without creating a horizontal scrollbar, right — up to 70% of the total app window
width.

## Evidence gathered before booking

- Current shell: `.shell` wraps `<aside class="sidebar">` + `<main>`; sidebar width is a fixed CSS
  `268px` (`.sidebar-inner` also fixed at 268px so the close animation clips instead of squishing).
  `.sidebar{transition:width .22s ease}` animates the slide toggle; `.sidebar.closed{width:0}`.
- The calendar is `.calendar` inside `.sidebar-inner` (padding `30px 20px`, so 40px horizontal
  padding belongs to the panel itself); the calendar box adds its own `padding:10px` and 1px border,
  `box-sizing:border-box` globally.
- `overflow:hidden` on `.sidebar` clips content past the panel box, so an affordance hanging OUTSIDE
  the panel's right edge must not be a child of the aside (it would be clipped); the resizer lives
  in `.shell` instead.

## Decisions

- **S1 — Boundary affordance.** A dedicated handle `.sidebar-resizer` is a sibling of the aside,
  absolutely positioned across the boundary (14px hit zone straddling it, full shell height),
  always carrying `cursor:ew-resize`. Its visual bar (`::after`, centered on the boundary) is 2px
  and transparent at rest; hovered or dragged it becomes a 6px bright band. Accent color decision:
  **#e8590c** (saturated orange) — deliberately outside the muted sage palette so "яркий" is honest,
  with sufficient contrast on the light surfaces around both sides of the boundary.
  **Amended by the operator (second follow-up):** the accent is **sky-600** (Tailwind CSS v4,
  `oklch(58.8% 0.158 241.966)`); e2e pins the oklch components rather than an rgb re-serialization.
- **S2 — Delayed smooth transition (in AND out).** The bar transitions
  `width .25s ease .5s, background-color .25s ease .5s`; because the same rule covers both states,
  appearing AND disappearing are delayed 500ms then animate smoothly, exactly as worded. The HIT
  ZONE and CURSOR are NOT delayed (the affordance must be catchable immediately; only the visual
  grows lazily). While dragging, `.dragging` pins the shown state with zero delay so mid-drag
  pointer excursions never blink the bar off.
- **S3 — Width plumbing without breaking the slide toggle.** The aside gets an inline CSS variable
  `--sidebar-w` (fallback 268px) consumed by one appended rule `.sidebar{width:var(--sidebar-w,268px)}`
  (later than the base and media rules, so it wins by order at equal specificity). The existing
  `.sidebar.closed{width:0}` keeps winning over the var rule by specificity, so open/close keeps
  animating 0 ↔ the user's width. `.sidebar-inner` switches from fixed 268px to `width:100%` so
  the content tracks the user's width without overflowing the panel (the clip-not-squish trick only
  mattered for the animation; during drag the transition is disabled on the aside via
  `.dragging{transition:none}`).
- **S4 — Right cap.** During drag the width clamps at `Math.round(window.innerWidth * 0.7)`.
- **S5 — Left minimum from the calendar, measured, not hardcoded.** On `pointerdown` the minimum is
  computed synchronously: `.sidebar-inner` horizontal padding (from computed style) + the calendar's
  min-content border-box width, measured by momentarily setting `width:min-content` on the calendar
  and reading its bounding box (one synchronous reflow inside a single frame — never painted), then
  restoring. This is precisely «календарь с гориз. паддингами показывается полностью»: the calendar
  plus the panel's own inner padding never clip, and because the clamp holds, no horizontal
  scrollbar can appear on the document or the main pane.
- **S6 — Drag mechanics.** `pointerdown` on the handle records intent and calls
  `setPointerCapture`; `pointermove` applies the clamped width live (no rAF throttle needed — a
  style write per move event is what every resizer does and React batches); `pointerup`/`pointercancel`
  release. `touch-action:none` on the handle stops scroll gestures from stealing the drag. Clicking
  without moving is a no-op (the boundary already sits under the cursor).
- **S7 — Guardrails.** The handle renders only while the sidebar is open. No persistence: the
  operator asked for resizing, not remembering; width resets to 268px on reload like today. The
  main pane keeps `min-width:0`; the cap guarantee means `document.documentElement` never gains
  horizontal overflow. No keyboard/a11y resize contract is added (not requested; aria-label +
  separator role still describe the handle).
- **S8 — The main pane never scrolls horizontally (operator follow-up mid-carrier, verbatim: «Убери
  горизонтальный скролл в главной панели. Он не должен там появляться от слова совсем.»).** `main`
  currently sets only `overflow-y:auto`, which computes `overflow-x` to `auto` — any unbreakable
  token in a committed block produces a real horizontal scrollbar. Decision: `main{overflow-x:hidden}`
  (content wider than the pane clips instead of scrolling) and the same for the expanded-block
  overlay (`.block-row.max` moves to `overflow:hidden auto`), so no horizontal scrollbar exists in
  the main pane region at all. Observable pinned by e2e: computed `overflowX === 'hidden'` AND
  horizontal wheel input leaves `main.scrollLeft` at zero over an unbreakable-token block.
- **S9 — Zoom-space correctness (operator follow-up: «при зуме ин граница при клике отпрыгивает от
  мышки в сторону и ресайзится далеко от мышки»).** The root element carries CSS `zoom`; pointer
  events deliver `clientX` in the VISUAL viewport space while the sidebar width is a LAYOUT value
  that renders scaled by the zoom factor. Applying `clientX` verbatim renders the boundary at
  `clientX × zoom` — the observed jump. Decision: every drag conversion divides by the live root
  zoom (`getComputedStyle(documentElement).zoom`): the target width is `clientX / z`, the measured
  calendar minimum reads its rect through the same division, and the 70% cap divides too so the
  SIDEBAR occupies 70% of the window visually at any zoom. Pinned by e2e: at zoom 1.3 the released
  boundary sits within 2px of the released pointer.

- **S10 — Affordance timing revision (operator follow-up: «скорректируй время на появление/гашение
  цвета», финальное слово — «фейд 200мс без задержки»).** The bar transitions
  `width .2s ease, background-color .2s ease` in BOTH directions with NO transition delay. This
  supersedes the original «плавно с задержкой 500мс» wording and the S2 delayed rules; the hit zone
  and cursor behavior are unchanged.
- **S11 — Capacity-driven calendar strip (operator follow-up: «если влезает 1 календарь — один; 2 —
  текущий и следующий; 3 — предыдущий, текущий, следующий»; мотивация — сжимать один календарь
  «так себе»).** The calendar area becomes a flex strip of month boxes sharing ONE header: the
  singular `.cal-head span[aria-live="polite"]` keeps showing the base/cursor month in the exact
  existing format and ◀/▶ stay the only navigation buttons (standing journal pins assert their
  uniqueness and label text). Visible months by capacity k: 1 → [base]; 2 → [base, base+1];
  3 → [base−1, base, base+1], where k = clamp(floor((avail + gap)/(unit + gap)), 1, 3), avail =
  sidebar content width minus the panel's inner horizontal padding, gap = 8px, unit = one month's
  intrinsic width measured ONCE after mount: the `.cal-grid` probed with a single-frame
  `width:max-content` (the grid is `repeat(7,1fr)`, so only this probe reveals the intrinsic
  floor; probing the flexed `.calendar` box itself would be a no-op under `flex-basis:0`) plus
  the calendar box's own horizontal padding and borders. Every `.calendar` is an equal flex item
  (`flex:1 1 0;min-width:0`), so at the default 268px width the strip renders EXACTLY today's
  single full-width calendar (DOM shape preserved — all descendant locators hold), stationary
  months are never clipped (each item ≥ its min-content by construction), and during a live drag
  the count follows the width continuously with the base slot always visible. Each month box
  carries `data-journal-month="YYYY-MM"` for deterministic composition assertions. The S5 left
  minimum stays «один месяц влезает целиком» — numerically unchanged.
- **S12 — Accent, second operator amendment (2026-10-10, late follow-up):** the affordance color is
  **oklch(77.7% 0.152 181.912)** (Tailwind teal-300), superseding the sky-600 decision inside S1.
  Same rule as before: e2e pins the oklch components, not an rgb re-serialization.
- **S15 — Accent and thickness, third operator amendment (2026-10-11):** the affordance color is
  **rgb(89, 122, 97)** — the house sage of the logo (#597a61) — superseding teal-300, and the shown
  band is **3px** instead of 6px («толщину в 2 раза меньше»; the 2px transparent rest state stays,
  so the hover/drag band halves). The fade timing and all other mechanics are untouched. e2e now
  pins the exact computed rgb string and the exact 3px width.
- **S16 — Top bar hugs its content (operator follow-up: «уменьши вертикальный паддинг topbar
  py=2px», 2026-10-11).** The navigation bar's vertical padding drops from 8px to **2px** on both
  sides; `--topbar-height` follows the real rendered height — buttons 32 + padding 4 + bottom
  border 1 = **37px** (28+4+1 = **33px** at ≤480px) — because `.block-row.max` anchors its expanded
  overlay to that variable. Measured during the round: with `height:auto` the 1px `border-bottom`
  counts into the box, so an earlier buttons+padding-only estimate (36/32) was off by one — the
  same off-by-one a ±1 slack in a standing pin had hidden. The invariant «overlay starts below the
  bar» must survive the shrink automatically through the same var.
  Horizontal padding and every control inside the bar are untouched.
- **S13 — A title on every visible month (operator: «сделай заголовки к каждому месяцу — сейчас
  надписан только текущий»).** Each `.calendar` box in the strip carries its own visible month
  title (`cal-month-name`, the exact ru «месяц год» format) directly above its grid. The shared
  header keeps its structure and its standing pins — the singular `.cal-head span[aria-live]`
  still announces the cursor month with the same text (journal.spec asserts it verbatim) and ◀/▶
  stay the only navigation buttons — but the span becomes visually hidden, because otherwise the
  base month would be labelled twice (in the header AND in its own box). Playwright's `toHaveText`
  reads text nodes regardless of visual clipping, so all header pins hold untouched.
- **S14 — Settings screen (operator: формат дат журнала и строки «Локальный граф»/«Данные хранятся
  на этом компьютере» переезжают на страницу настроек; «ей пока нет — создай её, пока там просто
  складываем, затем упорядочим»; вызов — из меню «Ещё» → «Настройки»).** A fourth route kind
  `settings` enters the closed domain route table (`/settings` literal in `parseRoute`, `/settings`
  in `hrefFor`); because trust = `isFirstPartyPath`, the desktop shell trusts the address through
  the same predicate with no separate allowlist edit. The More menu's «Настройки» entry changes
  from an inert disabled button to a first-party link. The screen itself is a minimal stack
  (`.settings`, mirroring `.pages-index` scaffolding): the journal date format select (same
  aria-label and same v2-settings persistence, so open day pages restyle through the identical
  handler) and the storage facts block («Локальный граф» + «Данные хранятся на этом компьютере»)
  that LEAVES the sidebar footer. Ordering/visual organization is explicitly deferred by the
  operator. The activation supersedes the standing app-shell pin «the More menu holds export and
  the inert settings entry»: within this change that pin is rewritten to assert the live entry
  (enabled link to /settings) plus the navigation itself, intent — menu structure, dismissals,
  export — preserved.

## Out of scope

- Persistence of the chosen width across reloads (operator did not ask; layout store untouched).
- Keyboard-driven resize, double-click reset, right-sidebar resizing.
- Mobile breakpoints: the handle works wherever the sidebar is open; no special small-screen rules.
