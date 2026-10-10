# Design — add-app-shell-nav-bar

Operator requirements, verbatim structure (2026-10-10):

1. Самая верхняя горизонтальная панель меню (системное Electron) — не трогаем.
2. Ниже — горизонтальная панель навигации (сейчас breadcrumbs и справа статус «Все изменения
   сохранены»). Она должна быть: 1) на всю ширину приложения (над левым сайдбаром, см. Logseq);
   2) левая группа кнопок с иконками (прибиты влево, иконки как у Logseq) слева-направо: Toggle left
   sidebar, Go back, Go forward, Search; 3) правая группа (прибита вправо, иконки как у Logseq)
   справа-налево: Toggle right sidebar, More (выпадающее меню из двух групп через горизонтальный
   разделитель: сверху «Export page» — то, что сейчас «↓ Markdown», снизу «Настройки»; пока всё,
   дальше набиваем).
3. По «Toggle left sidebar» сайдбар скрывается/открывается — плавный выезд слева.
4. Левый сайдбар скроллится независимо, со своей полосой прокрутки (если нужна).
5. Главная панель скроллится независимо, со своей полосой прокрутки (если нужна).
6. Правый сайдбар пока не делаем — отдельным циклом.

Operator decisions taken at booking (ask_user_question, 2026-10-10):

- «Toggle right sidebar» until its cycle: **неактивная кнопка** (disabled, видна в ряду, место
  зафиксировано).
- Пункт «Настройки»: **неактивный пункт** (виден в нижней группе меню, клик ничего не делает).

## Decisions

- **D1 — Shell topology.** `.app` becomes `display:flex; flex-direction:column; height:100vh`
  (replacing `min-height:100vh` body-flow scrolling). Row one is the full-width nav bar; row two is
  `.shell{display:flex;flex:1;min-height:0}` holding `aside.sidebar` and `main`. `main` gains
  `overflow-y:auto; min-width:0` so the document pane owns its scrollbar; the sidebar keeps
  `overflow-y:auto` and now scrolls inside a viewport-locked shell instead of being
  `position:sticky;height:100vh`. `--topbar-height` stays the single source for the bar's height; the
  expanded-block overlay (`.block-row.max`, `inset: var(--topbar-height) 0 0 0`) continues to work
  unchanged because the bar still spans everything.

- **D2 — Nav bar composition.** `<header class="topbar" role="banner">` is moved out of `main` to the
  app root, structured as `nav-left · breadcrumb · save(status) · nav-right` with `.spacer` flex rules
  pinning the groups to the edges. Left group order: Toggle left sidebar («Показать/скрыть левый
  сайдбар», aria-pressed), Go back («Назад»), Go forward («Вперёд»), Search («Поиск»). Right group
  order: Toggle right sidebar («Показать/скрыть правый сайдбар», `disabled` per operator decision),
  More («Ещё», `aria-haspopup="menu"` + `aria-expanded`). Breadcrumbs and the save status keep their
  existing markup and roles.

- **D3 — Icons.** New module `apps/web/src/icons.tsx`: stroke-based inline SVGs (16–18 px,
  `stroke="currentColor"`, no external assets, no new dependency) matching the referenced Logseq
  shapes: panel-left, arrow-left, arrow-right, magnifier, panel-right, horizontal dots. Decorative:
  `aria-hidden="true"`, the buttons carry the Russian labels.

- **D4 — Sidebar visibility store.** New pure module `apps/web/src/layout.ts` (mirror of
  `settings.ts`): key `tessera.layout.v1`, payload `{ version: 1, sidebarOpen: boolean }`,
  tolerant decode (anything malformed ⇒ default open) so a corrupted store degrades silently like the
  settings store does. Chosen over a settings v3 bump on purpose: visibility is layout state, not an
  editor setting, and keeping it separate avoids a registered settings-schema change in this carrier.
  Unit-pinned in `tests/unit/layout-store.test.ts`.

- **D5 — Slide animation.** The sidebar animates `width` (268px ⇄ 0) with `transition: width .22s
  ease`; padding and border collapse with it. Its content sits in a fixed-width inner wrapper so text
  never reflows mid-slide. `prefers-reduced-motion: reduce` disables the transition. The toggle button
  carries `aria-expanded`.

- **D6 — Search button.** Always opens the sidebar first if hidden, then focuses the search input
  (`document.querySelector('[aria-label="Поиск"]')` focus after the reveal; e2e asserts the focused
  element within a timeout rather than instantly).

- **D7 — History controls.** Back/forward call `window.history.back()/forward()`; the router already
  drives views from popstate, and `navigation.spec.ts` already pins that traversal restores the
  addressed view. Buttons stay enabled at the history edges (no reliable can-go-back signal exists;
  pressing at an edge is a harmless no-op).

- **D8 — More menu.** Controlled dropdown on the More button: `<div role="menu">` positioned under the
  right group, containing `<hr role="separator">` between `<div role="group">` blocks. Top group:
  «Экспорт страницы» — the same `exportPage()` call (markdown download), menu closes after firing.
  Bottom group: «Настройки» — `disabled` menu item per operator decision. Closes on outside click,
  Escape, and after choosing export. Export leaves the article toolbar («↶ Отменить / ↷ Повторить»
  remain there).

- **D9 — Breakpoints.** `@media(max-width:760px)` keeps its paddings; `@media(max-width:480px)` drops
  the old `display:block` whole-page flow and adapts the new shell (sidebar overlays full height when
  open, bar height 40px). No behavior contract changes on mobile beyond the desktop ones.

- **D10 — Verification order.** BDD/e2e first (`tests/e2e/app-shell.spec.ts`), unit test for the
  layout store red-first, then markup/CSS implementation; the caret fixture
  (`caret-activation-reset.spec.ts`) must stay green as the anti-regression guard for the editing pass
  while the shell underneath is rebuilt. Measured placement assertions use bounding boxes (bar top at
  viewport top, width = viewport width, sidebar top ≥ bar bottom) instead of style inspection.

### Second operator iteration (2026-10-10, same active change)

- **D11 — Bar sizing.** No fixed height on `.topbar`: `padding: 8px 16px`, the height follows from the
  32px buttons (48px total). `--topbar-height` becomes 48px (44px at ≤480px where buttons are 28px) so
  `.block-row.max` keeps overlaying exactly below the bar.
- **D12 — Breadcrumbs into the document header.** The breadcrumb element leaves the bar and takes the
  «СТРАНИЦА» eyebrow's place above the page title (branch-root link + document display title, journal
  days formatted per the date setting). The block-count span of the old eyebrow is dropped with it;
  listing/not-found screens have no breadcrumbs.
- **D13 — Save status.** The idle label «Все изменения сохранены» is removed (operator decision; global
  sync lights return later as per-block фонарики — deferred, not scoped here). The `.save` live region
  stays only for transient states: «Сохранение…» while unacknowledged writes exist, «Загрузка…» before
  the graph first answers; empty when idle; failures keep surfacing through the existing `role="alert"`
  banner in the main pane. The ~85 test anchors flip mechanically from asserting the label to asserting
  silence via a shared helper (`awaitSaved`).
- **D14 — Right group order.** Left-to-right: More, then Toggle right sidebar (still disabled).

## Out of scope

Right sidebar surface and its toggle behavior beyond the inert button (operator point 6); the Settings
screen behind the inert menu entry; any change to the system Electron menu; content of the More menu
beyond the two named entries; per-block sync indicators (фонарики) — explicitly deferred by the
operator to a later discussion.
