# Design — refine-zoom-and-journal-pages

Operator requirements, verbatim structure (2026-10-10):

Общее:
1. Zoom реализован отвратительно. Реализуй полноценный зум с корректным пересчётом размеров,
   пропорций и размещением элементов.

На странице /journal:
2. Паддинги: левый = 28px, остальные = 20px.
3. Растяни страницу на всю ширину и высоту (с учетом п.1) — сейчас справа пустота.
4. Непосредственно под журналом: «<кнопка с шевроном> Раскрыть всё». Нажатие на кнопку раскрывает
   все страницы в журнале. Иконку шеврона посмотри в Logseq. Размер иконки = 40px.
5. Слева от названия каждой страницы должна быть <кнопка с шевроном> (размер 22px), нажатием на
   которую можно раскрывать/скрывать контент. Страницы. По умолчанию — скрыто.
6. Слева от названия страницы (даты) — вставь иконку календаря (см. Logseq).

На странице /journal/YYYY-MM-DD:
7. Паддинги: левый = 28px, остальные = 20px.
8. В начале названия страницы (слева от даты) — вставь иконку календаря (см. Logseq).
9. Все блоки выровняй влево: кнопка bullet должны быть выровнена по левому краю (28px).
10. Шевроны слева от блоков (там где есть) сделай размером 22px. Они должны размещаться левее
    кнопки bullet (левее границы 28px).
11. Блоки редактора после ухода с них фокуса теряют форматирование. Форматирование возвращается
    после перехода в блок. Форматирование должно быть одинаковым в режиме редактирования и
    просмотра.

## Evidence gathered before booking (probe, Edge 150 channel, 1280×720)

- At zoom 1.3 the app element renders **936 px tall** in a 720 px viewport (`100vh` is not divided by
  root zoom in this engine family) — with `body{overflow:hidden}` the bottom of the shell is clipped;
  at 0.7 the shell is 504 px tall and leaves a dead band. Horizontal proportions are correct
  (`.nav-btn` 32→41.6→22.4 px, block rows track ×zoom, no horizontal overflow).
- Wheel: 12 events of deltaY=25 (trackpad-style glide) moved the level by the clamped equivalent of
  twelve full steps — every event fires `applyZoom(±0.1)`.
- Click→caret mapping measured end-to-end at zoom 1 / 1.3 / 0.7 over an unwrapped text: logical
  caret offset identical (4/4/4) — the caret defect class is absent; nothing to fix there.

## Decisions

- **Z1 — Contract unchanged, defects fixed inside it.** The zoom contract pinned by
  `tests/e2e/zoom.spec.ts` and `tests/desktop/session-zoom.spec.ts` stays: CSS `zoom` on
  `<html>`, renderer-owned level, 0.1 grid in [0.5..2.0], settings store v2, Ctrl+wheel and
  Ctrl+=/-/0 gestures, export bytes untouched by zoom. No mechanism switch (native Electron
  zoomFactor would invalidate those pins without observable gain).
- **Z2 — Viewport-unit replacement by a percentage chain.** Probe refinement: under root zoom this
  engine family DIVIDES percentage heights of `html` by the zoom (computed 553.85px = 720/1.3), but
  viewport (`vh`) units bypass that division (the observed 936px clip). Therefore every viewport-lock
  length moves from `vh` onto the percentage chain `html,body,#root{height:100%}` +
  `.app{height:100%}` (replacing both the base `min-height:100vh` and the shell override
  `height:100vh`; `min-height` dropped where height wins) — `#root` is the previously missing link
  between body and the app element. The `100vh` sidebar rule stays dead (the later
  `position:static;height:auto` override wins everywhere), and the empty-state margin leaves `vh` for
  fixed values so it stops scaling twice. No custom property needed and `applyZoom` keeps writing
  exactly what it wrote before (level only). Fixed-position overlays need no change: their px insets
  scale with zoom exactly like the topbar they avoid, and zero insets anchor to the real viewport
  edges (verified by probe geometry).
- **Z3 — Wheel accumulation.** The wheel handler accumulates `deltaY` (×16 when `deltaMode` is lines)
  into a bounded register and issues one `applyZoom(step)` per accumulated 120 units, leftover kept
  for the next tick. A classic mouse notch (120) remains exactly one 0.1 step — the existing pins
  (three `mouse.wheel(0,120)` → ≥0.05 change) hold — while micro-deltas glide instead of slamming
  into the clamp.
- **J1 — Feed geometry.** `.journal-feed` splits from the shared `.pages-index` rule:
  `padding:20px 20px 20px 28px`, no max-width, `min-height:100%` so the pane owns the full width and
  height (operator points 2–3). `.pages-index` keeps its current geometry (out of scope).
- **J2 — Entry collapse state.** Renderer view state only: a `Set<string>` of expanded day UUIDs,
  default empty (point 5: «По умолчанию — скрыто»), never persisted and never sent to the graph. The
  expanded entry shows its existing first-line preview list; the 4-item cap drops because showing a
  truncated list behind an explicit unfold reads as a bug.
