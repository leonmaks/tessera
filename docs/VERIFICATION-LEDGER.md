# Verification ledger

This ledger is the release evidence source for `complete-roadmap-features`. It separates candidate tests from differential execution against the pinned Logseq reference. A passing row with only candidate or test-double evidence is not a compatibility claim.

## Evidence vocabulary

| Kind | Meaning | Can close an upstream parity gate? |
|---|---|---|
| Candidate | Independently authored Tessera unit, property, BDD, browser or package test | No |
| Test double | A fixture provider declared as `test-double` by the compatibility oracle | No |
| Source inspection | Pinned upstream documentation or tests inspected for behavior | No |
| Upstream execution | The same runtime-validated fixture executed by an adapter against commit `be800f171172c259d4dd942346e4d247a0783738` | Yes |

The reference checkout at `.reference/logseq` resolves to the pinned commit. Its presence is not itself upstream execution evidence. Every upstream-executed fixture must record its command, adapter, normalized snapshots, and result in `docs/source-map.md`.

## Roadmap inventory — 2026-09-16

| Phase | Capability packages / surface | Candidate coverage present | Current reference evidence | Open exit gate |
|---|---|---|---|---|
| 00 | `platform`, `compatibility-oracle`, boundary checker | Harness BDD and parity contracts | Test double; pinned checkout available | Runnable reference adapter and malformed-input provenance scenarios |
| 01 | `domain`, `graph-db`, `graph-worker` | Transaction, recovery, migration, pull and invariant tests | Test double | Reopen/migration family coverage and executable reference fixture |
| 02 | `outliner` | BDD, command contracts, structural property tests | Test double | Full structural fixture execution against reference |
| 03 | `parser`, `references` | Parser/reference contracts, BDD, code-exclusion property test | Test double; source inspection | AST limits, aliases/namespaces/backlinks and reference adapter |
| 04 | `properties`, `tasks`, `journals` | Typed property/task/journal unit and BDD tests | Test double; source inspection | Durable worker commands, repeat behavior and reference fixtures |
| 05 | `query-engine` | Query BDD, evaluator contracts, invariants and a real pinned-upstream predicate fixture | Pinned upstream execution for one bounded fixture; source inspection | Broader Datalog corpus and browser semantic comparison |
| 06 | `graph-client`, `graph-worker`, render store | Delta, stale-patch, ordering, OPFS worker and shared `page.create` browser/Node E2E contract | Candidate/browser execution | Migrate additional editor commands through portable runtime ports |
| 07 | `editor-ui`, `apps/web`, Electron shell | Playwright editor and local worker scenarios | Test double | Feature surfaces through snapshots and executable editor comparison |
| 08 | `import-export` | Markdown/Org round-trip and limit tests | Test double; source inspection | Worker-mediated transactions, assets and reference round-trip corpus |
| 09 | `search`, `graph-projection` | Rebuild/index/projection unit and property tests | Test double | Worker integration, semantic provider bounds and reference evidence |
| 10 | `plugin-host`, `plugin-sdk` | Host/SDK contracts and plugin fixture | Test double; source inspection | Compatibility plugin and semantic worker facade |
| 11 | `desktop-cli-runtime`, `apps/cli`, `apps/desktop` | Daemon/desktop lifecycle tests and desktop browser tests | Test double | Backup/restore, route auth and upstream/non-equivalence record |
| 12 | `sync-protocol`, `sync-client`, `services/sync-server` | Runtime and stale-retry tests | Test double | Ordered semantic batches, convergence fuzzing and protocol evidence |
| 13 | `remote-api` | Contract and raw-write rejection tests | Test double | Versioned API, scope/E2EE/limits tests and executable evidence |

## Named deviations

