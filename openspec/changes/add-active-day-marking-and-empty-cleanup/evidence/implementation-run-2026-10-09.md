# Implementation run — add-active-day-marking-and-empty-cleanup (2026-10-09)

Carrier: phase 04 (`journals-and-queries`), `ACTIVE_CHANGE: add-active-day-marking-and-empty-cleanup`,
`BASE_COMMIT: f526e5f90fe55428b75cae27c573dd765a380e53` (planning set), PRE gate booked PASS with empty
mustFix at commit `f8264b0` (`evidence/pre-implementation-gate.json`, attempt №3 after two booked FAILs —
the FAIL reports are left untouched per standing rule).

Model policy (as recorded in `docs/phase-control/CURRENT_PHASE.md`): IMPLEMENTATION / TEST_FIX
DeepSeek-V4-Flash-0731-262k, REVIEW_MODEL Qwen3.8-Flash-Next-262k (honest tier-2 floor, fresh read-only
context). Operator-approved single-model policy; review class compared with `>=`.

Operator TODO this carrier answers (three observable behaviors): the open journal day was not marked on the
calendar; an emptied leaf block stayed on the page; an empty journal day stayed in navigation. Confirmed
product decisions: a block with children is never deleted, cleanup targets journal days only and fires on
leaving the page, and there is NO cleanup when the app closes (Non-Goal, pinned by 1.7).

Frozen implementation scope (`docs/phase-control/CURRENT_PHASE.md`, measured against BASE_COMMIT f526e5f):
`packages/domain/src`, `packages/graph-worker/src`, `packages/outliner/src`, `apps/web/src`, `tests/**`.
`git status --short` at the end of §2 lists exactly these areas:

```text
 M apps/web/src/main.tsx                      M tests/e2e/journal.spec.ts
 M apps/web/src/style.css                     M tests/e2e/session-restore.spec.ts
 M packages/domain/src/editor-protocol.ts     M tests/property/outliner-invariants.test.ts
 M packages/graph-worker/src/editor-runtime.ts M tests/unit/editor-runtime.test.ts
 M packages/outliner/src/index.ts             M tests/unit/outliner.test.ts
 M tests/bdd/features/journal.feature         M tests/bdd/steps/journal.steps.ts
 M tests/bdd/features/outliner.feature        M tests/bdd/steps/outliner.steps.ts
 M tests/desktop/close-autosave.spec.ts       ?? tests/bdd/features/block-settle.feature
 M tests/e2e/editor.spec.ts                   ?? tests/bdd/steps/block-settle.steps.ts
```

No file outside the frozen scope was touched. Transcripts live in `.tmp/` (git-ignored working evidence);
the count line of each is quoted verbatim below.

## 1. Red baseline (tasks 1.1–1.7)

### 1.1 BDD command level — `cucumber.js --config cucumber.mjs --tags=@journal` / `--tags=@editor`

```text
@journal  .tmp/bdd-journal-red.txt  8 scenarios (4 passed, 4 failed)
                                   62 steps (45 passed, 13 skipped, 4 failed)
@editor   .tmp/bdd-editor-red.txt   4 scenarios (4 failed)
                                   31 steps (15 passed, 12 skipped, 4 failed)
full set  .tmp/bdd-full-red.txt    126 scenarios (115 passed, 11 failed)
                                   505 steps (457 passed, 37 skipped, 11 failed)
```

Correct-reason reds: `page.delete` did not exist in `editorCommandSchema`, so the removal scenarios failed
at the command step; the D5 regression scenario failed because `journal.open` of a removed date resolved
back to the *dead* page (`:journal/date` lookup did not filter `:outliner/deleted`); the settle scenarios
failed because `block.content.settle` was rejected by the strict discriminated union. The four legitimately
green @journal scenarios are the pre-existing protection scenarios (idempotent open, canonical title,
display-format, rename rejection) — kept green on purpose.

Tag hygiene was verified before trusting any of this: `--tags=@editor` and `--tags=@outliner` are new tags
added inside `tests/**` (`block-settle.feature` feature tag, `outliner.feature` scenario tag), and every
transcript above prints a non-zero `scenarios` count, so no run could be falsely green through an empty
selection (`cucumber.mjs` passes no `--fail-empty-test-run`).

### 1.2 BDD outliner — `--tags=@outliner`

```text
.tmp/bdd-outliner-red.txt  3 scenarios (3 failed)
                           22 steps (7 passed, 12 skipped, 3 failed)
```

All three fail on «Remove a page … as one operation» because `createOutliner(:memory:)` had no
`deletePage` — the harness reaches it through a defensive cast precisely so the absence is the failure, not
a compile error.

