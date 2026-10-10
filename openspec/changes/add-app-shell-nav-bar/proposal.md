# Proposal — add-app-shell-nav-bar

## Why

The operator reworked the app-level layout contract for the web shell (2026-10-10, verbatim requirements
recorded in `design.md`): the horizontal navigation bar must span the full application width ABOVE the left
sidebar (as in Logseq), carry icon button groups on both ends, the left sidebar must collapse with a smooth
slide and panes must scroll independently. Today `.topbar` (breadcrumbs + save status) lives INSIDE `main`
next to `aside.sidebar` in one flex row, so the bar stops at the sidebar's right edge; the main column
scrolls the whole document body rather than its own pane; there is no sidebar toggle, no history navigation
controls, no search entry point in the bar, and page export lives as a plain toolbar button inside the page
article.

## What Changes

- Restructure the shell into a column: full-width navigation bar on top, below it a row of [left sidebar |
  main pane], each pane scrolling independently under a viewport-locked shell.
- The navigation bar hosts breadcrumbs and the save-status role="status" in the middle, an icon group
  pinned left (Toggle left sidebar, Go back, Go forward, Search) and a group pinned right (Toggle right
  sidebar — inert until the dedicated cycle, More — dropdown menu).
- The More dropdown menu carries two groups separated by a divider: «Экспорт страницы» (the existing
  markdown export, relocated from the article toolbar) and «Настройки» (an inert entry reserved for the
  settings cycle). The «↓ Markdown» button leaves the article toolbar.
- The left sidebar toggles with a smooth slide, and its visibility survives a reload (renderer-owned
  layout preference store, mirror of the zoom/settings pattern).
- The Search button reveals the sidebar if hidden and focuses its search field. Go back / Go forward ride
  the existing pushState/popstate router.
- Icons are inline SVG components in the spirit of Logseq's panel/arrows/magnifier/panel-right/dots.
- The right sidebar itself is explicitly OUT of scope (operator point 6: «Правый Сайдбар пока не делаем.
  Отдельным циклом.»).

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `editor-ui`: the application shell gains a full-width navigation bar, a collapsible left sidebar with a
  persisted state, independent pane scrolling, and a More menu that owns page export and the settings
  entry point.

## Impact

Renderer-only: `apps/web/src/main.tsx` (shell markup, menu behavior, search focus, history controls),
`apps/web/src/style.css` (shell grid, animation, menu, reworked breakpoints), new `apps/web/src/icons.tsx`,
new renderer layout-preference module + its unit test, and a new e2e fixture `tests/e2e/app-shell.spec.ts`.
No graph, worker, protocol or persistence changes; the editing-pass guarantees from `24dd493` are guarded
by keeping the caret fixture green. The system Electron menu bar is untouched (operator point 1).