| Id | Scope | Status | Rationale |
|---|---|---|---|
| `TESSERA-LOCAL-COLLAPSE` | L5 block collapse | Accepted product deviation | Collapse is local renderer state and is never a graph transaction, whereas the pinned DB-Logseq outliner evidence persists it. |
| `TESSERA-RICH-BLOCK-KEYBOARD` | L5 in-block keyboard editing only: an unmodified `Enter` adds a line inside the block and `Ctrl+Enter` commits and exits the block | Accepted product deviation | The Phase 07 rich-block surface puts the editing canvas inside one block; pinned DB-Logseq maps `Enter` to a block split. Scope is literally these two keys — it does not cover `Tab`/`Shift+Tab` or Backspace behavior, which live at the editor-controller contract layer (`packages/editor-ui/src/index.ts`, unit-pinned by `tests/unit/editor-keymap.test.ts`) rather than on the shipped web surface, where nesting is driven by the selection-bar **Вложить**/**Поднять** controls. Archive trail: the deviation existed only inside `openspec/changes/archive/2026-10-06-rich-block-editor/specs/editor-ui/spec.md`, whose own delta kept both the split and the newline scenario at once; the requirement text was synced (`1f67a39`) and reverted (`8b0205f`), and `7f6aa8c` later re-imported the retired split scenario, so the frozen main spec kept asserting the old contract until `qualify-release-scope-evidence` repaired the desync. |
| `TESSERA-JOURNAL-ISO-TITLE` | L3 journal-day page titles (presentation surface L5) | Accepted product deviation | Journal day pages carry an auto-generated, read-only canonical `YYYY-MM-DD` title as their stored text; every user-visible form is derived from `:journal/date` plus a renderer-persisted display setting (closed preset registry, default `YYYY-MM-DD`), so changing the format re-styles all history with zero graph mutation. Pinned DB-Logseq names journal-day pages by locale-rendered human titles and lets users rename them. Operator decision 2026-10-08/09 («хранить заголовки дней в ISO формате… при отображении конвертировать в заданный формат», «заголовок дня всегда формируется автоматически, он не редактируется») explicitly supersedes the earlier carrier precedent that persisted journal-day titles would not be rewritten: canonical storage became part of the contract and `journal.open` lazily repairs a legacy localized title in one domain transaction (skipped when the canonical name is already taken), while identity always resolved by `:journal/date` so repair can never duplicate the day. Undoing a repairing open immediately reverts the repair together with the open (shared `operationId`) — accepted and pinned by test. The operator additionally permitted deletion of his contentless legacy day pages, but the shipped contract deliberately repairs instead of migrating destructively. |

Acceptance is scoped to the deviations listed above: no other deviation has been registered, and an unlisted conflict is not thereby accepted. A conflict between file-graph and DB-graph behavior must be entered into an OpenSpec update before implementation of the affected behavior continues.

## Open findings (not deviations, not compatibility)

| Id | Surface | Observed on this host | Status |
|---|---|---|---|


## Repaired findings

| Id | Surface | Fix | Repaired by (evidence) |
|---|---|---|---|
| `TESSERA-INTERIOR-EDIT-LINEBREAK` | L5 rich-block text materialization | Red baseline `4d45b2c` (shipped-surface e2e + domain round-trip + fast-check property + BDD all red with the degraded `"Hello \norld\nagain\n"` shape); production fix `5222c03` in `packages/editor-ui/src/rich-block-editor.tsx` normalizing plain `Enter` to a canonical intra-block `hardBreak` and consuming `Mod-Enter` on commit so no structural break is injected at the caret, plus the operator-approved paragraph-boundary separator (`PARAGRAPH_SEPARATOR`, `packages/domain/src/rich-document.ts`) so plain-text round-trips are injective. | Repaired by corrective carrier `fix-interior-edit-linebreak`; evidence: `openspec/changes/fix-interior-edit-linebreak/evidence/implementation-run-2026-10-08.md`. Re-measured on 2026-10-08: `pnpm test:e2e` full suite exit 0 (interior-edit Delete/Backspace/Insert/recommit green; the sole wobbly run was a pre-existing `journal.spec.ts` add-block timing flake that auto-retried to green); `pnpm test:bdd` 108 scenarios / 389 steps passed; `pnpm test:property` 22 passed / 0 failed; `pnpm test` 288 passed / 1 failed, the single failure being the unchanged Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING`; `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop` 10 passed / 0 failed (byte-exact `Hello orld\nagain` asserted in `tests/desktop/cross-shell.spec.ts`); `pnpm typecheck` clean; `pnpm check:boundaries` OK. |

| `TESSERA-RICH-SAVE-BOUNDARY` | L5 rich-block editing/save boundary and block layout | Discovery: operator walkthrough 2026-10-08 — the editor could create marks (`code`, `link`, `underline`) the canonical document rejects, so such saves failed silently (`Invalid rich block document…` shown raw, window refused to close); opaque nodes (lists/quote/codeBlock) projected as empty text in read-only and export; the expanded block had no working scroll, sealed the top bar and hid the format toolbar; the page column stayed pinned near 910px regardless of window width; journal day titles were localized instead of canonical `YYYY-MM-DD`. Red baseline `d91accf` (mark-coverage unit vs domain `markSchema`, opaque unit + fast-check leaf-preservation, desktop rejected-save close test, layout/scroll/width e2e, ISO-title e2e, BDD @editor-ui — all red with the defect-shaped reasons). Fix `2f82571` per design D1–D6: `richBlockExtensions` registers only schema-canonical marks; the renderer reports the graph's rejection reason in the existing `role="alert"` channel (distinct from an unavailable graph, draft preserved); `renderOpaque` projects nested text leaves recursively; the expanded block is a scrolling overlay anchored below the top bar with a sticky toolbar; the document width follows the window via `--content-max`/`--page-margin`; `openJournal` displays the ISO date. | Repaired by corrective carrier `fix-rich-save-boundary-and-layout`; evidence: `openspec/changes/fix-rich-save-boundary-and-layout/evidence/implementation-run-2026-10-08.md`. Re-measured on 2026-10-08: `pnpm test` 295 passed / 1 failed — the sole failure is the unchanged Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING`; `pnpm test:e2e` exit 0 (23 passed; the sole wobble was the pre-existing `journal.spec.ts` cold-start flake auto-retried to green); `pnpm test:bdd` 111 scenarios / 398 steps passed; `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop` 11 passed / 0 failed (includes the new rejected-save close test and the byte-exact cross-shell round-trip); `pnpm typecheck` clean; `pnpm check:boundaries` OK. Deferred operator expectations (immediate save without confirmation, full session restore, Ctrl+wheel zoom) remain explicitly scoped to the next handoff (`desktop-cli-runtime`); the save/cancel/discard dialog is unchanged. This closure creates no parity evidence; the `L5` row of `docs/COMPATIBILITY-MATRIX.md` stays untouched. |

| `TESSERA-IMMEDIATE-SAVE-STATE-RESTORE-ZOOM` | L5 immediate save, dialog-free close, session restore, persisted zoom | Discovery: operator walkthrough 2026-10-08 (requirements 4 and 6, explicitly deferred by `fix-rich-save-boundary-and-layout`) — every edit needed an explicit commit and closing asked save/cancel/discard, so saving never felt immediate; nothing was restored after close or reboot (window geometry, page, selection, scroll, drafts all reset); no Ctrl+wheel zoom and no persisted settings. Red baseline `069ff4f` (unit/property/e2e/desktop/BDD reds pinning autosave settle, single-revision coalescing, session persistence, dirty-close consulting the dialog while bounds/zoom never appeared). Production `72ab26e` per design D1–D5: idle-debounce autosave through the existing semantic `block.content.set` command; dialog-free close (`closeAfterFlush`, bounded flush, clean exit only when acknowledged) — this is the registered product decision in the proposal of `add-autosave-session-restore-zoom`: the MODIFIED `Desktop failures and closing preserve user control` requirement removes the save/cancel/discard prompt per the verbatim operator directive («немедленное сохранение без подтверждений», «полное восстановление состояния 1-в-1», «зум Ctrl+колесо»), with upstream DB-Logseq source inspection only, no parity claim; session snapshot codec with stale-reference degradation; window-bounds persistence and renderer-owned zoom bound to one persisted setting. §3 found and fixed two in-scope defects without weakening any test: editor-native heading `attrs.level` drafts were permanently rejected by the canonical schema and dead-locked the command queue — `ca545b2` normalizes the vocabulary at the draft/commit/restore boundary (`apps/web/src/draft-boundary.ts`, graph validation untouched, the spontaneous msedge trigger stayed unlocalized/Heisenbug and is kept loud via a degradation counter); a never-loaded window hung quit — `a617fcf` short-circuits close and guards bootstrap. | Repaired by carrier `add-autosave-session-restore-zoom`; evidence: `openspec/changes/add-autosave-session-restore-zoom/evidence/implementation-run-2026-10-08.md`. Re-measured on 2026-10-08: `pnpm test` 347 passed / 1 failed — the sole failure is the unchanged Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING`; `pnpm test:e2e` run twice, both exit 0 (32 passed each; the sole flaky in both was the pre-existing `journal.spec.ts` cold-start flake auto-retried to green, isolated control 5 passed); BDD full set 113 scenarios / 404 steps passed; `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop` 16 passed / 0 failed (packaged smoke + cross-shell byte-exact after the renderer edits); `pnpm typecheck` clean; `pnpm check:boundaries` OK. This closure creates no parity evidence; the `L5` row of `docs/COMPATIBILITY-MATRIX.md` stays untouched. |

| `TESSERA-JOURNAL-ISO-TITLE` | L3/L5 journal-day title contract: canonical stored ISO, persisted display format, no editing surface | Discovery: operator requirement 2026-10-08/09 — pages created before fix `2f82571` still stored the old localized display string as their title (fix `2f82571` only changed what new opens display), day titles remained renamable, and the display format was not configurable. Red baseline `1100cb1` (BDD @journal 4 scenarios 3 failed; unit `journal-runtime` 4 failed with defect-shaped reasons — retired `display` payload accepted producing content `14 Sep`, missing `journalDate`, rename succeeded on a day, revision unmoved by a needed repair; `journal-date-format`/settings-v2/property v2 blocks red on module resolution; e2e journal 5 failed — every failure verified as "behavior does not exist"; the one green BDD idempotency scenario and the green duplicate-skip guard are deliberate identity-protection pins, not softened checks). Production `8c0e071` per design D1–D6: `display` removed from the `journal.open` protocol (registered BREAKING internal contract change), snapshot page entries gained optional `journalDate`, `page.rename` day-guard enforced worker-side, lazy legacy repair shares the day-open's operationId as one transaction with a case-insensitive duplicate skip, settings codec v2 (`{version:2,zoom,journalDateFormat}`, legacy v1 decodes to normalized v2 with the default format — registered pin reversal incl. `tests/e2e/zoom.spec.ts` retargeted to `version: 2` with all zoom pins intact) drives a read-only `<h1 data-journal-date>` header plus nav/breadcrumb/window-title presentation without any graph mutation; day pages left the close-flush rename-intent path. §2 also caught, root-caused before any further edit, that `db.scan([':journal/date'])` projects EVERY entity (the pattern selects attributes, not entities) — the first guard draft wrongly rejected ordinary renames. | Repaired by carrier `add-journal-date-display-format`; evidence: `openspec/changes/add-journal-date-display-format/evidence/implementation-run-2026-10-09.md`. Re-measured on 2026-10-09: `pnpm test` 363 passed / 1 failed — the sole failure is the unchanged Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING`; `pnpm test:e2e` 33 passed / 1 skipped (pre-existing `test.fixme` wiki-link case) after the registered v2-pin retarget; `pnpm test:bdd` 115 scenarios / 420 steps passed (@journal 4/30); `pnpm test:property` 32 passed; `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop` 16 passed / 0 failed (packaged smoke + cross-shell byte-exact after the renderer edits); `pnpm typecheck` clean; `pnpm check:specs` OK (21 capabilities); `pnpm check:boundaries` OK. This closure creates no parity evidence; `docs/COMPATIBILITY-MATRIX.md` gains only the named carve-out row for this deviation, existing level rows untouched. |

| `TESSERA-EMPTY-BLOCK-AND-DAY-CLEANUP` | L3 journal-day lifecycle + L5 open-day calendar marking and emptied-leaf cleanup | Discovery: operator TODO 2026-10-09 — the calendar never marked the journal day that is open; «создал блок, встал на него, ввел текст, стер весь текст, вышел из блока» left the empty leaf on the page; leaving a journal day whose blocks were all gone left an empty day in navigation; no semantic way to remove a page existed at all. Red baseline (pre-implementation HEAD `f8264b0`): BDD `@journal` `8 scenarios (4 passed, 4 failed)`, `@editor` `4 scenarios (4 failed)`, `@outliner` `3 scenarios (3 failed)`; unit worker `9 failed | 5 passed (14)`; unit outliner `3 failed | 4 passed (7)`; property `1 failed | 32 passed (33)`; e2e four-file set `9 failed / 1 skipped / 13 passed` — every red verified as «behavior does not exist», the pre-existing green @journal scenarios are deliberate identity-protection pins. | Repaired by carrier `add-active-day-marking-and-empty-cleanup`; evidence: `openspec/changes/add-active-day-marking-and-empty-cleanup/evidence/implementation-run-2026-10-09.md`. Per design D1–D9: two semantic commands (`block.content.settle {uuid,document}`, `page.delete {uuid}`) so no UI write bypasses the graph worker; settle deletes only a live **leaf** whose plain text trims empty and keeps a block with children plus its subtree; `page.delete` refuses anything without `:journal/date`, no-ops while live blocks remain, otherwise removes page and blocks in one `mutate` with one `operationId` and one `undo`; `journalPageForDate` now filters `:outliner/deleted` (D5) so a reopened date resolves to a fresh live page instead of a dead one; the renderer terminates the editing pass with settle BEFORE any page-changing command (`keep`/`leave` flush modes, autosave behavior unchanged), treats graph-state rejections of cleanup as quiet while schema and stale rejections stay visible, marks the open day cell `is-active` + `aria-current="date"` without dropping `.is-today`, and follows the month of the explicitly opened day. Cleanup fires only on leaving a journal day inside the app — never on close (operator Non-Goal, pinned by `tests/desktop/close-autosave.spec.ts` with a mutation proof of its teeth). Re-measured on 2026-10-09: `pnpm test` 378 passed / 1 failed — the sole failure is the unchanged Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING`; `pnpm test:bdd` 126 scenarios / 505 steps passed; `pnpm test:property` 33 passed; `pnpm test:e2e` 47 passed / 1 skipped (pre-existing `test.fixme`); `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop` 17 passed against the rebuilt bundle (packaged smoke + cross-shell byte-exact after the renderer edits); `pnpm typecheck` clean; `pnpm check:specs` OK; `pnpm check:boundaries` OK. Three defects found and fixed inside §2 with measured red/green transcripts and permanent regression pins: a `pages[0]`-fallback-driven removal candidate, a month cursor that re-fired on every background snapshot (2 s `client.reload()` poll) and dragged manual navigation back, and — caught while self-reviewing the own diff before booking — the loss of the explicit cursor jump in the day-open handler, which left the «Today» button on the month of the previously opened day. One pre-existing pin was repinned as an implementation of the new contract, with its red quote re-measured against the implementation: `calendar navigates between days…` (`Expected length: 2 / Received length: 1`) now gives each day a text block instead of asserting two empty days survive. This closure creates no parity evidence; `docs/COMPATIBILITY-MATRIX.md` is untouched (no upstream deviation is claimed for this finding). |

| `TESSERA-FULL-WIDTH-COLUMN-GUTTER` | L5 editor column width contract (`apps/web/src/style.css`) | Discovery: operator requirement 2026-10-09 («ширина блоков по ширине окна, отступы как слева у календаря») — the frozen `editor-ui` main spec ALREADY requires «Page content uses the available window width … rather than being clipped to a fixed narrow maximum» (added by `fix-rich-save-boundary-and-layout`), but the implementation only RAISED the cap to `--content-max: 1100px`, and the guard test `tests/e2e/block-layout.spec.ts` was weaker than the spec text: its 1800px-window pin accepted `column > 950px` and side margin ≥ 8, so a 1100px clip passed while violating the requirement. Red baseline (this change, stricter-or-equal retarget at HEAD cb788d1): widened pin to a 2400px viewport and asserted the editor gutters EQUAL the navigator calendar gutter and that no maximum clips the column — red with the defect-shaped reason `Expected: 20 / Received: 58`. Fix (CSS only): `.document` spans the window with `padding: 58px var(--editor-side) 90px` where `--editor-side: 20px` equals the sidebar's calendar gutter; `--content-max`/`--page-margin` removed from `:root`; the expanded-block overlay wrap also drops the cap (`width: 100%`). The operator wording «такие же как слева у календаря в навигаторе» is the registered interpretation of "declared side margins". | Immediate-fix precedent (`2f82571`-class direct repair with regression fixture, no new carrier): verification 2026-10-09 — targeted `pnpm test:e2e tests/e2e/block-layout.spec.ts tests/e2e/zoom.spec.ts tests/e2e/working-editor.spec.ts` 10 passed / 0 failed; full `pnpm test:e2e` all 34 defined tests accounted for (`playwright test --list` Total: 34 = unique executed ids 34: 32 passed + 1 pre-existing session-reload flake auto-retried green + 1 pre-existing `test.fixme` skip); the no-horizontal-overflow pin in `working-editor.spec.ts` and all zoom geometry pins stayed untouched and green. This closure creates no parity evidence; matrix rows untouched. |

| `TESSERA-CARET-JUMPS-TO-START` | L5 rich-block caret fidelity while an editing pass is open (`apps/web/src/main.tsx` mount key and focus plumbing, `packages/editor-ui/src/rich-block-editor.tsx`) | Discovery: operator observation 2026-10-10, verbatim «Когда начинаю редактировать блок, курсор простоянно соскакивает в начало - не остается на текущей позиции. Это приводит к невожности работать в редактора блока.» Reproduced in the live UI as **two independent mechanisms** before any edit. **(A)** `RichBlock` keyed the mounted TipTap editor on `block.uuid + ':' + block.content`, so the renderer's OWN 700 ms autosave commit replaced the element under the still-open editing pass and a fresh TipTap instance starts at `Selection.atStart` — measured red: caret 11 → 0 after a pause longer than the autosave window, mount-epoch probe on the contenteditable `Expected: 2 / Received: 1` (element replaced). **(B)** the caret the pointer placed was thrown away — activation carried only a block uuid because `Focus.offset` was read at one site and never written, and the freshly mounted editor defaulted to the start — measured red: click inside a committed block landed the caret at 0. Fix: the mount epoch moves only on a plain-text change this renderer did not issue itself (`ownWrites` claim recorded synchronously before each execute and spent when its echo appears, so an outside undo/redo or second client still remounts); the exported `textOffsetToPosition` maps a logical plain-text offset onto a ProseMirror position (hard break = one character, an offset past the last character resolves to `"end"` rather than a position `TextSelection.create` refuses); a left-button mousedown point over the read-only surface is translated through `caretRangeFromPoint`/`caretPositionFromPoint` BEFORE the surface is swapped out, because the browser delivers focus before `click` and that focus already destroyed the hit target (measured `{resolved: 11 → position 12 → DOM caret 11}` against `{position: null}` before); `caret` reaches the editor as an explicit optional channel and a command reply's `focus`/`offset` is handed back verbatim. **Third defect found while re-measuring the pinned suite:** `Ctrl+Home`/`Ctrl+End` were silent inside a block — neither TipTap nor ProseMirror binds them and Chromium does not run its own move-to-start-of-content action in a contenteditable — so `interior-edit` had been passing only because activation parked the caret at 0 by accident (probe: click → caret 5 on the last line, `Control+Home` → still 5; after the `BlockNavigation` extension → 0, then 6 arrows → 6). **Self-inflicted regression found and repaired inside the same pass:** the first epoch implementation fingerprinted the rich document (`richDocumentToString`), which is not representation-stable between snapshot publishes, so the epoch flapped on the idle 2 s `client.reload()` poll and swallowed a keystroke (`interior-edit: an interior Delete…` red with `Expected: 6 / Received: 5`, then `Expected: 0 / Received: 5`); it was replaced by the stable graph projection above — no test was weakened, and the red transcripts are kept here as the reason the naive identity is wrong. | Immediate-fix route per the operator's explicit choice («Прямая правка + тикеты»), same class as `TESSERA-FULL-WIDTH-COLUMN-GUTTER` and `2f82571`: no OpenSpec carrier was opened and no PRE/POST gate was booked, because the change stays inside the L5 editor surface — no protocol, schema, command, spec requirement or compatibility row was touched, and the operator's live-UI observation is itself the evidence of the defect. Regression pins: `tests/e2e/caret-stability.spec.ts` (3 scenarios — caret survives a background autosave commit of the block being typed into, a click lands the caret on the clicked character and what is typed goes there, `Ctrl+Home`/`Ctrl+End` move inside the block), `packages/editor-ui/src/rich-caret-offset.test.ts` (5 unit cases pinning the logical→ProseMirror mapping over text runs, hard breaks, marks and nesting), and three spawn-and-grep rows in `tests/bdd/features/editor.feature` `@editor-ui`. Verification 2026-10-10: targeted `pnpm test:e2e caret-stability.spec.ts interior-edit.spec.ts --retries=0` **7 passed (39.9 s)**; full `pnpm test:e2e --workers=1` **59 passed / 1 skipped, exit 0 (5.3 m)** — the skip is the pre-existing `test.fixme` wiki-link case and no vite reload noise was present this time; `pnpm test --reporter=dot` **395 passed / 1 failed (396)** with files 103 passed / 1 failed, the sole failure being the unchanged Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING`; `pnpm check:boundaries` OK; `pnpm check:specs` OK (21 capabilities); `pnpm typecheck` clean; `pnpm build:web` builds (183 modules); `pnpm test:bdd --name caret` **3 scenarios / 6 steps passed** and the full `pnpm test:bdd` **145 scenarios / 619 steps passed (4 m 32 s)** against 142 / 613 before this finding; the filtered run also caught a harness defect in its own step — the step handed the literal scenario title to Playwright `--grep`, which matches it as a regular expression, so the `+` in "Ctrl+Home" matched nothing and the step correctly refused to pass on `No tests found`; titles are now escaped in `tests/bdd/steps/editor.steps.ts`. `pnpm check:phase-gate` stays in its documented end-of-roadmap terminal state (`GATE_STATUS: FAIL`, `active OpenSpec change does not exist: add-journal-and-pages-navigation`, `IMPLEMENTATION_LOCKED: true`) — unchanged by this carrier, which deliberately opened no change. The desktop (`test:desktop`) set was not re-run: nothing in the close/autosave/cross-shell path changed beyond the renderer's own-write bookkeeping, and every content byte pin stayed green in the suites above. Known bound, documented in code instead of being silently wrong: `textOffsetToPosition` does not charge the domain's one-character `PARAGRAPH_SEPARATOR` per top-level block boundary, so a multi-paragraph block (reachable only through paste/import — the editor's own keys insert hard breaks) resolves one position late per preceding boundary. Latent sibling left open deliberately: `PageTitle` uses the same `key={uuid + content}` remount pattern, which does not lose the caret today because the title input holds local state until blur. This closure creates no parity evidence; `docs/COMPATIBILITY-MATRIX.md` is untouched. |

Previously-persisted degraded block content is **deliberately NOT rewritten**: the defect only shaped the serialized plain-text `content` used for display/export, and the same blocks' committed structured `document` (when present) already carried the correct character-level edit — rewriting stored blocks at repair time would mutate user data outside any user edit and is explicitly out of scope (decision in the proposal/design of the carrier). This closure creates no parity evidence; the `L5` row of `docs/COMPATIBILITY-MATRIX.md` remains `compatible: false` / `evidence: test-double` naming `TESSERA-LOCAL-COLLAPSE` and `TESSERA-RICH-BLOCK-KEYBOARD` and stays untouched.

## Qualification rule

For each phase, retain the failing test introduced before production code, the green candidate result, the parity fixture, and its provenance. Mark a phase as qualified only after its roadmap exit command and at least one relevant `upstream-execution` result have passed (unless the roadmap task explicitly records that executable upstream evidence is unavailable). Test-double reports always retain `compatible: false`.

## Phase 09 release-gate run — 2026-10-07

Full roadmap gate run for task 9.2 (`complete-roadmap-features`). Every gate was executed as issued; no test was weakened or deleted to reach a result. Unresolved gates are preserved as environment blockers, not relabelled as compatibility.

| Gate | Result | Failures (all known environment blockers) |
|---|---|---|
| `pnpm test:property` | 15 passed (0 failed) | — |
| `pnpm test:parity` | 34 passed, 1 failed | Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING` (parser oracle unrunnable via corporate proxy) |
| `pnpm test:bdd` | 89 passed, 1 failed | `electron-desktop.feature` native desktop acceptance depends on `cross-shell.spec.ts`, which needs system Playwright Chromium blocked by the corporate proxy (known since task 7.3) |
| `pnpm test:e2e` | 13 passed, 1 skipped (exit 0) | — |
| `pnpm test:desktop` | 9 passed, 1 failed | `cross-shell.spec.ts` chromium env blocker (see BDD row) |
| `pnpm build:web` | pass | — |
| `pnpm build:desktop` | pass | — |
| `pnpm package:desktop` | pass (dist/releases/Tessera-win32-x64) | — |
| `pnpm verify` | boundaries OK, specs OK (21), phase-gate PASS, typecheck OK, unit 240 passed / 1 failed | the 1 unit failure is the same `UPSTREAM_PARSER_ORACLE_MISSING` parity blocker |
| `pnpm exec openspec validate --all --strict` | 26 passed, 0 failed | — |

Upstream differential corpus executed (`upstream-execution` evidence, reproducible via `scripts/run-pinned-upstream.mjs` after `pnpm baseline:run`): `tests/parity/tasks-journals.test.ts` + `tests/parity/properties-classes.test.ts` (pinned DB observables oracle) and `tests/parity/query-engine.test.ts` (pinned Datascript query). The parser differential route (`parser-references.test.ts`) is authored but currently blocked by the Maven/PKIX network blocker and reports `UPSTREAM_PARSER_ORACLE_MISSING`; it is retained unrelabelled. See `docs/source-map.md` (2026-10-07 audit corrected the Phase 03 parser record so it no longer overstates `upstream-execution`).

## Phase 09 release-gate close-out — 2026-10-07

Task 9.3 decision (`complete-roadmap-features`): the change is **not archived and remains ACTIVE**. All of its tasks.md items are now `[x]` (section 5 evidence was confirmed against the archived `working-editor`, `electron-desktop-client` and `import-export` changes rather than new work), but `docs/phase-control/CURRENT_PHASE.md` records `ARCHIVE_ALLOWED: false` / `NEXT_PHASE_ALLOWED: false`, and two environment blockers remain unresolved as gates: Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING` and the `cross-shell.spec.ts` chromium dependency. No test was weakened or deleted; the unresolved gates stay preserved as evidence. The change therefore stays active until those blockers are resolved, after which a fresh phase:pre/phase:post review would be required before any archive.

Correction commit `133c647` (docs/phase-control): after Phase 13 was archived (`875b025`), the earlier wording "the 13-phase implementation roadmap is complete" was corrected to avoid overstating completion — the 13 phases' implementation code is delivered and each carrier archived, but the upstream-execution qualification is NOT complete (the ledger inventory still lists open exit gates per phase, most with only test-double/source-inspection evidence and `compatible: false`), the two environment blockers above remain unresolved gates, and the `complete-roadmap-features` carrier (Phase 09) stays ACTIVE and unarchived until those blockers are resolved. This correction keeps the 9.3 decision and the post-archive control state consistent and honest; it introduced no code or phase-control field change.

## Phase 10 plugin-compatibility qualification — 2026-10-07

Scoped verify chain for the `phase-10-plugin-compatibility` change (tasks 2.1, 3.1, 4.1, 5.1). Every task was implemented fail-first; the failing BDD/unit contracts introduced before production code are retained (now green) and no test was weakened or deleted.

| Gate | Result |
|---|---|
| BDD `@plugins` | 8/8 scenarios, 28/28 steps |
| Unit + property (`plugin-app-slots`, `plugin-host`, `plugin-safety`) | 7/7 passed |
| `pnpm check:boundaries` | OK |
| `pnpm check:specs` | OK (21 capabilities) |
| `pnpm check:phase-gate` | `GATE_STATUS: PASS` |
| `pnpm exec openspec validate phase-10-plugin-compatibility --strict` | valid |
| `pnpm typecheck` | OK |
| `tests/parity/plugins.test.ts` | passes, `compatible: false` (`evidence: test-double`) |

The roadmap Phase 10 exit `compatibility test plugin` is recorded as non-executable in `docs/source-map.md` (no runnable pinned-upstream plugin adapter; upstream plugin surface is a browser-facing `IDBProxy`/`IEditorProxy`/command registry). As with prior phases, that exit is covered by the retained parity test-double plus the candidate BDD/unit/property suite; it is not relabelled as upstream parity.

## Phase 11 desktop-cli-runtime qualification — 2026-10-07

Scoped verify chain for the `phase-11-desktop-cli-runtime` change (tasks 1.1, 1.2, 2.1, 3.1, 4.1, 5.1). Every task was implemented fail-first; the failing BDD/unit contracts introduced before production code are retained (now green) and no test was weakened or deleted.

| Gate | Result |
|---|---|
| BDD `@desktop-cli-runtime` | 7/7 scenarios, 23/23 steps |
| Unit + property (`desktop-route-surface`, `desktop-cli-runtime`, `backup`, `desktop-route-safety`) | 10/10 passed |
| `pnpm check:boundaries` | OK |
| `pnpm check:specs` | OK (21 capabilities) |
| `pnpm check:phase-gate` | `GATE_STATUS: PASS` |
| `pnpm exec openspec validate phase-11-desktop-cli-runtime --strict` | valid |
| `pnpm typecheck` | OK |
| `tests/parity/desktop-cli-runtime.test.ts` | passes, `compatible: false` (`evidence: test-double`) |

The roadmap Phase 11 exit `desktop/CLI control plane` is recorded as non-executable in `docs/source-map.md` (no runnable pinned-upstream daemon/CLI control-plane adapter; upstream Logseq has no server-list route, authenticated graph-bound control routes, or CLI client that can be differential-tested against a pinned checkout). As with prior phases, that exit is covered by the retained parity test-double plus the candidate BDD/unit/property suite; it is not relabelled as upstream parity. The new control surfaces (server list, daemon health, CLI backup/restore) preserve the raw-handle-free invariant and reject raw `datom` mutations, enforced by `tests/property/desktop-route-safety.test.ts` across arbitrary call sequences.

## Phase 12 rtc-sync qualification — 2026-10-07

Qualification/archive phase for ordered sync. The ordered-sync capability already existed and was green (carried forward through `complete-roadmap-features` tasks 8.1/8.2, tagged `@phase-12`), so Phase 12 was opened as a `skip_specs: true` change that verifies the existing `@sync` contract, retains the parity boundary, runs PRE→POST gates and archives. Every task was executed as issued; no test was weakened or deleted.

| Gate | Result |
|---|---|
| BDD `@sync` | 5/5 scenarios, 17/17 steps |
| Unit + property (`sync-runtime`, `sync-convergence`, `graph-worker`) | 9/9 passed |
| `pnpm check:boundaries` | OK |
| `pnpm check:specs` | OK (21 capabilities) |
| `pnpm check:phase-gate` | `GATE_STATUS: PASS` (implementation/test-fix/review = DeepSeek-V4-Flash-0731-262k) |
| `pnpm exec openspec validate phase-12-rtc-sync --strict` | valid (`skip_specs: true`, zero deltas) |
| `pnpm typecheck` | OK |
| `pnpm phase:pre` | `GATE_STATUS: PASS` (fresh read-only PRE review, honest DeepSeek tier 3) |
| `tests/parity/sync.test.ts` | passes, `compatible: false` (`evidence: test-double`) |

The roadmap Phase 12 exit is recorded as non-executable in `docs/source-map.md`: upstream sync is a closed realtime service surface (a hosted GraphQL backend), not a standalone differential harness, so no runnable pinned-upstream sync adapter exists on this host. `tests/parity/sync.test.ts` therefore retains `compatible: false` (`evidence: test-double`) and is never relabelled as upstream execution. The ordered `:sync/tx-batch` wire shape (`t-before` + `txs` + client revision) was confirmed to agree with the Tessera ordered-batch shape; the independent ordered-batch/stale-rebase/presence behavior is covered by `tests/bdd/features/sync.feature` and `tests/property/sync-convergence.test.ts` (candidate evidence only).

## Phase 13 remote-api qualification — 2026-10-07

Implementation phase for the versioned remote semantic HTTP transport. The transport-neutral fail-closed semantic gate (`createRemoteApi`, `packages/remote-api`) was already green (carried forward through `complete-roadmap-features` tasks 8.3/8.4/8.5, tagged `@phase-13`); Phase 13 shipped the missing versioned HTTP packaging surface — `createRemoteApiServer` over `node:http` exposing `POST /api/v1/graph` and `GET /api/v1/openapi.json`, a served OpenAPI contract, and OpenAPI/contract + HTTP security-failure tests — closing the roadmap exit "OpenAPI/contract tests". Every task was implemented fail-first; the failing BDD/contract/unit/property contracts were retained (now green) and no test was weakened or deleted.

| Gate | Result |
|---|---|
| BDD `@remote-api` | 10/10 scenarios, 40/40 steps (adds versioned-route / raw-denial-over-HTTP / oversized-413 / OpenAPI-contract scenarios) |
| Unit + property + contract (`remote-api`, `remote-api-http`, `remote-api-openapi`) | 18/18 passed |
| `pnpm check:boundaries` | OK |
| `pnpm check:specs` | OK (21 capabilities) |
| `pnpm check:phase-gate` | `GATE_STATUS: PASS` (implementation/test-fix/review = DeepSeek-V4-Flash-0731-262k) |
| `pnpm exec openspec validate phase-13-remote-api --strict` | valid |
| `pnpm typecheck` | OK |
| `pnpm phase:pre` | `GATE_STATUS: PASS` (fresh read-only PRE review, honest DeepSeek tier 3) |
| `tests/parity/remote-api.test.ts` | passes, `compatible: false` (`evidence: test-double`), plus the OpenAPI-contract boundary assertion |

The roadmap Phase 13 exit is reaffirmed as non-executable in `docs/source-map.md` ("Phase 13 remote semantic HTTP transport evidence"): upstream has no canonical remote semantic HTTP API analogue in the pinned baseline or checkout, so no runnable pinned-upstream adapter exists on this host. `tests/parity/remote-api.test.ts` therefore retains `compatible: false` (`evidence: test-double`) and is never relabelled as upstream execution. The delivered HTTP transport's fail-closed boundary (raw-datom denial before graph authority, 413 oversized, 400 fail-closed rejections, no raw datom route in the OpenAPI contract) is covered by candidate-only evidence: BDD `@remote-api`, `tests/unit/remote-api-http.test.ts`, `tests/contract/remote-api-openapi.test.ts` and `tests/property/remote-api-http.test.ts`.

## Phase 14 rich-block-editor-core qualification — 2026-10-07

Implementation phase for the rich block editor core J01 contract delta over the Phase 07 rich-block-editor implementation. It is a narrow, honest delta: the current strict `richDocumentSchema` (`z.strictObject`) rejected unknown/future rich node kinds; this phase makes unknown nodes persist **opaque** (verbatim) across save and read, adds a core-codec lossless round-trip contract/test, pins editor logical selection mapping by block ID + plain-text position (never a DOM index), and adds an explicit contract that inner list markers and code fences stay block content, never graph blocks. Every task was implemented fail-first (opaque retention was the sole real red gap: `tests/unit/rich-opaque.test.ts` 5/5 red before, 5/5 green after; the lossless and selection tests landed as green contract/regression guards); no test was weakened or deleted — the two existing "reject unknown node" assertions were deliberately updated to "preserve opaque" as the documented compatibility deviation (design D1), while strict validation of known core structure (non-doc root, out-of-range heading, columns>24) is retained.

| Gate | Result |
|---|---|
| BDD `@phase-14` | 4/4 scenarios, 13/13 steps (opaque round-trip, opaque no-plain-text, inner content stays block / no split-insert, logical focus restore) |
| Unit + contract (`rich-opaque`, `rich-roundtrip`, `editor-selection-mapping`, `rich-document-schema`, `editor-authority`, `editor-runtime`, `editor-ui`) | 43/43 passed |
| `pnpm check:boundaries` | OK |
| `pnpm check:specs` | OK (21 capabilities) |
| `pnpm check:phase-gate` | `GATE_STATUS: PASS` (implementation/test-fix/review = DeepSeek-V4-Flash-0731-262k; Phase 14 primary Qwen tier 2 satisfied by DeepSeek tier 3) |
| `pnpm exec openspec validate phase-14-rich-block-editor-core --strict` | valid |
| `pnpm typecheck` | OK |
| `pnpm phase:pre` | `GATE_STATUS: PASS` (fresh read-only PRE review, honest DeepSeek tier 3) |
| `tests/parity/editor-ui.test.ts` | passes, `compatible: false` (`evidence: test-double`) |

The roadmap Phase 14 exit is recorded as non-executable in `docs/source-map.md`: upstream Logseq rich-block editing uses CodeMirror/plain-text with Enter-split (already recorded as the Phase 07 D6 deviation), so no runnable pinned-upstream rich-block adapter exists on this host. `tests/parity/editor-ui.test.ts` therefore retains `compatible: false` (`evidence: test-double`) and is never relabelled as upstream execution. The opaque/lossless/selection contract behaviour is covered by candidate-only evidence: BDD `@phase-14`, `tests/unit/rich-opaque.test.ts`, `tests/unit/rich-roundtrip.test.ts` and `tests/unit/editor-selection-mapping.test.ts`.

`pnpm phase:post` passed `GATE_STATUS: PASS` and the change was archived (`openspec archive`) into `openspec/changes/archive/2026-10-07-phase-14-rich-block-editor-core/`; the `editor-ui` and `parser-references` main specs absorbed the four ADDED requirements (specsUpdated: 4 added). Phase 14 is the final phase of the roadmap (13 + operator-extended 14); no Phase 15 is authorized. After archiving, `docs/phase-control/CURRENT_PHASE.md` returns to `HANDOFF_REQUIRED` (Acting Phase 13 archive precedent `875b025`); in this terminal state `check:phase-gate` reports FAIL solely because the active change is archived and thus no longer lives under `openspec/changes/` — an expected end-of-roadmap state, not a Phase 14 regression (every gate it needed — BDD, unit, boundaries, specs, phase-gate pre-commit, validate, typecheck, phase:pre, phase:post — passed during the phase).

## Release-scope qualification run — 2026-10-07

Gate run for `qualify-release-scope-evidence` (control phase, cross-phase harness + evidence work). Every command
was executed as issued on this host; no test, tolerance, fixture, seed, baseline or report was weakened,
relabelled or deleted, and the run produced no new upstream-execution evidence.

| Gate | Result | Note |
|---|---|---|
| `pnpm build:desktop` | pass | `dist/desktop/web/assets/index-Dertbbqd.js` |
| `pnpm package:desktop` | pass (`dist/releases/Tessera-win32-x64`, electron v44.4.0) | needed by the packaged case in `tests/desktop/client.spec.ts` |
| `pnpm test:desktop` | **10 passed / 0 failed** | was 9 passed / 1 failed since task 7.3; the cross-shell acceptance now runs on an explicitly resolved Chromium-family engine and prints `cross-shell web engine channel: msedge (engine version 150.0.4078.83)` |
| `pnpm test:bdd` | **106 scenarios passed / 385 steps passed** | was 89 passed / 1 failed; the `@electron-desktop` native acceptance row is no longer a zero-work pass — replaying the step's own Playwright invocation reports `Running 1 test using 1 worker` … `1 passed` |
| `pnpm test:e2e` | 13 passed, 1 skipped (exit 0) | re-measured, equal to the previously quoted numbers |
| `pnpm test:parity` | 35 passed, 1 failed | the single failure is still Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING`; no test double flipped to compatible |
| `pnpm test:property` | 18 passed / 0 failed | measured directly with `pnpm test:property` (transcript in `openspec/changes/qualify-release-scope-evidence/evidence/implementation-run-2026-10-07.md` §5.2b); the Phase 09 record's "15 passed" predates tests added since |
| `pnpm typecheck` | OK | |
| `pnpm check:boundaries` | Architecture boundaries: OK | |
| `pnpm exec openspec validate --all --strict` | 23 passed, 0 failed (23 items) pre-archive; **22 passed, 0 failed (22 items)** post-archive | one non-blocking INFO about a long requirement text; the archived change is no longer an active item |
| `pnpm verify` | boundaries OK, specs OK (21), phase-gate audit PASS, typecheck OK, unit **1 failed / 277 passed** | the single failure is the same recorded `UPSTREAM_PARSER_ORACLE_MISSING`; no new failure was introduced. One earlier attempt additionally showed `tests/unit/phase-quality-gate.test.ts` failing inside its own temporary-Git-repository setup (`git rev-parse HEAD` with no commit); it reproduced zero times over a focused run (`14 passed`) and the run quoted here, and is recorded in `openspec/changes/qualify-release-scope-evidence/evidence/implementation-run-2026-10-07.md` |

Fail-loud check for the engine resolution: with `TESSERA_BROWSER_CHANNEL=tessera-no-such-engine` the desktop run
exits non-zero with `browserType.launch: Unsupported chromium channel "tessera-no-such-engine"`, reporting
`1 failed` and zero skipped, so a missing or misspelled engine can never present itself as a pass or a skip.

Two things this run changed in the evidence picture, both stated without inflating them:

- the desktop cross-shell blocker listed as open since the Phase 09 run is **closed**: it was never an upstream
  compatibility gap but a host limitation (no downloadable Playwright Chromium), now mitigated by selecting an
  installed Chromium-family browser through `TESSERA_BROWSER_CHANNEL` (default `msedge`), documented in
  `.env.example` and `docs/source-map.md`. Closing it created no parity evidence; `tests/parity/editor-ui.test.ts`
  still reports `compatible: false` (`evidence: test-double`).
- a new open finding `TESSERA-INTERIOR-EDIT-LINEBREAK` (table above) was discovered while retargeting the
  acceptance driver. It is an open defect record, not a deviation and not a compatibility claim.

One evidence regression found by review and repaired rather than argued about: the pre-rewrite driver asserted
`await expect(blocks.last()).toBeFocused()` (`git show c56fa66:tests/desktop/cross-shell.spec.ts` line 17) and the
retarget initially dropped focus coverage. `activate()` in `tests/desktop/cross-shell.spec.ts` now asserts
`toBeFocused()` on the mounted TipTap surface, and an attempted assertion that focus is restored on the destination
page after `Переместить на страницу` was disproved experimentally (no editor is mounted there), so it was removed
instead of being shaped to pass. After that change the affected suites were re-measured: `pnpm test:desktop`
10 passed / 0 failed (51.0s) and `pnpm test:bdd` 106 scenarios / 385 steps passed, matching the rows above.

`UPSTREAM_PARSER_ORACLE_MISSING` stays open and carried by the non-active `restore-parser-oracle` planning
handoff, and the Phase 08 and Phase 10–14 roadmap exits stay non-executable open gates.

Task 5.6 archived this change into `openspec/changes/archive/2026-10-08-qualify-release-scope-evidence/`
(the archive tool stamps the actual date 2026-10-08). The archive destination had been listed in
`PROCESS_CONTROL_SCOPE` in advance under the intended `2026-10-07-…` name, following the Phase 10–13 precedent;
because the tool stamped `2026-10-08-…`, that one path entry was aligned to the actual `2026-10-08-…` by an
operator-approved planned repair, so the move registers as no scope drift. After that alignment, `pnpm
check:phase-gate` returns `GATE_STATUS: FAIL` for exactly one reason and one reason only: `ACTIVE_CHANGE` still
names a change that no longer lives under `openspec/changes/`, i.e. the expected terminal end-of-roadmap state
already described for Phase 13 and Phase 14 (confirmed output: `FAIL active OpenSpec change does not exist:
qualify-release-scope-evidence` and nothing else). That finding is not repaired by widening scope lists, editing a
gate report, or moving any other file.

The archive synchronized all three capabilities: `+ 4 added, ~ 1 modified, - 1 removed` — the two ADDED
requirements into `repository-harness` and `compatibility-oracle`, and the `editor-ui` pair (the stale `Editor
sends semantic structural intents` retired, its obligation restated by `Editor sends explicit structural
intentions`, plus the corrected `Local editor persists actual text and structure`) — so the single removal was
printed rather than swallowed (design D7). After the sync, `openspec/specs/editor-ui/spec.md` was re-read and
confirmed to contain no requirement asking an unmodified `Enter` to split a block and to contain `Editor sends
explicit structural intentions`. `pnpm exec openspec validate --all --strict` passes (22 passed, 0 failed, 22
items — the archived change is no longer an active item).

## Historical carrier close-out — 2026-10-07

After Phase 14, the operator closed every remaining active historical change (carriers outside the
current Phase 14 control) by **operator archival decisions**, each recorded in
`evidence/operator-archival-decision-2026-10-07.md`. `openspec/changes/` now holds only `archive/` plus
one planning handoff (`restore-parser-oracle`, the deferred parser-half, opened 2026-10-07 as a draft
only — open tasks, not an active carrier, authorizes nothing).
The close-out did **not** mark the two environment gates resolved; they remain open.

| Change | Carrier | How closed |
|---|---|---|
| `fix-global-spec-validation` | editorial doc-only | `openspec archive` (skip_specs); the three strict-spec failures it fixed are now green, confirmed by `openspec validate --all --strict` 23/0 after the later archives |
| `complete-roadmap-features` | Phase 09 (+08–13 carried) | `openspec archive`; overturns task 9.3 "keep ACTIVE" — two env gates preserved unrelabelled |
| `working-editor` | Phase 07 editor surface | task 3.1 completed+evidenced (validate Valid; build:web, typecheck, test:parity 35/1, test 277/1, verify component gates green; sole FAIL is the documented archived-ACTIVE_CHANGE phase-gate), then `openspec archive` (editor-ui delta synced, 3 added) |
| `electron-desktop-client` | Phase 11 desktop | exit-audit task 5.2 completed+evidenced (`openspec validate --all --strict` 23/0; the three formerly-blocking spec failures fixed by `fix-global-spec-validation`; sole unresolved gate = `cross-shell.spec.ts` chromium env blocker), then `openspec archive` (desktop-cli-runtime delta synced, 5 added) |
| `restore-upstream-parity-oracles` | pinned upstream oracles | **operator exception**: DB half real `compatible: true` / `upstream-execution` (properties-classes, tasks-journals, query-engine); parser half unimplementable on this host (`deps/graph-parser` Maven ignores the truststore → PKIX under the corporate MITM root), so `tessera_parser_oracle.cljs` was NOT authored and `UPSTREAM_PARSER_ORACLE_MISSING` stands. Archived with `--skip-specs`: the unfulfilled "Pinned parser reference oracle" requirement is **not** synced into the main `compatibility-oracle` spec; it remains only in the archived delta as history. Parser-half tasks closed as documented deferrals, not completion. |

Unresolved env gates on close-out (still OPEN at that moment, not relabelled): Phase 03
`UPSTREAM_PARSER_ORACLE_MISSING` and the desktop `cross-shell.spec.ts` chromium blocker. Of those two, the chromium
blocker was closed later the same day by the "Release-scope qualification run — 2026-10-07" section above (a host
engine mitigation, no parity evidence created); `UPSTREAM_PARSER_ORACLE_MISSING` is still open. The ledger's roadmap
inventory continues to list open exit gates per phase with `compatible: false` (test-double/source-inspection) except
the three real `compatible: true` DB/query upstream-execution rows; closing the carriers overstates nothing.

## Review-tier policy change — 2026-10-08

`harden-review-tier-2-eligibility` (ACTIVE_PHASE CONTROL) is a **process-control** change on an explicit operator
decision («Объём правки: Глобально, все фазы», recorded in
`openspec/changes/archive/2026-10-08-harden-review-tier-2-eligibility/evidence/operator-review-tier-decision-2026-10-08.md`): the required
review class for **all phases and CONTROL** drops from DeepSeek tier 3 to Qwen tier 2 — the highest class a reviewer on
this host honestly self-attests. It extends the 2026-09-29 single-model decision, which lowered the tier-4 wall to the
then-honestly-available tier 3. Trigger evidence: two fresh read-only PRE attempts for `fix-rich-save-boundary-and-layout`
on 2026-10-08 preserved verbatim in that carrier's
`evidence/pre-review-attempts-2026-10-08.md` — each reviewer explicitly disclaimed tier-3 identity, so neither verdict
could be booked or relabelled.

| Item | Value |
|---|---|
| Machine change | `PHASE_POLICY[*].review` and `PHASE_POLICY.CONTROL.review`: `DEEPSEEK` → `QWEN`; `MODELS`, `modelTier`, `validateReview`, `validateControl`, Git probe, scope-drift logic untouched |
| Retained mechanics | `modelTier(reviewerModel) >= modelTier(REVIEW_MODEL)` (floor per control record), fresh-read-only context, non-empty SHA-256 fingerprints, pre/postconditions, OpenSpec Verify, parity, `MODEL_SWITCH_REQUIRED` |
| Red baseline (before edit) | `check:phase-gate` → `FAIL MODEL_SWITCH_REQUIRED: independent review requires DeepSeek-V4-Flash-0731-262k or stronger`; new unit test red on the same finding; new BDD scenario red (`-1 +0`) |
| After edit | `check:phase-gate` → `GATE_STATUS: PASS` with `review=Qwen3.8-Flash-Next-262k`; `tests/unit/phase-quality-gate.test.ts` 16/16; `test:bdd --tags @phase-quality-gates` 3/3 |
| Not created | No new upstream-execution evidence, no relabelling: `UPSTREAM_PARSER_ORACLE_MISSING` stays open and carried by `restore-parser-oracle`; `docs/COMPATIBILITY-MATRIX.md` untouched |

Honest limitation stated plainly: review strength on this host is bounded by what reviewers can honestly attest, and this
change lowers that bound relative to the 2026-09-29 policy. Tier 2 is a floor, not a cap — a genuinely stronger reviewer
stays eligible for every phase because tiers compare with `>=`, and remains the required choice for an escalation case
whenever one is actually available. The same limitation is what makes the ordering of this carrier unusual: while
`PHASE_POLICY` still demanded tier 3, no honest reviewer could produce this carrier's own PRE, so the policy edit is the
implementation under review (the shape archived `harden-phase-gates` used), with the red→green transcripts above as the
evidence a fresh read-only reviewer checks.

Closure (2026-10-08): the fresh read-only POST review ran in two rounds — round 1 issued an honest **POST FAIL** on three
procedural bookkeeping MUST-FIX items (half-applied permitted SHA refresh, uncommitted flip, missing POST report) with zero
implementation defects; the repairs stayed inside the rule's boundaries (`git diff cdf1fe4 a0cc683` = flip + checkbox + the two
permitted hash lines only) and round 2 re-verified them and issued **POST PASS** (fingerprint recount 14/14). `pnpm phase:post`
then returned `GATE_STATUS: PASS` and the carrier archived with `+1 added / ~1 modified` synced into the `phase-quality-gates`
main spec, both requirements checked byte-identical against the delta before check-in. The POST report additionally dropped its
own cross-fingerprint of the PRE report (the standing post-flip refresh legitimately rewrites the PRE file, which would forever
stale that entry; archived precedent never fingerprints gate reports inside each other). Task 3.3 sequencing executed
immediately after archive: `ACTIVE_CHANGE` returned to `fix-rich-save-boundary-and-layout` with its scope sections restored
verbatim from adf941b, `REVIEW_MODEL` re-recorded at the honest Qwen tier 2 class, and a freshly measured `BASE_COMMIT`; its PRE
must be booked at the new floor before any production edit.

## Journal/pages routing carrier — 2026-10-10

| Item | Value |
|---|---|
| Change / carrier | `add-journal-and-pages-navigation`, Phase 04 surface: real first-party addresses for journal days and pages (`/journal`, `/journal/<date>`, `/pages/<uuid>`), journal feed, page tree, namespace split, Local-button removal |
| Addressing equivalence boundary | The route grammar is a Tessera product decision. Pinned upstream Logseq addresses its DB app through its own scheme and query parameters, **not** through these paths, so this change produces **no** new upstream-execution evidence and claims none; `docs/COMPATIBILITY-MATRIX.md` is untouched because no compatibility level is added or relabelled. The nearest real upstream-execution rows (`tasks-journals`, `properties-classes`, `query-engine`) were re-run unchanged and stayed `compatible: true` |
| Contract restatements (not weakenings) | (1) the sidebar `СТРАНИЦЫ` counter and search list cover ordinary pages only — journal days are reached through `/journal/<date>` (delta requirement); (2) an address that resolves to no page draws a listing screen instead of `state.pages[0]`, which is also what a desktop cold start at `index.html` shows; (3) navigator entries became `<a href>` address carriers, so the locator role changed from `button` to `link` in `working-editor.spec.ts`/`cross-shell.spec.ts` while every assertion stayed verbatim |
| Contract strengthening found on the way | Desktop exit never reaches the renderer's `pagehide` session writer (measured: closing without an idle pause left `tessera.session.v1` absent), which the removed fallback used to mask. The pinned requirement `openspec/specs/desktop-cli-runtime/spec.md:166` ("restores … last opened page") is now honoured by persisting the session synchronously in the acknowledged close path. Regression fixtures: `client.spec.ts › SQLite runtime: independent editor saves and restarts`, `close-autosave.spec.ts` close scenarios — all close the window with no idle pause |
| Measurement defect fixed in a pinned test | `session-restore.spec.ts › selection and expanded block survive reload` waited for "the key exists" and read immediately, so it could observe the pre-click snapshot while the pinned ~300 ms debounce was still pending (measured: payload with pageId+selection lands ~500 ms after the control). The wait now polls the same four values the test asserts; the assertions themselves are unchanged |
| Full-suite state | `pnpm test:bdd` 142/142 scenarios (613 steps), `pnpm test:desktop` 24/24 after two rebuilds, unit+property `390 passed / 1 failed`, `pnpm test:parity` `35 passed / 1 failed`. The single failure in both is the pre-existing environment blocker below, not a routing observable |
| Open env gate (unchanged, not relabelled) | `UPSTREAM_PARSER_ORACLE_MISSING` — `deps/graph-parser/script/tessera_parser_oracle.cljs` still cannot be authored/executed on this host (Maven ignores the truststore → PKIX under the corporate MITM root); carried by the draft change `restore-parser-oracle`. Consequence stated plainly: `pnpm test` and therefore `pnpm verify` exit non-zero on exactly that one test on this machine, before and after this change |
| Process violation self-caught by the machine gate | A green-phase observation had been written into `design.md` (D8) after PRE booking, breaking the planning-set SHA freeze that `evidence/pre-implementation-gate.json` pins (`design.md` = `34d6734a…52fd`). `node scripts/phase-quality-gate.mjs --post` reported it as `stale fingerprint` before any POST report existed; the paragraph was removed and the file verified byte-identical to the booked fingerprint, and the content was relocated to `evidence/implementation-run-2026-10-10.md` §4.2 instead of re-fingerprinting the frozen artifact. Only the two entries the standing rule allows (`tasks.md`, `docs/phase-control/CURRENT_PHASE.md`) are re-measured; the other 15 map entries are untouched |
| Archive state (2026-10-10) | Fresh read-only POST PASS with empty mustFix booked at `archive/2026-10-10-add-journal-and-pages-navigation/evidence/post-implementation-gate.json`; `pnpm phase:post` printed `GATE_STATUS: PASS` before archival. `openspec archive --yes` absorbed `desktop-cli-runtime +1`, `editor-ui +2`, `tasks-journals +4` requirements (+7 requirements / +36 scenarios) and all seven requirement blocks were re-verified byte-verbatim against the deltas after the sync. Post-archive `openspec validate --all --strict` → `Totals: 22 passed, 0 failed (22 items)`. Control returned to `HANDOFF_REQUIRED` with `NEXT_PHASE_ALLOWED: false`; the gate now fails with `active OpenSpec change does not exist: add-journal-and-pages-navigation`, which is the expected end-of-roadmap terminal state (precedent 2026-10-08/2026-10-09) and is left unrepaired. This carrier still claims no parity evidence: no matrix row was added or relabelled |

