# Tasks

Порядок (по `docs/PHASE-QUALITY-GATES.md` и AGENTS.md): BDD → красный TDD/property-тест → причина,
зафиксированная исполненным доказательством → минимальная production-правка → соседние suites →
parity-граница → полная проверка → POST-ревью и архив. Никакой assert, fixture, допуск, seed, baseline
или gate-отчёт не ослабляется и не перемаркировывается ради зелёного. Если доказательство покажет, что
производитель дефекта находится вне реализации D1–D6 (в частности в `packages/outliner` или
`packages/graph-worker`), это STOP с поправкой к design и новым PRE, а не молчаливое расширение области.

Count provenance: все числа прогонов замериваются в ходе исполнения и не цитируются из журнала.
Базовая линия этого планирования (замерена после внесения spec-дели):
`pnpm exec playwright test --config playwright.electron.config.ts -g "close"` → 2 passed;
`pnpm check:phase-gate` → `GATE_STATUS: PASS`; `pnpm exec openspec validate --all --strict` →
23 passed / 0 failed; измеренные реакции схемы приведены в proposal (link/code rejected,
bulletList accepted + PLAINTEXT=[]).

Evidence convention: транскрипты добавляются в
`openspec/changes/fix-rich-save-boundary-and-layout/evidence/implementation-run-2026-10-08.md`
(создаётся при первом использовании); красные транскрипты остаются и после зелёного.

## 0. Control handoff и PRE (до любой production-правки)

- [x] 0.1 Зафиксировать передачу управления: в `docs/phase-control/CURRENT_PHASE.md` установить
      `ACTIVE_CHANGE: fix-rich-save-boundary-and-layout`, `PHASE_STATUS: PLANNING`,
      `BASE_COMMIT: 3ffb016a871d3cbffd0b507105a7cb0dcaf34066`, модели DeepSeek-V4-Flash-0731-262k для
      implementation/test-fix/review, `IMPLEMENTATION_SCOPE` = `packages/domain/**`,
      `packages/editor-ui/**`, `apps/web/src/main.tsx`, `apps/web/src/style.css`, `tests/**`;
      `PROCESS_CONTROL_SCOPE` дополнительно включает `docs/phase-control/CURRENT_PHASE.md`,
      `docs/VERIFICATION-LEDGER.md`, `openspec/changes/fix-rich-save-boundary-and-layout/**`, будущий
      архивный путь `openspec/changes/archive/2026-10-08-fix-rich-save-boundary-and-layout/**` и
      `openspec/specs/editor-ui/**`, `openspec/specs/tasks-journals/**` — только для синхронизации при
      архивации. `restore-parser-oracle` остаётся неактивным planning-handoff'ом.
      Verify: `pnpm check:phase-gate` не даёт находений кроме ожидаемого терминального состояния до
      передачи, и `pnpm exec openspec validate --all --strict` остаётся валидным после.
- [x] 0.2 Получить свежее read-only PRE-ревью с честной самоаттестацией класса ревьюера (не ниже
      REVIEW_MODEL), записать `evidence/pre-implementation-gate.json` с SHA-256 замороженного набора
      планирования (proposal/design/tasks/spec-дели + CURRENT_PHASE.md) и перейти к
      `PHASE_STATUS: IMPLEMENTATION`, обновив после флипа только SHA-записи отпечатков.
      Verify: `node scripts/phase-quality-gate.mjs --pre` сообщает `GATE_STATUS: PASS` на статусе
      PLANNING, затем `node scripts/phase-quality-gate.mjs --audit` сообщает `GATE_STATUS: PASS`.

## 1. Красная базовая линия: поведение раньше кода

- [x] 1.1 Добавить BDD-сценарии в `tests/bdd/features/editor.feature` (@editor-ui): «Editor cannot
      create a mark the canonical document rejects» (после применения форматирования, которого нет в
      схеме, содержимое блока коммитится одной семантической командой без отказа) и «A rejected block
      save is reported with a reason» (отклонение `block.content.set` наблюдаемо, повтор не зависает).
      Проверить, что сценарии красные по правильной причине.
      Verify: `pnpm test:bdd --tags @editor-ui` (корневой `cucumber.mjs` профилей не объявляет — фильтр
      идёт тегом без разделителя `--`, который в cmd.exe на этой машине передаётся литерально и ломает
      вызов; правка `cucumber.mjs` вне scope этого change).
- [x] 1.2 Добавить unit-тест `tests/unit/rich-editor-mark-coverage.test.ts`: множество mark-типов,
      которые создаёт конфигурация редактора, обязано быть подмножеством `markSchema` из домена
      (список получается из домена, а не литералом).
      Verify: `pnpm test -- tests/unit/rich-editor-mark-coverage.test.ts`.