- **J3 — Expand-all control.** Under the «Журнал» title: button with a 40px double-chevron glyph;
  label «Раскрыть всё» → opens every entry, and when everything is already open the same control
  reads «Свернуть всё» and closes them (Logseq's toggle affordance); `aria-expanded` carries the
  state.
- **J4 — Entry fold buttons.** Each entry header becomes [22px chevron fold] [calendar icon + date
  link] [блоков: N]. Fold chevron points right collapsed / down expanded, `aria-expanded` +
  «Раскрыть/Свернуть страницу за <date>» labels. The `.feed-day` link keeps its class/href so
  navigation pins stay untouched.
- **J5 — Calendar glyph.** One inline SVG calendar component (Logseq-flavoured: sheet with binding
  ticks), used at 18px inside feed date links and 26px before the static day title (point 8);
  decorative, the date text remains the accessible name.
- **G1 — Day/page padding.** `.document{padding:20px 20px 20px 28px}` (point 7). Ordinary pages share
  the component deliberately: one gutter geometry everywhere, no forked rules per namespace.
- **G2 — Bullet at the left edge.** The fold button leaves the flex flow:
  `.fold{position:absolute;left:<depth·26−26>px;top:7px;width:22px;height:22px}` — the row box keeps
  starting at the document's 28px content edge, so the bullet button is the first flow item and its
  left edge lands exactly on the 28px boundary at depth 0 (point 9). Nested rows indent via the
  existing `paddingLeft`, and each row's fold hangs `-26px` relative to its own row, i.e. strictly
  left of that row's bullet at every depth (point 10).
- **G3 — Fold chevron glyphs.** The fold renders an SVG chevron (right collapsed, down expanded)
  sized 22px inside the 22px button; leaf blocks keep the disabled button with no glyph (the
  aria-label and enabled-state contract is unchanged, all existing locators hold).
- **R1 — Read-only rich rendering.** New pure module `apps/web/src/rich-readonly-view.tsx` maps the
  canonical rich document AST to React elements inside the SAME wrapper div
  (`rich-block rich-readonly`, `data-block`, `role="textbox"`, `aria-label="Текст блока"`,
  activation handlers): marks bold/italic/strike/highlight/colors/font → semantic tags or styled
  spans via React style objects, heading level via the domain fontSize thresholds, hardBreak → `<br>`,
  editor-native but schema-opaque containers (bulletList/orderedList/listItem/blockquote/codeBlock/
  horizontalRule) render as their natural tags, domain columns/table/details render structurally,
  unknown opaque nodes fall back to the plain-preserving recursive walk. No `dangerouslySetInnerHTML`,
  no new dependency; empty blocks keep the single-space fallback and the min-height.
- **R2 — Caret accounting over rich DOM.** `caretInsideText` charges one logical character per
  `<br>` (the `\n` of the plain projection). The residual bound — multi-top-level-paragraph blocks
  charge one char per paragraph boundary in the projection but not in the walker — is the same
  documented limitation `textOffsetToPosition` already carries; the product's own keys never create
  that shape (Enter = hard break inside the one canonical paragraph).
- **R3 — Formatting parity pins.** Red-first e2e: bold applied via the toolbar survives blur with
  computed font-weight ≥ 600, italic survives with font-style, an H1 keeps heading semantics, and a
  script-tag payload typed into the block stays literal text (no HTML injection through the view).
- **R4 — Formatting discriminator (gate repair, BDD round).** The first implementation rendered
  every schema-valid document structurally; that broke three standing shipped contracts
  (interior-edit, caret-stability click targeting, cross-shell): they pin `firstChild` of
  `[data-block]` to ONE text node holding the exact `\n`-separated content, and ProseMirror-shaped
  DOM (`<p>`/`<br>`) dissolves both the text node and the whitespace at line boundaries. Decision:
  `RichReadonlyView` engages only when the document carries real formatting (marks, non-paragraph
  blocks, paragraph align/style attrs, embedded references); documents of bare paragraphs and hard
  breaks stay on the raw-text projection with `white-space:pre-wrap`, which also restores the
  visual line separation (the original req-11 defect) without violating the pinned DOM shape. The
  «мягкий перенос» scenario pins the observable (`\n` preserved in textContent + ≥2 rendered line
  boxes), not the `<br>` element.
- **G1a — Symmetric-gutter pin superseded (full-e2e gate repair).** `block-layout.spec.ts` pinned
  the editor's left gutter to the navigator calendar's gutter (symmetric 20px) from an earlier
  carrier. The operator's point 7 explicitly sets an asymmetric 28px left / 20px other-side
  geometry, and G1 shares it with ordinary pages. The old symmetric assertion is replaced by the
  documented new geometry (padLeft=28, padRight=20); its actual intent — column spans the window,
  no fixed maximum, nesting indentation visible — remains asserted.

## Out of scope

- Right sidebar surface, Settings screen, per-block sync indicators (deferred by operator).
- Mobile breakpoints keep their existing paddings (operator points speak desktop).
- The zoom mechanism, grid, bounds, persistence and gesture keys (pinned contracts unchanged).
