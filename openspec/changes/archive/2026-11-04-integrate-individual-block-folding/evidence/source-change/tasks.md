# Tasks

Все пункты ниже относятся к будущему apply. Apply разрешён пользователем; работа выполняется в отдельном worktree после собственного PRE PASS. Выполнение начинается после отдельного handoff и активации этого change; `update-compatible-dependencies` не заменяется автоматически. Каждый red-run сохраняется как evidence, после production edit выполняется green-run той же проверки. Завершённые пункты отмечены только по сохранённым green-логам; итоговый POST выполняется после всех обязательных проверок.

## 1. Контролируемая активация и BDD

- [x] 1.1 Выполнить отдельный handoff по phase-quality-gates: активировать `add-individual-block-folding`, зафиксировать scope (UI/session/helpers, tests и evidence/docs), baseline, честные model roles и exit criteria; сохранить текущие незавершённые чужие изменения. Проверка: `openspec validate add-individual-block-folding --strict` и `pnpm check:phase-gate`; audit должен указывать именно этот change, без архивирования другой фазы.
- [x] 1.2 Получить свежий независимый read-only PRE report с fingerprints planning artifacts, named product extension и scope, без самоодобрения implementer-context. Проверка: `pnpm phase:pre`; production edits разрешены только после PRE PASS и отсутствия MODEL_SWITCH_REQUIRED.
- [x] 1.3 Перенести каждый delta scenario в `tests/bdd/features/block-content-folding.feature` с тегом `@block-content-folding` и steps на candidate harness; сохранить mapping scenario -> test и исходные expanded geometry assertions. Проверка: `pnpm test:bdd --tags @block-content-folding` (до реализации ожидается зафиксированный RED).

## 2. Проекция и независимое локальное состояние

- [x] 2.1 Добавить минимальные failing unit tests в `tests/unit/block-content-folding.test.ts`: short/long/multiline, hardBreak, empty leading row, safe marks, opaque/structural projection и UUID-targeted preference transitions. Проверка: `pnpm test tests/unit/block-content-folding.test.ts` (сохранить RED до helper implementation).
- [x] 2.2 Добавить property coverage в `tests/property/block-content-folding-invariants.test.ts`: произвольные own-toggle sequences не меняют canonical input, tree visibility/preferences или другие UUID; projection не превращается в persisted document. Проверка: `pnpm test tests/property/block-content-folding-invariants.test.ts` (RED до реализации).
- [x] 2.3 Реализовать pure helper и отдельное локальное предпочтение по UUID, reuse safe inline rendering без графовых команд/HTML sinks. Проверка: `pnpm test tests/unit/block-content-folding.test.ts tests/unit/rich-readonly-view.test.tsx tests/property/block-content-folding-invariants.test.ts` и `pnpm check:boundaries`.

## 3. Контролы, измерение и реальные проходы редактирования

- [x] 3.1 Добавить failing component checks `tests/unit/block-content-view.test.tsx` и Playwright `tests/e2e/block-content-folding.spec.ts`: три случая, short parent, nesting independence, right icons/accessible labels, focus/keyboard, отсутствие кнопки в editing/МР, отсутствие сворачивания при закрытии МР, no edit activation from toggle, zero graph command/revision, full text wrapping, inline formatting, layout resize/sidebar/depth/zoom. Проверка: `pnpm test tests/unit/block-content-view.test.tsx` и `pnpm test:e2e tests/e2e/block-content-folding.spec.ts` (зафиксировать RED до реализации).
- [x] 3.2 Реализовать measured read-only content component и CSS; интегрировать right button в RichBlock без изменения left tree/fullscreen controls, добавить view-only Ctrl+Shift+Space с single-target routing. Проверка: `pnpm test tests/unit/block-content-view.test.tsx` и `pnpm test:e2e tests/e2e/block-content-folding.spec.ts`.
- [x] 3.3 До изменения edit transition дополнить этот Playwright suite failing cases: fold -> edit -> autosave -> exit -> fold, click into child, menu shown during exit и возвращение кнопки без наложения на МР, rejected save/draft recovery, remote content update, opaque round-trip и temporary fullscreen full view. Проверка: `pnpm test:e2e tests/e2e/block-content-folding.spec.ts` (новые кейсы должны дать RED на отсутствующем поведении).
- [x] 3.4 Интегрировать временное полное отображение при editing/fullscreen и восстановление предпочтения, используя текущие focus/settle/draft/revision paths. Сохранить expanded full-height regressions и DOM identity редактора. Проверка: `pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/editor-menu.spec.ts tests/e2e/working-editor.spec.ts tests/e2e/block-structure-keys.spec.ts` и `pnpm test:bdd --tags @block-content-folding`.

