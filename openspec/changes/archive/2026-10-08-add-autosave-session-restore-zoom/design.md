# Design: add-autosave-session-restore-zoom

## Context

Measured on HEAD `0b28a6f` against `upstream/baseline.json` (Logseq `be800f17`, PINNED):

- Close path: `apps/desktop/src/main.ts` `requestClose()` (:35-49) inspects drafts, shows the
  save/cancel/discard `showMessageBox` (:40) and routes through `closeDecision`
  (`packages/desktop-cli-runtime/src/desktop-policy.ts:7-11`), which returns false whenever the renderer
  reports `saved === false` — the operator's «Сохранить не закрывает приложение» end-to-end.
- Drafts live only in memory: `apps/web/src/main.tsx` `pending` Map + `dirtyCount`; commits happen on
  Ctrl+Enter (`commitRich`), explicit Ctrl+S (`task(flush)`), before every outliner command
  (`command()` → `flush()`) and on the close 'save' action. Nothing is periodic; closing/reloading loses
  uncommitted drafts except via the `beforeunload` guard.
- Session state after relaunch resets: window fixed 1280×850 (`main.ts:83`), no bounds persistence, page
  from `location.hash` only, selection/focus/maxBlock/scroll are ephemeral React state; the only persisted
  view state is the collapsed set (`localStorage 'tessera.collapsed'`). No settings store exists anywhere.
- Zoom: only native menu roles (`main.ts:96` `resetZoom/zoomIn/zoomOut`); no wheel handling; nothing
  persisted. Preload bridge (`apps/desktop/src/preload.ts`) exposes exactly `tesseraDesktop.onClose`.

Upstream reference (source inspection, pinned baseline): DB-Logseq persists note edits continuously and the
desktop shell quits without an edit confirmation; window-state persistence is handled by its Electron
wrapper. Recorded as inspection evidence only — this carrier creates no executable parity fixture and
relabels nothing.

## Decisions

### D1 — Autosave is a renderer-side debounce over the existing semantic command

In `apps/web/src/main.tsx`, each `onDraft` schedules one idle flush (≈700 ms quiet per editing burst, coalesced
through the existing serialized `actions` queue) that commits every entry of `pending` via the already-pinned
`block.content.set` path (`commitAll`). The pre-command `flush()` and manual Ctrl+Enter/Ctrl+S stay as-is;
`commitAll`'s identity check (`pending.current.get(uuid) === document`) means a manual commit removes the entry
before the timer runs, so the same content can never be committed twice. No new command kinds, no worker or
domain change, no background authority: the renderer remains the only caller of semantic commands, and a
rejected draft keeps the existing D2 explanation from `fix-rich-save-boundary-and-layout` while staying
retryable. `beforeunload` stays guarded only while an acknowledged save failed (rejection case), silent
otherwise, because drafts are committed continuously anyway.

### D2 — Dialog-free close: bounded automatic flush, then exit; explanation on failure

`requestClose()` becomes: drain queued actions → send `tessera:close-request` with action `save` (existing
20 s bounded wait) → if the renderer answers `saved: true`, close the host and exit exactly as today;
otherwise keep the window and report the refusal — the renderer already renders the distinct reason via
`describeSaveError` in `role="alert"`, and the main process adds an informational `showMessageBox` stating
that nothing was discarded and why the app stayed open. The confirmation `showMessageBox` and
`closeDecision(save|cancel|discard)` are removed; `desktop-policy.ts` gains a pure `closeAfterFlush(saved:
boolean): boolean` used by `main.ts` so the policy stays unit-testable. `replySchema`, the preload guard and
the `tessera:close-request/reply` protocol are unchanged (discarding the `inspect` roundtrip is a call-site
change only). Escalation safety: unrecoverable rejected content keeps being editable and closable-after-fix;
the removed "Не сохранять" escape hatch was explicitly withdrawn by the operator product decision (proposal).

