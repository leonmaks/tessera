# Proposal: add-autosave-session-restore-zoom

## Why

Operator walkthrough 2026-10-08 (requirements 4 and 6, explicitly deferred by the archived
`fix-rich-save-boundary-and-layout` carrier to this handoff): every edit needs an explicit commit and
closing asks save/cancel/discard, so saving never feels immediate; nothing is restored after closing or an
OS reboot (window geometry, page, selection, focus, scroll, drafts all reset); there is no Ctrl+wheel zoom
and no persisted settings at all. The operator directive is verbatim: «немедленное сохранение без
подтверждений», «полное восстановление состояния 1-в-1», «зум Ctrl+колесо». This carrier delivers exactly
that scope.

## What Changes

- Automatic promptless persistence of block drafts (idle debounce + pre-command and close flush) through the
  existing semantic `block.content.set` command; explicit Ctrl+Enter/Ctrl+S paths stay supported without
  double commits.
- Close path without any confirmation dialog: bounded automatic flush, clean exit when acknowledged; a
  failed/rejected flush keeps the window with drafts and now also explains itself natively. Replaces the
  current save/cancel/discard prompt (see Product decision).
- Full session restore from persistent profile storage: window bounds, zoom, last page, collapsed set,
  selection, expanded block, scroll, caret target and unacknowledged draft text; graceful degradation for
  stale references.
- Ctrl+wheel/pinch zoom plus menu zoom controls bound to one persisted zoom setting restored on launch;
  graph content and Markdown export bytes unaffected.

## Product decision (breaking surface change, registered here)

The MODIFIED `Desktop failures and closing preserve user control` requirement removes the save/cancel/discard
prompt that `openspec/specs/desktop-cli-runtime/spec.md` has required since Phase 11. Operator directive of
2026-10-08 is the explicit product decision; upstream DB-Logseq behaves the same way (edits persist
automatically and closing does not prompt — source inspection of the pinned baseline `be800f17`, recorded as
inspection only, no executable parity claim). Safety replaces choice: content is auto-persisted continuously,
and a close that cannot be acknowledged visibly refuses to discard anything.

## Impact

- `apps/web/src/**`: autosave scheduler, session snapshot codec/restore, renderer-side zoom owner.
- `apps/desktop/**` + `packages/desktop-cli-runtime/src/**`: dialog-free close flow, window-bounds
  persistence, zoom forwarding/menu rewiring, pure policy helpers (zoom clamp, bounds sanitizer).
- Specs: `desktop-cli-runtime` 1 MODIFIED + 2 ADDED; `editor-ui` 1 MODIFIED + 1 ADDED (the MODIFIED target
  is «A rejected block save is reported with its reason», whose «save/cancel/discard close choice remains
  available unchanged» clause and «chooses to save» step would otherwise contradict the dialog-free close
  after sync) (sync at archive time only).
- Tests: red-first units/property/e2e/desktop/BDD per tasks §1; neighboring suites §3.
- Frozen facts measured now: close flow `apps/desktop/src/main.ts:35-49` shows the dialog at :40; reply
  contract `replySchema` :17; renderer drafts `apps/web/src/main.tsx` (`pending` map, `commitAll`, unload
  guard); window created at fixed 1280×850 (`main.ts:83`); menu zoom uses native roles (:96); no settings
  or session storage exists anywhere except the collapsed-set localStorage key.
- Evidence class: local suites; no new upstream-execution parity; `docs/COMPATIBILITY-MATRIX.md` untouched;
  deviations `TESSERA-LOCAL-COLLAPSE` / `TESSERA-RICH-BLOCK-KEYBOARD` untouched; UPSTREAM_PARSER_ORACLE_MISSING
  stays the only permitted red.
- Out of scope: sync/remote surfaces, multi-window, native OS session APIs, rich-fidelity features,
  password/vault concerns, autosave of content the graph rejects beyond keeping it editable.