- [x] 1.3 Дополнить unit-тест `tests/unit/rich-opaque.test.ts`: документ со opaque-узлом
      (`bulletList`/`blockquote`) проецируется в непустой plain text, содержащий текст его потомков.
      Это утверждение сохранности текстовых листьев и НЕ заявка на биективность проекции: opaque-узел
      не реконструируется из plain text через `plainTextToDocument` (генерация paragraphs-only, см. D3),
      поэтому тест проверяет, что текст не теряется, а существующий инъективный round-trip на
      plain-text-классе (`tests/property/rich-document-invariants.test.ts`) остаётся зелёным.
      Verify: `pnpm test -- tests/unit/rich-opaque.test.ts && pnpm test:property`.
- [x] 1.4 Добавить property-тест в `tests/property/`: для случайно сгенерированных rich-документов,
      проходящих `parseRichDocument`, `documentToPlainText` сохраняет каждый текстовый лист, включая
      листья внутри opaque-узлов. Область утверждения — сохранность текста, а не глобальная
      инъективность проекции (существующий инвариант инъективности действует на генерируемом им
      классе plain-text документов и расширяется отдельным уточнением в D3).
      Verify: `pnpm test:property`.
- [x] 1.5 Добавить Playwright-тесты развёрнутого режима в `tests/e2e/`: у длинного блока есть рабочая
      вертикальная прокрутка, кнопка сворачивания видима в пределах вьюпорта, `.topbar` остаётся
      видимым/доступным, отступ вложенности сохранён; отдельная проверка — колонка страницы шире
      прежнего лимита и сохраняет боковые поля. Текущая базовая линия этих проверок отсутствует.
      Verify: `pnpm test:e2e`.
- [x] 1.6 Красный desktop-тест закрытия с невалидным rich-документом: при отклонённой
      `block.content.set` закрытие по «Сохранить» либо завершает выход, либо объясняет причину
      (текущее поведение — молчаливый отказ). Размещение — `tests/desktop/client.spec.ts`.
      Verify: `pnpm exec playwright test --config playwright.electron.config.ts -g "close"`.
- [x] 1.7 Красный BDD/e2e-сценарий формата заголовка дня журнала: открытое сегодня имя страницы
      совпадает с `YYYY-MM-DD`; повторное открытие того же дня разрешается в ту же страницу (UUID).
      Verify: `pnpm test:e2e -- journal`.

## 2. Причина зафиксирована, минимальная правка

- [x] 2.1 По D1 привести конфигурацию расширений редактора к покрытию схемы в
      `packages/editor-ui/src/rich-block-editor.tsx`; ничего не ослаблять в `markSchema`.
      Verify: `pnpm test -- tests/unit/rich-editor-mark-coverage.test.ts && pnpm test -- tests/unit/rich-document-schema.test.ts`.
- [x] 2.2 По D2 сделать отказ сохранения различимым в рендерере (`apps/web/src/main.tsx`): различать
      «граф недоступен» и «документ блока отвергнут», давать разбираемое сообщение и не выдавать
      повтор отвергнутого содержимого за прогресс. Контракт close-reply (`replySchema` в
      `apps/desktop/src/main.ts`) НЕ расширяется и набор кнопок диалога не меняется: отчётность
      остаётся в существующем канале `role="alert"` рендерера, чего достаточно для сценария дельты
      («либо закрыться, либо объяснить, почему окно осталось открытым»). Правка `apps/desktop/**` —
      STOP с поправкой к design и новым PRE.
      Verify: `pnpm exec playwright test --config playwright.electron.config.ts -g "close"`.
- [x] 2.3 По D3 сделать `renderBlock`/`documentToPlainText` рекурсивными по opaque-узлам
      (`packages/domain/src/rich-document.ts`), сохранив инъективность разделителей.
      Verify: `pnpm test -- tests/unit/rich-opaque.test.ts && pnpm test:property`.
- [x] 2.4 По D4/D5 править `apps/web/src/style.css`: скролл и выравнивание развёрнутого блока,
      доступность формат-тулбара, ширина колонки через поля; заводятся CSS-переменные отступов.
      Verify: `pnpm test:e2e`.
- [x] 2.5 По D6 передать ISO-дату в `display` (`apps/web/src/main.tsx`).
      Verify: `pnpm test:e2e -- journal && pnpm test -- tests/unit/editor-runtime.test.ts`.