### D3 — Session snapshot v1 in persistent profile storage, view-state only

New pure modules `apps/web/src/session.ts` (+ unit-testable codec) serialize `{version:1, pageId, collapsed,
selected, maxBlock, scrollY, focus:{uuid,offset}, drafts:[{uuid, document}]}` into localStorage key
`tessera.session.v1`; writes debounce (≈300 ms) on change and run synchronously on `pagehide`. Reads validate
structurally (hand-written validator mirroring the schema; unknown shapes degrade to "no session") and filter
ids against the live snapshot before applying: missing page → default view; missing block ids → dropped from
selection/collapsed; focus applied through the existing `focusBlock` channel; `scrollY` restored after block
rows mount; draft documents are passed straight back into `pending`/`RichBlockEditor` (they re-enter D1 and
commit themselves, no direct writes). The legacy `tessera.collapsed` key stays readable during migration
(session value wins when present). localStorage under the `tessera://app` origin in the packaged profile is
disk-persistent (survives app and OS restart); the graph DB is never consulted or mutated by restore — view
state stays outside the graph per AGENTS.md.

### D4 — Window bounds persisted by the main process, sanitized before use

`apps/desktop/src/main.ts` saves `{x,y,width,height}` to `<userData>/window.json` on a 500 ms debounce of
`move`/`resize` and synchronously on close, and passes it through a pure `sanitizeWindowBounds(unknown)`
(new export of `packages/desktop-cli-runtime/src/desktop-policy.ts`: finite integers, width ≥ minWidth=700,
height ≥ minHeight=500, magnitude ≤ 100000; anything else → `undefined` → current defaults) before constructing
the `BrowserWindow`. The file is profile data next to the graph, never installed-dir data; corrupt JSON falls
back to defaults without an error dialog. Second-instance activation behavior is unchanged.

### D5 — One zoom setting owned by the renderer; desktop forwards native gestures and menu intents

The renderer owns the visible zoom in both shells: a Ctrl+wheel (and `ctrlKey` trackpad-pinch `wheel`) listener
adjusts the persisted factor through `applyZoom` using pure `nextZoom(factor, direction, min=0.5, max=2.0,
step=0.1)` and `clampZoom` helpers (`apps/web/src/settings.ts`, localStorage key `tessera.settings.v1`
`{version:1, zoom}`), applying it as CSS `zoom` on the app root. The desktop preload adds one inbound
allow-listed channel `tessera:zoom` ({delta:-1|+1|0}) and the menu roles `zoomIn/zoomOut/resetZoom` become
click handlers sending it, so menus, accelerators and Ctrl+wheel all funnel into the same renderer function.
Main process does not touch `webContents.zoomFactor` at all, which prevents double application; if red-phase
measurement shows Chromium self-applying zoom for ctrl+wheel under this configuration, the fallback (recorded,
not presumed) is `setVisualZoomLevelLimits(1, 1)` at window creation. Graph commands and the Markdown export
path never read the zoom value — exports derive from graph text only, pinned by a byte-exact test at two zoom
levels.

## Risks / mitigations

- Zoom event semantics (auto-application, pinch vs wheel) get measured by the red baselines before any
  production edit; the D5 fallback knob exists exactly for the measured-surprise case.
- Autosave interaction with the keyboard-contract deviation: the debounce only consumes `pending` entries and
  never injects structural commands; the `TESSERA-RICH-BLOCK-KEYBOARD` suites re-run unchanged (§3).
- Restored stale sessions must never crash: codec filtering is a first-class test target (§1 unit/property).
- Removing the discard choice is the accepted product decision (proposal §Product decision); the failure path
  is visibly explained instead, and §1 desktop tests pin both exit-cleanly and stay-open-with-reason.

## Non-Goals

Multi-window sessions, sync/remote surfaces, native OS work-area APIs, rich-fidelity rendering, autosave of
graph-rejected content beyond keeping it editable, undo history across restarts.