### 1.3 Unit worker red — `pnpm test tests/unit/editor-runtime.test.ts`

```text
.tmp/unit-editor-runtime-red.txt   Test Files 1 failed (1)
                                   Tests 9 failed | 5 passed (14)
```

Failure classes (each matching one planned case a–i): unknown-discriminator rejection for
`block.content.settle`; `page.delete` rejected by the schema; settle of a leaf leaving the block alive;
settle of a block with children not preserving the child; `journal.open` returning the deleted page uuid;
an unparsable document deleting the block instead of rejecting. Green at red phase by design: the five
pre-existing command-table cases (idempotent replay, stale revision, undo of unrelated commands).

### 1.4 Unit outliner red — `pnpm test tests/unit/outliner.test.ts`

```text
.tmp/unit-outliner-red.txt    Tests 3 failed | 4 passed (7)
```

### 1.5 Property red — `pnpm test:property`

```text
.tmp/property-red.txt    Test Files 1 failed | 15 passed (16)
                         Tests 1 failed | 32 passed (33)
```

The single failure is the new `deletePage` invariant (page and its blocks must stop resolving live, `undo`
must reproduce the pre-removal live projection byte-for-byte, foreign pages untouched). No existing
invariant was edited, weakened or deleted — the diff of `tests/property/outliner-invariants.test.ts` is
additive (+36 lines).

### 1.6 e2e red — `pnpm test:e2e tests/e2e/journal.spec.ts` and the four-file set

```text
.tmp/e2e-journal-red.txt   8 failed / 6 passed (4.8m)
.tmp/e2e-settle-red.txt    9 failed / 1 skipped / 13 passed (6.4m)
```

The skip is the pre-existing `@phase-07 backlink panel …` skip, present at BASE_COMMIT. Red reasons were
all behavior-shaped: no `is-active`/`aria-current="date"` on the open day cell, month header not following
the opened day, emptied leaf surviving `Ctrl+Enter` and surviving the leave-click, empty day surviving in
navigation after leave, and the session store restoring a page that should no longer exist.

### 1.7 Desktop pin — measured chain (never a silent red)

`tests/desktop/close-autosave.spec.ts:143` («close: a cleared block and its journal day are left alone and
come back») pins the Non-Goal: closing the window with an unacknowledged emptied leaf must NOT delete the
leaf or the day, because cleanup is bound to leaving a page inside the app, not to close.

1. First execution ever (inside `pnpm test:bdd`, which shells this suite through
   `tests/bdd/steps/electron-desktop.steps.ts:23`) was **red for a harness reason**: my step used
   `getByRole('button', { name: 'Журнал' })`, which is a substring match and matched every calendar cell
   («Открыть журнал за …») → strict-mode timeout. A second harness defect surfaced next: the step assumed
   `journal.open` creates an initial block (it does not), and it cleared the leaf with `fill('')` instead of
   keyboard selection. Fixed to the shipped anchors (`Открыть сегодняшний день`, «Добавить блок»,
   `Control+A` + `Backspace`).
2. Behavior-red baseline could not be produced by waiting, because there is no cleanup on close to observe —
   so the pin's teeth were proven by mutation instead. With the desktop close handler switched from
   `flush()` to `flush('leave')` (a plausible wrong implementation that ends the editing pass on close), the
   pin goes red exactly where the Non-Goal lives:

   ```text
   .tmp/desktop-journal-mutation-red.txt  1 failed
     Error: на закрытии не удаляется ни блок, ни страница
     expect(locator).toHaveCount(expected) failed → unexpected value "1" (expected 2)
   ```

   The mutation was reverted immediately afterwards (`git diff` shows only `await flush();` restored), the
   desktop bundle was rebuilt, and the pin is green in the authoritative full desktop run (§3.2). This
   carrier therefore documents the pin as guard-class with a mutation proof rather than pretending a red
   baseline existed before the implementation.

## 2. Minimal implementation against the fixed cause (tasks 2.1–2.6)

### 2.1 Protocol — `packages/domain/src/editor-protocol.ts`

Two branches added to `editorCommandSchema`: `block.content.settle {uuid, document}` and
`page.delete {uuid}`. Diff size: `2 +`, nothing else in the snapshot/reply schemas.
`pnpm typecheck` clean (`.tmp/typecheck-impl.txt`; re-measured after the final renderer fix as
`.tmp/typecheck-impl4.txt`). Authority contract neighbors in
`.tmp/unit-journal-neighbors.txt` = `Test Files 4 passed (4)` / `Tests 14 passed (14)`.

### 2.2 Outliner — `deletePage(uuid)`

Single `mutate`, live page-guard (`Not a page` otherwise), page + every node whose `page === uuid` marked
deleted, so one `operationId` covers the subtree and one `undo` restores it (D4).