## 4. Сохранение сессии и пограничные ошибки

- [x] 4.1 Добавить failing unit/property cases для optional `foldedBlocks`: old v1 default, round-trip/filter live UUIDs, invalid payload, независимость tree/focus/drafts/fullscreen. Проверка: `pnpm test tests/unit/session-codec.test.ts tests/property/session-zoom-invariants.test.ts` (сохранить RED новых cases).
- [x] 4.2 Расширить codec/capture/restore, проверить отсутствие графовой миграции и сохранение view preference при навигации/reload; до browser wiring добавить RED cases для restore editing override и storage failure. Проверка: `pnpm test tests/unit/session-codec.test.ts tests/property/session-zoom-invariants.test.ts` и `pnpm test:e2e tests/e2e/block-content-folding.spec.ts`.
- [x] 4.3 Записать реализованное product extension, source mapping, ограничения upstream adapter и session rollback в `docs/VERIFICATION-LEDGER.md`/`docs/source-map.md`; architecture docs обновлять только если появилось явное новое архитектурное решение. Проверка: `pnpm check:specs` и `openspec validate add-individual-block-folding --strict`; evidence должно различать candidate PASS и upstream unavailable.

## 5. Интеграция и exit criteria

- [x] 5.1 Выполнить существующую parity suite для затронутых UI/render/outliner контрактов, не переписывая fixtures/test-double status для PASS; сопоставить новые candidate fixtures с delta scenarios и отдельно зафиксировать unavailable pinned browser oracle. Проверка: `pnpm test:parity`; отчёт не должен заявлять L5 upstream equivalence без executable adapter.
- [x] 5.2 Пройти полный integration gate и browser coverage, сохранив логи, fingerprints и phase exit-criteria mapping. Проверка: `pnpm test:bdd`, `pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/editor-menu.spec.ts tests/e2e/working-editor.spec.ts tests/e2e/block-structure-keys.spec.ts`, `pnpm verify`, `openspec validate add-individual-block-folding --strict`.
- [x] 5.3 Провести OpenSpec implementation verification и свежий независимый read-only POST review по финальным hashes; устранить замечания через scope и повторный review, не ослабляя tests/gates. Проверка: `pnpm phase:post`; все roadmap exit criteria и оба review reports должны пройти до archive.

## Workflow follow-up

- После exit criteria и POST PASS синхронизировать/архивировать через `openspec-archive-change`, затем проверить archived spec и `openspec validate --all --strict`.
- Сохранить существующие subtree controls и отсутствие raw graph writes как post-archive invariants. Следующая фаза требует отдельного reviewed handoff; автоматически её не запускать.

## 6. Implementation review repair

- [x] 6.1 Preserve the independent FAIL findings, resolve the unsupported-format planning contradiction using existing D1, replace generic BDD pass reuse with an exact scenario-to-shipped-check map, and book a fresh PRE before further production changes. Validate strict OpenSpec and machine PRE.
- [x] 6.2 Add the empty-opaque red regression and missing real-browser acceptance assertions; repair the fallback, retain pass-end rejected drafts without overwriting newer drafts, and narrow-screen fullscreen control separation, then run focused green, full BDD/browser regression, parity and `pnpm verify` with the installed POSIX shell on process PATH. Do not exempt required checks or weaken existing assertions.

- [x] 6.3 Preserve canonical content during untouched editor reactivation using a fresh PRE and a UI-only pass mutation guard; retain exact document equality, add explicit-confirmation/no-edit and actual-list-edit browser checks, then rerun the affected browser/BDD and integration gates.