## 3. Соседние suites против регрессии

- [x] 3.1 Прогнать клавиатурный контракт и контракт round-trip (девиация `TESSERA-RICH-BLOCK-KEYBOARD`
      не должна сдвинуться: Enter остаётся внутриблочным, Ctrl+Enter коммитит без лишнего break).
      Verify: `pnpm test -- tests/unit/editor-keymap.test.ts && pnpm test -- tests/unit/rich-roundtrip.test.ts`.
- [x] 3.2 Прогнать editor-BDD и десктопный набор целиком, включая export и восстановление после
      перезапуска. Verify: `pnpm test:bdd && pnpm test:desktop`.

## 4. Доказательства и документы

- [x] 4.1 Записать красные и зелёные транскрипты в
      `evidence/implementation-run-2026-10-08.md`, включая командy и вывод каждого замера.
      Verify: файл существует и содержит и красные, и зелёные прогоны каждого раздела 1–3.
- [x] 4.2 Обновить `docs/VERIFICATION-LEDGER.md`: открыть находку `TESSERA-RICH-SAVE-BOUNDARY` в таблице
      Open findings с формулировкой из proposal (несогласованность rich-редактирования с документом
      + потеря текста opaque-списков + недоступность развёрнутого блока), описать фикс и закрыть её
      переносом в Repaired с указанием коммита правки; `TESSERA-INTERIOR-EDIT-LINEBREAK` остаётся в
      Repaired; девиации `TESSERA-RICH-BLOCK-KEYBOARD` и `TESSERA-LOCAL-COLLAPSE` не трогать; строку `L5`
      в `docs/COMPATIBILITY-MATRIX.md` не перемаркировывать.
      Verify: `pnpm check:specs` OK; различий в `docs/COMPATIBILITY-MATRIX.md` нет; `docs/VERIFICATION-LEDGER.md`
      содержит `TESSERA-RICH-SAVE-BOUNDARY` в Repaired.

## 5. Parity-граница, полная проверка, гейты и архив

- [x] 5.1 Parity-набор прогнать как есть: единственное ожидаемое падение —
      `UPSTREAM_PARSER_ORACLE_MISSING`; ни один test double не переведён в compatible.
      Verify: `pnpm test:parity`.
- [x] 5.2 Полная проверка. Verify: `pnpm verify` (boundaries, specs, phase-gate audit, typecheck, тесты)
      с единственным разрешённым падением парсерного оракула.
- [x] 5.3 Валидация OpenSpec. Verify: `pnpm exec openspec validate --all --strict` — 0 errors, 0 warnings.
- [x] 5.4 Открытый OpenSpec Verify статуса change и переход к `PHASE_STATUS: VERIFICATION`, после флипа
      — обновление только SHA-записей в существующих отчётах.
      Verify: `pnpm exec openspec status --change fix-rich-save-boundary-and-layout`.
- [ ] 5.5 Свежее POST-ревью и машиный пост-гейт. Verify: `pnpm phase:post` → `GATE_STATUS: PASS`.
- [ ] 5.6 Архивация с проверкой дословной целостности синхронизированных требований.
      Verify: `pnpm exec openspec archive fix-rich-save-boundary-and-layout --yes` и
      `pnpm exec openspec validate --all --strict`.

## Explicitly out of scope (здесь не чинить)

- Требования оператора 4 и 6 — «немедленное сохранение без подтверждений» и «полное восстановление
  состояния после закрытия и после перезагрузки машины», а также зум по Ctrl+колесо и слой настроек
  приложения НЕ выполняются этим change и остаются явными ожиданиями отдельного следующего handoff'а
  (дельта `desktop-cli-runtime`): в текущем виде коммит по-прежнему происходит по Ctrl+Enter и при
  закрытии, диалог save/cancel/discard сохранён как страховка, полное состояние окна не сохраняется.
- Автосохранение по таймеру, персистентность черновиков, восстановление размеров окна, последней
  страницы, фокуса и выделения, undo/redo через перезапуск — следующий change (дельта
  `desktop-cli-runtime`).
- Rich-рендер прочитанного блока вместо plain text, markdown при вставке, создание таблиц и CSS
  таблиц, ссылка как сущность rich-документа, исправление GFM-вывода `documentToMarkdown` —
  следующий change по rich-контенту.
- Удаление или изменение набора кнопок диалога save/cancel/discard (требование
  `desktop-cli-runtime` остаётся).
- Переименование уже существующих страниц журнала с локализованным заголовком и перезапись ранее
  обнулённых `:outliner/content`.
- Синхронизация и remote-API поверхности.