```text
.tmp/unit-outliner-green.txt   Tests 7 passed (7)
.tmp/property-green.txt        Test Files 16 passed (16) / Tests 33 passed (33)
```

### 2.3 Worker — `block.content.settle`, `page.delete`, D5 filter

`block.content.settle` parses the document FIRST (`parseRichDocument`), then deletes only a live **leaf**
whose `documentToPlainText().trim()` is empty, otherwise writes it as a normal content update; a missing or
non-block target is a no-op without a transaction (D9/(i)). `page.delete` refuses anything without a
`:journal/date` string (`Удалять можно только страницу журнала`), no-ops while live blocks remain, and
otherwise delegates to `deletePage`. `journalPageForDate` now filters entities carrying
`:outliner/deleted = true`, which is what makes a reopened date resolve to a fresh live page (D5).

```text
.tmp/unit-worker-green2.txt   Tests 14 passed (14)          (2.3 as implemented)
.tmp/unit-worker-green3.txt   Tests 16 passed (16)          (after the 3.1a cases were added)
.tmp/unit-journal-neighbors.txt Test Files 4 passed (4) / Tests 14 passed (14)
```

### 2.4 Renderer, ending the editing pass

`editing` ref mirrors the mounted editor; `settleBlock(uuid)` takes the document from `pending` and falls
back to `committed` (the case where background autosave already consumed the draft), drops `pending`, and
bypasses the same-document coalescing guard when the outcome is empty, sending `block.content.settle`
instead of `block.content.set` (D2/D8). `flush`/`commitAll` gained `keep | leave`; `keep` (periodic autosave)
is byte-identical in behavior, `leave` settles the open pass **before** the navigation command. Only
graph-state rejections are quiet (`/not found/i`, `Not a page`, `только страницу журнала`); protocol/schema
rejections and `STALE` stay visible through `error`/`failedSave` (D9), and a quiet rejection restores the
draft into `pending`.

Verified by the green four-file run (§2.5): `editor.spec.ts` pins
«leaving an emptied leaf by activating another block settles it like Ctrl+Enter» and
«background autosave of an erased draft keeps the block while the edit is open» (the `keep` guard), plus the
two unchanged pre-existing `@phase-07` pins and both `autosave.spec.ts` pins.

### 2.5 Renderer, day cleanup and calendar

`openedPageUuid` records only an explicit hash→page resolve; the diff effect ends the open editing pass and
then issues `page.delete` for the page left behind when it was a journal day with zero live blocks. The
`pages[0]` fallback is never a candidate (D3), which is what keeps an ordinary page and a never-opened day
alive. Calendar cells of the open day get `is-active` + `aria-current="date"` while `.is-today` keeps its own
sign (D6), and `apps/web/src/style.css` adds the `.cal-day.is-active` rule right after `.cal-day.is-today`.

