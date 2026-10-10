# Tasks — add-app-shell-nav-bar

## 1. Scenarios before code

- [ ] 1.1 Write `tests/e2e/app-shell.spec.ts` covering every delta scenario below (placement, groups,
      toggle slide + persistence, search reveal+focus, back/forward, independent scrolling, More menu
      groups/divider/export/inert entry, inert right toggle) and mark it the red baseline.
- [ ] 1.2 Red-first unit test `tests/unit/layout-store.test.ts` for the layout preference decode
      (default open; malformed payload degrades to default; round-trip).

## 2. Renderer implementation

- [ ] 2.1 `apps/web/src/layout.ts`: encode/decode of the persisted sidebar-visibility preference.
- [ ] 2.2 `apps/web/src/icons.tsx`: six inline SVG icon components (D3).
- [ ] 2.3 `apps/web/src/main.tsx`: move `.topbar` out of `main`, compose left/right button groups, wire
      toggle state + persistence, history back/forward, search reveal+focus, More dropdown with the two
      groups; relocate «Экспорт страницы», remove «↓ Markdown» from the article toolbar; disabled right
      toggle and disabled «Настройки» (D2/D6–D9).
- [ ] 2.4 `apps/web/src/style.css`: shell column + viewport lock, pane overflows, sidebar width
      transition with fixed-width inner wrapper, reduced-motion opt-out, dropdown styles, breakpoint
      rework (D1/D5/D9).

## 3. Verification gates on the branch

- [ ] 3.1 Focused e2e: `app-shell.spec.ts` green; red re-check by stashing the renderer changes is only
      meaningful while the change is uncommitted (record the red run log in the worktree `dist/`).
- [ ] 3.2 `caret-activation-reset.spec.ts` ×2 stays green (editing-pass guard under the new shell).
- [ ] 3.3 Full `pnpm test:e2e --workers=1 --retries=0` (67+ passed, only the known skip), `pnpm test`
      (single known `UPSTREAM_PARSER_ORACLE_MISSING`), `pnpm test:bdd`, `pnpm typecheck`,
      `pnpm build:web` — sequentially, never concurrently.
- [ ] 3.4 Commit on the working branch; merge into `main` only on the operator's explicit word.

## 4. Spec sync

- [ ] 4.1 After all exit criteria pass: sync the editor-ui delta into the main spec and archive the
      change (operator-controlled checkpoint).
