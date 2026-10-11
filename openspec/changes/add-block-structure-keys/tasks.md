# Tasks

Порядок: красные тесты → реализация → регрессия → гейты носителя. Parity-фикстуры для хоткеев не требуются (продуктовая директива оператора, см. proposal.md «Impact»); structural-примитивы уже покрыты parity фазы 02.

## 1. Планировочные гейты носителя

- [x] 1.1 Флип `docs/phase-control/CURRENT_PHASE.md` на нового носителя: ACTIVE_CHANGE=add-block-structure-keys, ACTIVE_PHASE=07, BASE_COMMIT = машинно снятый `git rev-parse HEAD`, PHASE_STATUS=PLANNING, PRE/POST REQUIRED, ARCHIVE_ALLOWED/NEXT_PHASE_ALLOWED=false, скоупы файлов (main.tsx, editor-protocol.ts, editor-runtime.ts, tests/e2e/**, openspec/changes/add-block-structure-keys/**) — проверка `pnpm check:phase-gate` показывает согласованный статус без неожиданных расхождений
- [x] 1.2 Свежее read-only PRE-ревью планирования суб-агентом (вердикт записывается только по факту ревью), перебронирование отчёта, машинные хеши `node .tmp/book-gate-hashes.mjs`, затем `pnpm phase:pre` — PASS

## 2. Красные тесты первыми

- [x] 2.1 Новый e2e-суит `tests/e2e/block-structure-keys.spec.ts`: все 13 сценариев дельты (вставка ниже как сиблинг и как первый вложенный, вставка выше, раскрытие свёрнутого предка, раскладко-независимость по event.code, Esc на пустом листе с undo, Esc на пустом родителе, Esc при открытом меню, Esc на непустом, Ctrl+Tab под предыдущий сиблинг с сохранением каретки, Ctrl+Shift+Tab после бывшего родителя, оба no-op на границах) — красное состояние 9 failed / 4 passed зафиксировано в evidence/implementation-run-2026-10-11.md; зелёный прогон 13 passed (27.3s)
- [x] 2.2 Контрактные тесты протокола в `tests/unit/editor-runtime.test.ts` (`tests/unit/editor-worker.test.ts` не изменён — его стоящий пин даёт слагаемое зелёного 20 = 19 + 1): anchor принимается схемой, переводы `'after'`/`'before'`/`'first-child'` дают ожидаемый порядок детей, расхождение `parent` с anchor отклоняется без изменения графа; «settle пустого документа у блока с детьми сохраняет блок» закреплён ранее существовавшим контрактом runtime-суита («empties a block that has children…») и новым красным-первым e2e-тестом «Escape keeps an emptied block that still has children», без отдельного нового unit-контракта — красное состояние 1 failed / 18 passed (Unrecognized key: "anchor") зафиксировано в run-doc; после реализации 20 passed / 0 failed

## 3. Протокол и воркер

- [x] 3.1 `packages/domain/src/editor-protocol.ts`: опциональный `anchor { block, placement: 'before'|'after'|'first-child' }` в `block.insert` — проверка `pnpm exec vitest run tests/unit/editor-runtime.test.ts tests/unit/editor-worker.test.ts` (якорные кейсы зелёные, payload'ы без anchor без изменений)
- [x] 3.2 `packages/graph-worker/src/editor-runtime.ts`: транзляция anchor в позиции аутлайнера (`{kind:'before'|'after', block}` / `{kind:'first-child', parent}`) и валидация согласованности `parent`; без anchor поведение прежнее (`last-child`) — проверка `pnpm exec vitest run tests/unit/editor-runtime.test.ts tests/unit/editor-worker.test.ts`

## 4. Рендерер

- [x] 4.1 `apps/web/src/main.tsx` (RichBlock): распознавание Ctrl+Shift+ArrowDown/ArrowUp, Ctrl+Tab, Ctrl+Shift+Tab и Escape по физическим кодам в onKeyDown обёртки с `preventDefault()`, проп `childCount` и явные колбэки App; приоритет «Escape закрывает только меню» сохранён — проверка `pnpm exec playwright test tests/e2e/block-structure-keys.spec.ts`
- [x] 4.2 `apps/web/src/main.tsx` (App): обработчики вставок через `command()` с anchor, indent/outdent выделением `[block.uuid]`, Esc-путь с живым документом TipTap через единый settle-путь (опциональный явный документ в `settleBlock`) и `endFocus()`; раскрытие свёрнутых предков нового блока конвейером `command()` — проверка `pnpm exec playwright test tests/e2e/block-structure-keys.spec.ts` (полностью зелёный, 13/13)

## 5. Регрессия и полная верификация

- [x] 5.1 Стоячие смежные e2e не сломаны: `pnpm exec playwright test tests/e2e/editor.spec.ts tests/e2e/editor-menu.spec.ts tests/e2e/working-editor.spec.ts` — 27 passed / 1 skipped (59.0s), exit 0; skip — существующий пин backlink-панели
- [x] 5.2 Полная верификация репозитория: `pnpm verify` — boundaries OK, specs OK (21), audit GATE_STATUS PASS (без scope-drift и MODEL_SWITCH_REQUIRED), typecheck 0; vitest 420 passed / 1 failed — единственный красный стоячий UPSTREAM_PARSER_ORACLE_MISSING (фаза 03, carried state; зафиксировано в run-doc)
- [x] 5.3 Полный e2e-прогон всех suit'ов фоном (`pnpm exec playwright test`, длинный ~6 мин) перед POST-гейтом — 131 passed / 1 skipped (6.9m), exit 0; skip — существующий пин backlink-панели

## 6. Гейты завершения носителя

- [x] 6.1 Свежее read-only POST-ревью суб-агентом, перебронирование отчёта, машинные хеши `node .tmp/book-gate-hashes.mjs`, затем `pnpm phase:post` — VERDICT PASS, mustFix none, четыре advisory разрешены при бронировании; оба gate-отчёта перебронированы машинными хешами (10 + 14 артефактов); `pnpm phase:post` → GATE_STATUS: PASS
- [x] 6.2 Коммит всех изменений на ветку add-block-structure-keys; проверка `git status` — рабочее дерево чистое (86f3f26, 14 файлов, +1035/−36)

## Workflow follow-up

- Живая ручная верификация оператором в работающем приложении (его наблюдение авторитетнее автотестов).
- Архивация чейнджа и merge в main — только по явному слову оператора.

## 7. Итерация 2: клик вне блока завершает проход (директива оператора 2026-10-11)

- [x] 7.1 Дельта-спека: требование «A click outside the block ends the editing pass» + три сценария (пустое место страницы, показанное меню, нечитанный черновик); design D5; proposal; флип контрольной записи VERIFICATION→IMPLEMENTATION с расширением скоупа на tests/e2e/editor-menu.spec.ts — `pnpm exec openspec validate --all --strict` → 24 passed / 0 failed
- [x] 7.2 Красные e2e-пины в tests/e2e/editor-menu.spec.ts: клик по нефокусируемому месту страницы завершает проход и переводит блок в чтение без held-focus-лимбо; то же при показанном меню (меню закрывается вместе с проходом); нечитанный черновик переживает клик без Ctrl+Enter — красное состояние 3 failed / 17 passed зафиксировано в run-doc (все 17 стоячих пинов зелёные)
- [x] 7.3 Реализация: capture-phase pointerdown-обработчик в App (apps/web/src/main.tsx), primary button, цель вне активной обёртки блока → endEditing()+endFocus() до ухода фокуса браузера; pointerdown-выход срабатывает и с открытым меню — typecheck 0, editor-menu.spec.ts зелёный 20/20 (42.2s)
- [x] 7.4 Регрессия: стоячие пины editor-menu (переключение приложения, кнопки меню, клик по другому элементу) неизменны; trio 10 passed / 1 skipped + editor-menu 20/20, pnpm verify — всё зелёное кроме carried red UPSTREAM_PARSER_ORACLE_MISSING, полный e2e фоном 134 passed / 1 skipped (7.0m)
- [x] 7.5 Флип PHASE_STATUS→VERIFICATION, свежее read-only POST-ревью, перебронирование обоих gate-отчётов, машинные хеши node .tmp/book-gate-hashes.mjs, pnpm phase:post PASS, коммиты на ветку — VERDICT PASS, mustFix none, четыре advisory с раскрытиями; отчёты перебронированы машинными хешами (10 + 15 артефактов); `pnpm phase:post` → GATE_STATUS: PASS; коммит носителя итерации 2 (09b091d)