**Registered deviation from the literal wording of D7.** The task text prescribes the month cursor as an
effect on `page?.journalDate`. Implemented literally, it re-fired on *every* snapshot object — the renderer
polls `client.reload()` every 2 s and each reply freezes a fresh snapshot — so any background revision
snapped the cursor back to the open day's month and manual month stepping could never converge on a far
month. The cursor now follows the *identity* of the explicit resolve (`followedPage` ref) plus an explicit
`setCalOffset` at the moment a day cell is clicked; the observable contract («opening a journal day shows
that day's month») is unchanged, and background churn no longer moves a cursor the user has stepped.
Measured defect and regression pin:

```text
.tmp/e2e-d7-red.txt    2 failed   — «reopening a removed day yields a fresh live canonical page»:
                                    `календарь не дошёл до месяца 2031-03-26`
                                 — «stepping the calendar away from the open day survives a background graph
                                    revision»: `открытый день не возвращает курсор в свой месяц`,
                                    expected `октябрь 2031 г.`, received `август 2031 г.`
.tmp/e2e-d7-green.txt  2 passed   (same selector set, after the identity-keyed cursor)
```

The second test is the permanent regression fixture for this defect.

**Self-review correction booked after that green pair.** Diffing `apps/web/src/main.tsx` before commit
showed that the temporary buggy variant used to capture `.tmp/e2e-d7-red.txt` had also removed the explicit
`setCalOffset(monthOffsetFromToday(iso))` from `openJournal`, and restoring the effect alone did not put it
back. The consequence was real: «Сегодня» pressed while the calendar browses another month no longer moved
the cursor to the current month (the pre-change code always did `setCalOffset(0)` there), because re-opening
the already open day produces no resolve transition for the effect to react to. The explicit click-time set
was restored next to the identity-keyed effect, and a second permanent pin now covers that half of D7 —
`the Today button brings the cursor back to the current month from a far opened day`. Because a renderer file
changed again, the affected suites were re-measured afterwards and those runs are the authoritative §2/§3
numbers: `.tmp/full-e2e-final.txt` and `.tmp/package+desktop` `.tmp/full-desktop-final.txt` (§3.2 below).
Nothing measured before this correction is presented as final.

### 2.6 BDD green

```text
.tmp/bdd-journal-green.txt   8 scenarios (8 passed)  / 62 steps (62 passed)
.tmp/bdd-editor-green.txt    4 scenarios (4 passed)  / 31 steps (31 passed)
.tmp/bdd-outliner-green.txt  3 scenarios (3 passed)  / 22 steps (22 passed)
```

### e2e green set (four affected files)

```text
.tmp/e2e-settle-green3.txt   25 passed / 1 skipped (2.6m)
```

`1 skipped` is the pre-existing backlink-panel skip. Diagnostic intermediate run
`.tmp/e2e-settle-green.txt` (`3 failed / 1 skipped / 21 passed`) is deliberately **not** booked as a §2
measurement: it ran while product edits were still in flight (the dev server serves sources, so a run can
absorb a half-finished edit). Its three failures were real defects and each is now pinned:

1. `an ordinary page without blocks survives being left` — the pin read the snapshot before the queued
   navigation task created the page, i.e. it measured queue speed rather than the contract; it now waits for
   the page to appear (`expect.poll`) before asserting zero blocks and survival.
2. `a journal day the user never opened is not a removal candidate` — caught the D7 defect described above
   (the `pages[0]` fallback dragged the cursor outside the ±72-month parse window).
3. `session: a removed empty journal day is not restored on reload` — read `localStorage` before the
   restore path had compared the stored payload with the live graph; it now polls for the degraded rewrite
   (both `pageId` and raw payload), which is what D3 actually guarantees.

## 3. Neighbour suites (tasks 3.1–3.2)

Targeted neighbors — `web-draft-boundary`, `editor-ui`, `editor-keymap`, `session-codec`:

```text
.tmp/unit-neighbors-31.txt   Test Files 4 passed (4) / Tests 32 passed (32)
```

§3.1a (races and rejection channels pinned by code, not prose) lives in
`tests/unit/editor-runtime.test.ts`:
«settles content the background save already committed as a second transaction and stays idempotent»
(autosave commits the emptied draft, settle then deletes → `revision +2` is legal, `pending`/`committed`
drop the removed uuid, a repeated settle is a no-op, `undo` returns the leaf) and
«separates the quiet graph-state rejection from the visible protocol rejection of a settle» (repeat
`page.delete` → rejection without `issues`; settle with an extra field → `issues` present, revision
untouched). Both are green inside `.tmp/unit-worker-green3.txt` (16/16); their e2e counterparts are the
timing pin in `journal.spec.ts` and the `keep` guard in `editor.spec.ts` of the green set above.

Full serial sets (task 3.2), each command run to completion before the next one started:

```text
pnpm test            .tmp/full-test.txt      Test Files 1 failed | 101 passed (102)
                                             Tests 1 failed | 378 passed (379)
     → the only failure is tests/parity/parser-references.test.ts with UPSTREAM_PARSER_ORACLE_MISSING,
       the unchanged Phase 03 allowed red. The two additional reds in the planning baseline
       (`planning-baseline.txt`: 3 failed | 361 passed) were `tests/unit/phase-quality-gate.test.ts`
       git-fixture failures ("Command failed: git … commit -q -m fixture baseline") — environmental on this
       host at planning time and green here; nothing in this carrier touched that suite.
pnpm test:bdd        .tmp/full-bdd.txt        126 scenarios (126 passed) / 505 steps (505 passed)
pnpm test:property   .tmp/full-property.txt   Test Files 16 passed (16) / Tests 33 passed (33)
pnpm test:e2e        .tmp/full-e2e.txt        46 passed / 1 skipped
     → the skip is the pre-existing `test.fixme` wiki-link case; all neighbor files
       (working-editor, interior-edit, rich-save-boundary, stale-session, block-layout, zoom) are green.
pnpm build:desktop && pnpm package:desktop && pnpm test:desktop
                     .tmp/full-desktop.txt    17 passed
     → packaged smoke + cross-shell byte-exact after the renderer edits, plus the new close-carve-out pin
       from task 1.7.
pnpm test:parity     .tmp/full-parity.txt     Test Files 1 failed | 16 passed (17)
                                             Tests 1 failed | 35 passed (36)  (task 5.1, same allowed red)
```

The BDD set needed a second pass: the first full run measured `126 scenarios (125 passed, 1 failed)` because
the `electron-desktop` scenario shells `tests/desktop/close-autosave.spec.ts`, whose new pin carried the
harness defects described in §1.7. After the harness was fixed the same set is 126/126 — no step, scenario or
assertion was edited to get there.

## 3a. Итоговая серия после самоисправления (authoritative)

После возврата `setCalOffset(monthOffsetFromToday(iso))` в обработчике открытия дня и добавления пина
«the Today button brings the cursor back to the current month from a far opened day» вся проверка была
прогнана заново одной последовательной серией. Именно строки ниже считаются итоговыми; транскрипты §1–§3
оставлены как измерения промежуточных состояний и не выдаются за финальные.

| Команда | Итог | Транскрипт |
| --- | --- | --- |
| `pnpm typecheck` | `tsc -p tsconfig.json --noEmit` без строк `error TS` | `.tmp/typecheck-impl6.txt` |
| `pnpm test:e2e` | `47 passed / 1 skipped` (skip — предсуществующий `test.fixme` wiki-link) | `.tmp/full-e2e-final.txt` |
| `pnpm package:desktop` | успех, свежий бандл `dist/desktop/web/assets/index-DYeqZGj5.js` | `.tmp/full-package-final.txt` |
| `pnpm test:desktop` | `17 passed` против этого бандла | `.tmp/full-desktop-final.txt` |

Счётчик e2e вырос с 46 до 47 ровно на один новый пин; остальной набор не изменился. Desktop-набор
прогонялся уже против упакованного бандла с восстановленным курсором, что и требовалось после правки
renderer'а. Уточнение к §2.5: `.tmp/typecheck-impl5.txt` и `.tmp/e2e-settle-green2.txt` относятся к этапу
починки D7-дефекта (идентичность резолва в эффекте), то есть к состоянию **до** возврата переноса курсора в
обработчике открытия — финальными для этой ветки являются строки таблицы выше.

## Registry of repinned pre-existing tests

| Test | Status | Reason | Red quote (measured) | Green |
| --- | --- | --- | --- | --- |
| `calendar navigates between days creating distinct read-only canonical pages` (`tests/e2e/journal.spec.ts:140`) | repinned, not weakened | It created two days with **zero** blocks and expected both to stay alive; under the new contract a day left empty is removed. Repinned by giving each day a text block, which is the situation the pin was actually about (two distinct live canonical pages). | Pre-edit body (verbatim from `f8264b0`) replayed against the implementation in a throwaway harness: `expect(created).toHaveLength(2)` → `Expected length: 2 / Received length: 1`, received array holding only `2026-11-01` (`.tmp/e2e-repin-red.txt`, `1 failed`; harness deleted immediately after capture, `git status` confirms nothing extra under `tests/e2e`). | `.tmp/e2e-journal-repoint-green.txt` = `1 passed`; also `ok 12` in `.tmp/e2e-settle-green3.txt`. |
| `an ordinary page without blocks survives being left` / `a journal day the user never opened is not a removal candidate` / `session: a removed empty journal day is not restored on reload` | new pins, hardened after their own red | Read snapshots too early (queue speed, D7 cursor drag, restore-before-rewrite). | Their red lines are quoted in §2.5 above (`.tmp/e2e-settle-green.txt`). | `.tmp/e2e-settle-green3.txt` (25/1). |

No assertion, fixture, seed, baseline or review report was weakened to obtain a green result.

## Registry of carve-outs and accepted deviations

1. **`journal.open` idempotency vs. removal.** `openspec/specs/tasks-journals/spec.md:42-48` («Journal
   lookup is idempotent … same UUID») holds while the page is alive. A removed page stops being the identity
   of the date, because `journalPageForDate` now filters `:outliner/deleted`; reopening the date therefore
   yields a fresh UUID by design (pinned by `reopening a removed day yields a fresh live canonical page` and
   by the BDD scenario of the same shape). The existing requirement is not rewritten — no MODIFIED delta,
   the new behavior rides on the ADDED requirement, and the idempotency scenario stays green untouched
   (`ok 9 opening the calendar day twice is idempotent…`).
2. **`revision + 2` in the autosave/settle race.** An emptied draft can be committed by background autosave
   and only afterwards deleted by the settle command; these are two distinct domain transactions with two
   monotonic revisions, which the architecture contract allows (one operation may span several datoms, every
   commit advances the revision). Pinned as legal by the 3.1a unit case instead of prose.
3. **Cleanup on close is a Non-Goal.** Leaving an emptied day open and closing the window does NOT delete
   anything (operator decision), pinned by `tests/desktop/close-autosave.spec.ts:143`; see §1.7 for the
   honest status of that pin and §1.7a for its teeth-proof.
4. **Dated archive path (`PROCESS_CONTROL_SCOPE`).** Known deterministic gate behavior when a change is
   archived on a calendar day other than its planning date; recorded here so a POST run on a later day does
   not read as a new defect.
5. **Month cursor identity rule (D7 refinement).** Described in §2.5; observable contract unchanged,
   background churn no longer hijacks manual navigation, regression-pinned.
6. **`editor-ui` Ctrl+Enter requirement, no MODIFIED delta.** `openspec/specs/editor-ui/spec.md:77-78`
   («Ctrl+Enter SHALL commit the block content through one semantic content intention and restore focus to the
   block tree») after the sync sits next to the new ADDED requirement that an emptied leaf is removed at the
   end of the editing pass. Both hold together: Ctrl+Enter still issues exactly one semantic content intention
   (`block.content.settle` for the pass end, `block.content.set` otherwise — never two transactions for one
   pass, see the 3.1a idempotency case), and focus restoration is pinned by
   `leaving an emptied leaf by activating another block settles it like Ctrl+Enter`. Pre-existing Ctrl+Enter
   pins use non-empty content and stayed green untouched; only the new pins erase text on purpose. Registered
   here instead of shipping a MODIFIED delta (PRE non-critical finding №4).

## 4. Ledger and specs (task 4.2)

`docs/VERIFICATION-LEDGER.md` row `TESSERA-EMPTY-BLOCK-AND-DAY-CLEANUP` — see the ledger diff; finding
source is the operator TODO of 2026-10-09 (open day not highlighted, empty leaves and empty days
accumulated, no page-removal command existed, `:journal/date` resolution did not filter soft-deleted
pages). Not registered as an upstream deviation; no compatibility-matrix level is re-marked.

## 5. Parity, полная проверка и гейты (tasks 5.1–5.4)

| Task | Команда | Итог | Транскрипт |
| --- | --- | --- | --- |
| 5.1 | `pnpm test:parity` | `Test Files 1 failed \| 16 passed (17)` / `Tests 1 failed \| 35 passed (36)`; падение — только `tests/parity/parser-references.test.ts` с `UPSTREAM_PARSER_ORACLE_MISSING`. Test doubles (`tests/parity/doubles/`) и уровни `docs/COMPATIBILITY-MATRIX.md` не перемаркированы | `.tmp/full-parity.txt` |
| 5.2 | `pnpm verify` | `Architecture boundaries: OK`, `Specs: OK (21 capabilities)`, `GATE_STATUS: PASS`, `tsc -p tsconfig.json --noEmit` без `error TS`, `Test Files 1 failed \| 101 passed (102)` / `Tests 1 failed \| 378 passed (379)`. Единственное падение — тот же разрешённый оракул, поэтому вся цепочка завершается `ELIFECYCLE Command failed with exit code 1`: состояние совпадает с базовой линией планирования, красный не подавляется | `.tmp/verify-final.txt` |
| 5.3 | `pnpm exec openspec validate --all --strict` | `Totals: 23 passed, 0 failed (23 items)`; INFO-строк 9, все — «Requirement text is very long» в main-спеках, собственный change прошёл `✓` без предупреждений | `.tmp/validate-final.txt` |
| 5.4 | `pnpm exec openspec status --change add-active-day-marking-and-empty-cleanup` | `Progress: 4/4 artifacts complete` / `All planning artifacts complete!` | `.tmp/status-impl-final.txt` |

Реализация и тесты зафиксированы коммитом `d650c01ba975632669054224151e57b7bc482ce0` (реальные SHA ленты
носителя: планинг `f526e5f`, handoff `6001447`, FAIL попытки №1 `7f8635e`, FAIL попытки №2 `82f3128`, PRE PASS
попытки №3 вместе с флипом в `IMPLEMENTATION` — `f8264b0`). `docs/phase-control/CURRENT_PHASE.md` переключён на
`PHASE_STATUS: VERIFICATION`; стоячее правило задачи 0.3 при этом ограничивает правки SHA-записями
`CURRENT_PHASE.md`/`tasks.md` — машинный `evidence/pre-implementation-gate.json` и оба FAIL-отчёта после букинга
не изменялись, вердикты PRE не переписывались.

Оговорка честности: первая версия этого букинга содержала три несуществующих SHA (`43b7d22`, `9a4128c`,
`6086600`), попавших сюда из скомпрессированного саммари предыдущей сессии. Все три проверены
`git log`/`git cat-file` как отсутствующие и заменены фактическими до коммита; инцидент зарегистрирован здесь,
а не вытерт.

## 6. Ответ на одиннадцать non-critical находок PRE

Control-рекорд требует, чтобы находки попытки №3 были **отражены в evidence**, а не устранены молча.
Нумерация — порядок массива `nonCriticalFindingsToRecordInEvidence` в `evidence/pre-implementation-gate.json`.

1. **Буквальная формулировка владельца settle.** Команду шлёт функция конца редакционного прохода —
   `settleEditing()` (`apps/web/src/main.tsx:129`), которую `commitAll` вызывает при режиме `leave` до
   собственного цикла `block.content.set` (`:168`); сама `settleBlock(uuid)` удаляет черновик из `pending` до
   отправки (`:146`), поэтому цикл `commitAll` уже не видит этот uuid и второй транзакции не получается. В
   design D2 владелец назван `finishEditing`; в реализации функция называется `settleEditing` — имена
   различаются, обязанность та же.
2. **Гонка активации другого блока.** Закреплено пином
   `leaving an emptied leaf by activating another block settles it like Ctrl+Enter`
   (`tests/e2e/editor.spec.ts:60`): после клика по другому блоку проверяется
   `expect(second).toBeFocused()` и повторно `expect(…), 'Rich текст блока').toBeFocused()` после возврата
   активацией, то есть только что активированный блок остаётся редактируемым; зелёный — `.tmp/full-e2e-final.txt`.
3. **Ссылка, меняющая страницу мимо `navigate()`.** В текущем дереве это бренд-ссылка
   `<a className="brand" … onClick={() => setPageId('')}>` (`apps/web/src/main.tsx:438`, якорь находки
   `:332` уехал из-за правок выше по файлу). Она не трогает `location.hash`, поэтому hashchange-пути нет;
   cleanup эффекты keyed по идентичности резолва (`openedPageUuid` :351-357), так что уход через эту ссылку
   обрабатывается тем же механизмом, что и навигация. Фиксируется утверждением (находка допускала
   «утверждение или пин»); отдельного e2e-пина на бренд-ссылку не добавлялось.
4. **Carve-out без MODIFIED-дельты для `editor-ui` «Ctrl+Enter SHALL commit … one semantic content
   intention»** — зарегистрирован в реестре carve-out'ов выше как пункт 6 (соседство с новым требованием об удалении пустого
   листа; противоречия в пинах нет: существующие пины используют непустое содержимое, а новые используют
   пустое именно ради нового требования).
5. **Видимость `Invalid rich block document` для settle (D9).** Пин
   `keeps a block whose settle document cannot be parsed and reports the rejection`
   (`tests/unit/editor-runtime.test.ts:191`) шлёт протокольно-валидный, но графово-невалидный документ
   (`{type:'doc',content:[]}`) и ждёт `rejects.toThrow(/rich block document/i)` с неизменным revision и живым
   блоком; отдельно `separates the quiet graph-state rejection from the visible protocol rejection of a settle`
   (:269) разделяет тихий канал отказов состояния графа и видимый схемный отказ.
6. **Фича не должна ломать `@phase00`-подсчёт.** `tests/unit/bdd-config.test.ts:8` считает
   `sources.plan` — количество сценариев, помеченных `@phase00`, а не число фич; новая
   `tests/bdd/features/block-settle.feature` тега `@phase00` не несёт, счётчик остаётся 9 (файл не
   правился, зелёный в полном наборе `.tmp/verify-final.txt`).
7. **Новые итоги BDD вместо сверки с базой.** Забукианы как есть: `126 scenarios (126 passed)` /
   `505 steps (505 passed)` — база `115/420` не используется как ожидание. Окруженческий класс
   git-фикстур `tests/unit/phase-quality-gate.test.ts`, дававший два падения в базовой линии планирования,
   в этих прогонах зелёный (см. §3).
8. **Косметика якорей/опечаток в планирующих артефактах.** Подтверждены измерением: `design.md:103`
   ссылается на `apps/web/src/autosave.ts:30-52`, `proposal.md:19` содержит слитное «`).more того» —
   обе строки живы. Планирующий набор заморожен SHA-картой PRE-ревью попытки №3, поэтому косметика
   **регистрируется, а не правится** (правка сломала бы отпечаток замороженного набора); на поведение и
   на scope она не влияет.
9. **Ранее декларированные риски** (датированный архивный путь `PROCESS_CONTROL_SCOPE`, легальность
   `revision +2` при гонке autosave/settle, carve-out идемпотентности `journal.open`) — в реестре
   carve-out'ов выше, без изменений.
10. **Ошибки якорей в самих забуканных FAIL-отчётах** (попытка №2: `autosaveTask` :317 vs факт :276,
    Ctrl+S :353 vs :328, close-flush :325 vs :290, undo `outliner/index.ts:142` vs :139, ленивый ремонт
    `editor-runtime.ts:126-130` vs :119-123) — отчёты не правятся; в этом evidence везде используются
    фактические якори текущего дерева, и там, где номер сместился из-за моих правок, это отмечено (п. 3).
11. **Provenance букинга** (attempt-1 в `7f8635e`, attempt-2 в `82f3128`, review попытки №3 на HEAD
    `82f3128`) и правило «при флипе обновляется только SHA-запись» — зафиксированы в tasks 5.4 и в §5 выше.

## 6a. POST-ревью (task 5.5): попытка №1 FAIL → ремонт bookkeeping → попытка №2 PASS

Попытка №1 — свежая строго read-only сессия на HEAD `899f5c1` (запрещённые к чтению PRE-артефакты она не
открывала, заморозку доказывала git-блобами). Вердикт `POST FAIL`, `mustFix` из двух пунктов, оба — про
bookkeeping, ни один про продукт:

1. `node scripts/phase-quality-gate.mjs --post` падал ТРЕМЯ находками вместо одной: два `stale fingerprint`
   (`tasks.md`, `docs/phase-control/CURRENT_PHASE.md`) внутри уже забуканного
   `evidence/pre-implementation-gate.json` плюс `missing post review report`. Причина: flip-коммит тронул
   control-файл, а стоячее правило требует обновить ровно эти две SHA-записи в существующих gate-отчётах.
2. `tasks.md` оставлял `- [ ] 2.4`, хотя его же Замер-блок и текст VERIFICATION-флипа утверждали, что §2
   закрыт целиком.

Отчёт попытки №1 букован неизменяемым файлом `evidence/post-implementation-gate-attempt1-fail.md` и не
правился. Ремонт — коммит `989c42c`: тик 2.4 с честным уточнением формулировки (имена функций
`settleEditing`/`settleBlock`; у браузерного `hashchange` нет предшествующей команды, поэтому settle идёт на
переходе резолва в том же effect) и ровно две SHA-записи в PRE-отчёте; после этого `--post` снова даёт ровно
одну находку `missing post review report` (`.tmp/post-round1fix.txt`), то есть fail-closed состояние
доказано, а POST-отчёт заранее не бронировался (каталог `evidence/` показан ревьюером: файла нет).

Попытка №2 — новая свежая строго read-only сессия на HEAD `989c42c`: `POST PASS`, `mustFix: []`,
`archiveAllowed: true` (с явной оговоркой «только по цепочке букинг → `pnpm phase:post` → архив»). Ревьюер
сам снял: побайтовый дифф PRE-отчёта относительно `f8264b0` (изменено ровно два значения, а не три — этой
цифрой он же поправил формулировку своего задания), независимый пересчёт sha256 по байтам worktree, scope по
всем коммитам `f526e5f..HEAD` (30 путей, все в двух scope-секциях), pathspec-дифф защищённых путей (пусто),
целость замороженного планинга относительно `82f3128`, authority-грепы в `apps/**` (no matches), тест-дифф
(1064 добавления при 3 удалениях, все три объяснены и не содержат удалённых assert), ledger `2 0` при
неприкосновенной матрице, `--audit` PASS и `--post` fail-closed, ровно один vitest-прогон
(`tests/unit/editor-runtime.test.ts` = `Tests 16 passed (16)`), сверку четырёх финальных транскриптов.
Его non-critical находки учтены: букирую отчёт попытки №1 (сделано), исправляю неверное описание замера 5.3
(сделано — см. §5 выше: INFO-строк 9, все про длину требования в main-спеках), регистрирую отложенность
cleanup для бренд-ссылки и расхождение именования владельца прохода (уже в реестре carve-out'ов и §6 п.1).

Отпечатки артефактов POST-отчёт несёт собственные, переснятые реализующей сессией по байтам дерева после
всех bookkeeping-правок; значение `scripts/phase-quality-gate.mjs` в payload попытки №2 было переписано
ревьюером с искажением символа — забукано фактически измеренное
(`15df525bed002a275eaf02124bc6958aa39619c9fe596130dc91b651d1cabe6c`), как и в PRE-букинге.

## 7. Что осталось до закрытия

Архив (task 5.6) с побайтовой сверкой трёх дельт (`tasks-journals`: 2 ADDED; `editor-ui`: 1 ADDED;
`outliner`: 1 ADDED) и финальным `openspec validate --all --strict`. Ожидается предсказуемое падение
`PROCESS_CONTROL_SCOPE` из-за датированного архивного пути (carve-out №4/№9) — оно регистрируется, а не
обходится. `PHASE_STATUS` и `ARCHIVE_ALLOWED` в control-рекорде до зелёного `pnpm phase:post` не меняются.
