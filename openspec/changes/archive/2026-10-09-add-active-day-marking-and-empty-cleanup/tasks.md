# Tasks

Порядок (docs/PHASE-QUALITY-GATES.md, AGENTS.md): BDD → красный unit/property/e2e/desktop → причина,
зафиксированная исполненным доказательством → минимальная правка по D1–D9 → соседние suites →
parity-граница → полная проверка → POST и архив. Ни один assert, fixture, допуск, seed, baseline или
gate-отчёт не ослабляется ради зелёного. Там, где существующий пин защищает СТАРОЕ поведение («пустой блок
остаётся на странице»), пин переставляется под новый контракт с транскриптом красного и зелёного прогона и с
явным объяснением в evidence; удаление проверки без замещающего сценария запрещено. Если доказательство
вынесет корень за пределы IMPLEMENTATION_SCOPE — STOP, поправка design и новый PRE.

Count provenance. Планирующее измерение на HEAD `9e49a1b` (рабочее дерево чисто, до любой правки):
`pnpm exec openspec validate --all --strict` → 22 passed / 0 failed (22 items) — с этим change ожидается
23 / 0; `pnpm check:phase-gate` → `GATE_STATUS: FAIL` c находкой `active OpenSpec change does not exist:
add-journal-date-display-format` (терминальное состояние после архива прошлого carrier'а). Свежие прогоны тех
же наборов на том же HEAD (дословные транскрипты — `evidence/planning-baseline-2026-10-09.md`): BDD
`--tags=@journal` → 4 scenarios / 30 steps passed; полный BDD → 115 scenarios / 420 steps passed; полный
`pnpm test` → Tests 3 failed / 361 passed (364), где одно падение — разрешённый оракул, а два падения
`tests/unit/phase-quality-gate.test.ts` — load-induced деградация собственных git-фикстур в `%TEMP%`
(контрольный изолированный прогон того же файла 16 passed / 16). Если этот flake повторится в §3.2, он
переснимается изолированно и регистрируется в evidence как окруженческий класс с контрольным прогоном —
ослаблять или удалять проверки ради зелёного нельзя. Числа красной базы §1 берутся только из фактических
прогонов §1.
Предсуществующий единственный разрешённый красный всех наборов — `UPSTREAM_PARSER_ORACLE_MISSING`.

Хост-формы (cmd.exe): `pnpm test <файл>` БЕЗ голого `--`; тег cucumber слитно (`--tags=@journal`,
`--tags=@outliner`); BDD-команда целиком:
`node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags=@journal`;
перед e2e/desktop-прогонами после правок `apps/web` — `pnpm build:desktop`; packaged-desktop — после
`pnpm package:desktop`; полные наборы серийно (strictPort). Красные и зелёные транскрипты — сразу в
`evidence/implementation-run-2026-10-09.md`, критичные не оставлять только в `%TEMP%`/`.tmp`.

## 0. Control handoff и PRE (до любой production-правки)

- [x] 0.1 Зафиксировать передачу управления в `docs/phase-control/CURRENT_PHASE.md`:
      `ACTIVE_CHANGE: add-active-day-marking-and-empty-cleanup`, `ACTIVE_PHASE: 04` (главный изменяемый
      контрактный surface — tasks-journals: отметка открытого дня и жизненный цикл пустого дня; editor-ui и
      outliner покрыты scope'ом), `PHASE_STATUS: PLANNING`, `BASE_COMMIT:` HEAD планирующего коммита,
      `IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k`, `TEST_FIX_MODEL: Qwen3.8-Flash-Next-262k`,
      `REVIEW_MODEL: Qwen3.8-Flash-Next-262k` (назначение классов оператором по прецеденту предыдущих
      carrier'ов с раскрытием: реализующая сессия честно аттестует только tier-2 Qwen-class);
      `NEXT_PHASE_ALLOWED: false`, `ARCHIVE_ALLOWED: false`, оба гейта `REQUIRED`.
      `IMPLEMENTATION_SCOPE` = `packages/domain/src/**`, `packages/graph-worker/src/**`,
      `packages/outliner/src/**`, `apps/web/src/**`, `tests/**`.
      `PROCESS_CONTROL_SCOPE` дополнительно = `docs/phase-control/CURRENT_PHASE.md`,
      `docs/VERIFICATION-LEDGER.md`, `docs/COMPATIBILITY-MATRIX.md` (только регистрация, без перемаркировки
      существующих уровней), `openspec/changes/add-active-day-marking-and-empty-cleanup/**`, путь архива
      `openspec/changes/archive/2026-10-09-add-active-day-marking-and-empty-cleanup/**` (гейт сопоставляет
      записи скоупа только как точный путь или `/**`-префикс — scripts/phase-quality-gate.mjs:`scopeFindings`,
      поэтому дата фиксируется заранее, а её расхождение выравнивается операторски утверждённой правкой) и
      синхронизация при
      архивации `openspec/specs/tasks-journals/**`, `openspec/specs/editor-ui/**`,
      `openspec/specs/outliner/**`.
      Проверить чистоту рабочего дерева после коммита планинга (гейт считает любой untracked drift'ом) и
      отсутствие временных файлов вне gitignored путей.
      Verify: `pnpm check:phase-gate` PASS после флипа на PLANNING; `pnpm exec openspec validate --all --strict`
      = 23/0; `pnpm exec openspec status --change add-active-day-marking-and-empty-cleanup` = 4/4.
- [x] 0.2 Транскрипт планирующих замеров (BDD @journal, полный BDD, полный unit-набор) в
      `evidence/planning-baseline-2026-10-09.md` с дословными count-строками.
      Verify: файл содержит команду и count-строку каждого прогона.
- [x] 0.3 Свежее read-only PRE-ревью (tier ≥ REVIEW_MODEL, fresh-read-only, честная самоаттестация), букинг
      `evidence/pre-implementation-gate.json` с SHA-256 замороженного планирующего набора + CURRENT_PHASE.md,
      затем `pnpm phase:pre` → GATE_STATUS: PASS и флип `PHASE_STATUS: IMPLEMENTATION` с обновлением только
      SHA-записей CURRENT_PHASE.md/tasks.md в отчётах (standing rule). Fail-closed контроль: до букинга
      `--pre` обязан падать ровно находкой missing pre review report.
      Попытка №1 (2026-10-09) вынесла `PRE FAIL` с четырьмя mustFix (порядок settle/flush в D2–D3; кандидат на
      очистку из `pages[0]`-fallback; несуществующие теги `@editor`/`@outliner` в Verify-строках; конфликт двух
      ADDED-сценариев `tasks-journals` — «Marking does not touch the graph» против удаления пустого дня) и
      списком non-critical (устаревшие якоря, provenance evidence-коммита, пин `.cal-day.is-today` новым
      контрактом не аннулируется, правила «сбой проекции ⇒ не пусто» и «schema-отказ остаётся видимым»,
      гонка autosave). FAIL-отчёт попытки №1 букается отдельным артефактом
      `evidence/pre-implementation-gate-attempt1-fail.md` и НЕ правится; планирующий набор исправлен по всем
      четырём mustFix (design D2/D3/D9 + последовательность операций + Risks, deltas `tasks-journals` и
      `editor-ui`, tasks 1.1/1.2/1.3(i)/1.6/2.3–2.6/3.1a), после чего требуется НОВОЕ ревью (попытка №2) по
      прецеденту `add-autosave-session-restore-zoom`.
      Попытка №2 (по набору коммита `7f8635e`) вынесла `PRE FAIL` с одним mustFix: окончание правки было
      описано как маршрутизация черновика, а после фонового автосохранения (`main.tsx:117`, трейлер 700 мс)
      черновика в `pending` уже нет ⇒ settle не отправился бы, пустой лист выжил бы, guard дня дал бы no-op;
      предписанный пин шёл быстрым путём и этого не поймал бы. FAIL-отчёт букается отдельным артефактом
      `evidence/pre-implementation-gate-attempt2-fail.md` (не правится); plan исправлен — D2 обязан отправлять
      settle всегда с документом из `pending`/`committed`, tasks 1.6 получил детерминированный тайминг-пин,
      tasks 2.4/«Последовательность операций»/Risks приведены в соответствие, плюс учтены non-critical ревьюера
      (якоря, лексика сценария про неоткрытую страницу, канонические заголовки в сцене разметки, перенос
      BDD-сценариев settle в runtime-управляемый `block-settle.feature`). Требуется попытка №3.

## 1. Красная базовая линия: поведение раньше кода

- [x] 1.1 BDD уровня команд (`tests/bdd/features/journal.feature` + `tests/bdd/steps/journal.steps.ts`;
      harness этого файла двигает `createEditorRuntime` напрямую, поэтому здесь закрепляется контракт
      смысловых команд, а не триггеры рендерера): «Removing an empty journal day is one operation and one undo
      restores it», «A day that still has blocks survives removal», «A removal targeting an ordinary page is
      rejected without a graph change», «Reopening a removed day creates a fresh live canonical page»
      (регрессия D5); командные сценарии `block.content.settle` — в новый runtime-управляемый файл
      `tests/bdd/features/block-settle.feature` + `tests/bdd/steps/block-settle.steps.ts` (тот же образец, что
      `journal.steps.ts`: свой `createEditorRuntime` на сценарий и свой teardown; `tests/bdd/steps/editor.steps.ts:3`
      для этого не годится — он двигает `createEditorController` из `packages/editor-ui` и спавнит Playwright
      (`:32`, `:45`)): пустой лист удаляется, пустой блок с ребёнком остаётся и сохраняет
      детей, непустой итог сохраняется. Каждый сценарий red'ом по правильной причине (команды ещё нет /
      повторное открытие возвращает мёртвую страницу).
      Теги (замерено при планировании, HEAD `9e49a1b`): `editor.feature:1` = `@phase-07 @editor-ui`,
      `outliner.feature:1` = `@phase-02`; тегов `@editor`/`@outliner` в репозитории нет, а `cucumber.mjs` не
      передаёт `--fail-empty-test-run`, поэтому прогон с несуществующим тегом дал бы `0 scenarios` и
      ложно-зелёное доказательство. Новый `block-settle.feature` получает feature-тег `@editor` (плюс
      `@phase-14 @editor-ui` по образцу существующих редакторных фич), новый сценарий в `outliner.feature` —
      сценарный тег `@outliner` — правки внутри `tests/**`; существующие feature-теги сохраняются. Каждый transcript обязан показать ненулевой `scenarios`, иначе задача не
      выполнена.
      Verify: `node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags=@journal`
      и тот же прогон с `--tags=@editor` (≥1 scenario)
      Замер (красный): `@journal` → `.tmp/bdd-journal-red.txt` = `8 scenarios (4 passed, 4 failed)` /
      `62 steps (45 passed, 13 skipped, 4 failed)`; `@editor` → `.tmp/bdd-editor-red.txt` =
      `4 scenarios (4 failed)` / `31 steps (15 passed, 12 skipped, 4 failed)`. Полный набор до реализации —
      `.tmp/bdd-full-red.txt` = `126 scenarios (115 passed, 11 failed)`. Зелёный (задача 2.6):
      `.tmp/bdd-journal-green.txt` = `8 scenarios (8 passed)`, `.tmp/bdd-editor-green.txt` =
      `4 scenarios (4 passed)` — ненулевой `scenarios` в каждом transcript.
- [x] 1.2 BDD outliner (`tests/bdd/features/outliner.feature` + `tests/bdd/steps/outliner.steps.ts`; новый
      сценарий получает сценарный тег `@outliner` по правилу 1.1): сценарий
      «Remove a page and its blocks as one operation» + «one undo restores the page subtree».
      Verify: та же команда с `--tags=@outliner` (≥1 scenario)
      Замер: красный `.tmp/bdd-outliner-red.txt` = `3 scenarios (3 failed)` / `22 steps (7 passed,
      12 skipped, 3 failed)`; зелёный `.tmp/bdd-outliner-green.txt` = `3 scenarios (3 passed)` /
      `22 steps (22 passed)`.
- [x] 1.3 Unit worker-красные (`tests/unit/editor-runtime.test.ts` — расширить существующие таблицы команд):
      (a) `block.content.settle` пустым документом на листе → блок удалён, revision +1, `undo` возвращает его
          на прежнее место; (b) settle непустым документом → содержимое сохранено как `block.content.set`;
      (c) settle пустым документом блока с ребёнком → блок жив, стал пустым, ребёнок сохранил parent и order;
      (d) settle уже удалённого блока → без транзакции, revision прежний; схема payload отвергает
          отсутствующий `document` и неизвестные поля (strictObject);
      (e) `page.delete` обычной страницы → отклонение с actionable-причиной, revision не двигается;
      (f) `page.delete` дня с блоками → no-op без транзакции, страница жива;
      (g) `page.delete` пустого дня → страница и её бывшие блоки отсутствуют в снимке, undo возвращает;
      (h) `journal.open` той же даты после (g) → НОВАЯ живая страница с каноническим ISO-заголовком, а не
          uuid удалённой (регрессия D5);
      (i) settle документом, который не парсится (`parseRichDocument` бросает) → блок НЕ удалён, команда
          отклонена с причиной, revision не двигается (D9: пустота, которую нельзя вычислить, не считается
          пустой).
      Verify: `pnpm test tests/unit/editor-runtime.test.ts`
      Замер: красный `.tmp/unit-editor-runtime-red.txt` = `Tests 9 failed | 5 passed (14)` — отказы по
      правильной причине (команда `block.content.settle` ещё не обрабатывается, `page.delete` отклоняется
      схемой, `journal.open` возвращает мёртвую страницу); зелёный после 2.3 —
      `.tmp/unit-worker-green2.txt` = `Tests 14 passed (14)`, а после добавления кейсов 3.1a —
      `.tmp/unit-worker-green3.txt` = `Tests 16 passed (16)`.
- [x] 1.4 Unit outliner-красные (`tests/unit/outliner.test.ts`): `deletePage` снимает страницу и все её блоки с
      живого уровня, чужая страница не затронута, таргет-блок отклоняется без изменения графа, один `undo`
      восстанавливает страницу с UUID/parent/order.
      Verify: `pnpm test tests/unit/outliner.test.ts`
      Замер: красный `.tmp/unit-outliner-red.txt` = `Tests 3 failed | 4 passed (7)`; зелёный
      `.tmp/unit-outliner-green.txt` = `Tests 7 passed (7)`.
- [x] 1.5 Property-красные (`tests/property/outliner-invariants.test.ts`): для случайных деревьев —
      `deletePage(uuid)` ⇒ ни страница, ни её блоки не резолвятся живыми; `undo` даёт идентичную живую
      проекцию до удаления; блоки чужих страниц побитово не изменились. Существующие инварианты не ослабляются.
      Verify: `pnpm test:property`
      Замер: красный `.tmp/property-red.txt` = `Test Files 1 failed | 15 passed (16)` /
      `Tests 1 failed | 32 passed (33)`; зелёный `.tmp/property-green.txt` = `Tests 33 passed (33)` —
      ни один существующий инвариант не удалён и не ослаблен.
- [x] 1.6 e2e-красные (`tests/e2e/journal.spec.ts`): ячейка открытого дня имеет `aria-current="date"` и класс
      активной даты, соседние ячейки — нет; «сегодня» сохраняет собственный признак при открытом другом дне
      (существующий клик-пин `.cal-day.is-today` остаётся без изменений — по D6 признак `is-today` сохраняется,
      поэтому новый контракт его не аннулирует; добавляется отдельный новый пин на `is-active`/`aria-current`);
      заголовок месяца следует за месяцем открытого дня; составной сценарий оператора — создать блок, ввести
      текст, стереть и уйти кликом по другой дате календаря БЕЗ `Ctrl+Enter` → блок исчез и пустой день исчез
      из навигации (проверяет порядок `flush('leave')` до перехода, D2); тот же составной сценарий через
      `Ctrl+Enter`; возврат по клику на дату → живой день; обычная страница с нулём блоков переживает уход с
      неё; пустой день, который никогда не открывали (в том числе `pages[0]`-fallback при нерезолвнувшемся
      хэше), не удалён (D3).
      Детерминированный тайминг-пин (по finding попытки №2): вариант того же сценария, в котором после стирания
      текста ожидается завершение фонового автосохранения (статус «Все изменения сохранены», то есть `pending`
      уже пуст), и только затем выполняется уход кликом по другой дате без `Ctrl+Enter` → лист удалён и пустой
      день удалён; отдельно — тот же путь через активацию другого блока. Быстрый путь (<700 мс) этот регресс не
      ловит, поэтому он не заменяет этот пин.
      Дополнительно `tests/e2e/editor.spec.ts` (или `working-editor.spec.ts`) — выход активацией другого блока
      усаживает пустой лист так же, как `Ctrl+Enter`; там же — фоновый autosave стёртого черновика при
      открытой правке блок НЕ удаляет (режим `keep`, D2); `tests/e2e/session-restore.spec.ts` — после удаления
      пустого дня перезапуск не восстанавливает несуществующую страницу (filterSession).
      Дни во всех сценах календаря строятся через `journal.open`: открытие legacy-дня с неканоническим
      заголовком порождает транзакцию ленивого ремонта (`packages/graph-worker/src/editor-runtime.ts:119-123`),
      из-за чего пин «revision остаётся R» стал бы ложным по чужой причине.
      Известное пересечение с существующим пином, которое обязано быть переставлено (не ослаблено): тест
      `calendar navigates between days creating distinct read-only canonical pages`
      (`tests/e2e/journal.spec.ts:129`) создаёт два дня без блоков и ожидает оба живыми — по новому
      контракту пустой день уходит при уходе на другой день, поэтому тест должен наполнить каждый день блоком
      с текстом и уже тогда проверять две различные живые страницы; красная причина и зелёный прогон — в
      evidence.
      Verify: `pnpm build:desktop && pnpm test:e2e tests/e2e/journal.spec.ts`
      Замер (красный): `tests/e2e/journal.spec.ts` → `.tmp/e2e-journal-red.txt` = `8 failed / 6 passed
      (4.8m)`; четыре файла набора (`journal`, `editor`, `autosave`, `session-restore`) →
      `.tmp/e2e-settle-red.txt` = `9 failed / 1 skipped / 13 passed (6.4m)` (skip — предсуществующий skip
      backlink-панели). Красная цитата переставленного предсуществующего пина снята отдельным прогоном
      `.tmp/e2e-repin-red.txt`: прежняя (f8264b0) редакция `calendar navigates between days…`,
      воспроизведённая против реализации, даёт `expect(created).toHaveLength(2)` →
      `Expected length: 2 / Received length: 1` (первый пустой день удалён при уходе — новый контракт), тогда
      как наполненный текстом вариант того же пина зелёный и до, и после
      (`.tmp/e2e-journal-repoint-green.txt` = `1 passed`).
      Замер (зелёный, после 2.4/2.5): `.tmp/e2e-settle-green3.txt` = `25 passed / 1 skipped (2.6m)` — тот же
      набор файлов. Промежуточный `.tmp/e2e-settle-green.txt` (`3 failed / 1 skipped / 21 passed`) замером §2
      не считается: он шёл параллельно с правками продукта (vite отдаёт исходники) и послужил диагностикой
      трёх дефектов, каждый из которых закрыт пином (реестр — в §4 evidence).
- [x] 1.7 Desktop-красный (`tests/desktop/close-autosave.spec.ts`): закрытие окна при открытом дне с
      очищенным блоком НЕ удаляет ни блок, ни страницу (Non-Goal cleanup на закрытии закрепляется пином),
      состояние восстанавливается.
      Verify: `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop`
      Замер: первая в истории execution-проверка этого пина упала по причине харнесса (substring-матч
      `getByRole('button', { name: 'Журнал' })` дал strict-mode нарушение на ячейках календаря; шаг также
      предполагал, что `journal.open` создаёт первый блок, и стирал лист через `fill('')`). После починки на
      штатные якоря — `.tmp/desktop-journal-red2.txt` = `1 passed`. Поведенческий красный для этого пина
      получить нельзя (cleanup на закрытии отсутствует по решению оператора), поэтому зубы проверены
      мутацией: close-хэндлер переключён `flush()` → `flush('leave')`, пин краснеет ровно на месте Non-Goal
      («на закрытии не удаляется ни блок, ни страница», `toHaveCount(2)` → получено `1`,
      `.tmp/desktop-journal-mutation-red.txt`); мутация откачена, бандл пересобран, пин зелёный в полном
      desktop-прогоне §3.2. Подробности — §1.7 evidence.

## 2. Причина зафиксирована, минимальная правка (D1–D9)

- [x] 2.1 Протокол (`packages/domain/src/editor-protocol.ts`): ветки
      `{ kind: 'block.content.settle', uuid, document }` и `{ kind: 'page.delete', uuid }` в
      `editorCommandSchema`. Иных изменений схем (снимок, reply) нет.
      Verify: `pnpm typecheck && pnpm test tests/unit/editor-authority.test.ts`
      Замер: `pnpm typecheck` чист (`.tmp/typecheck-impl.txt`, после финальных правок —
      `.tmp/typecheck-impl4.txt`); `editor-authority` в составе соседского прогона
      `.tmp/unit-journal-neighbors.txt` = `Test Files 4 passed (4)` / `Tests 14 passed (14)`
      (`journals`, `journal-runtime`, `semantic-services`, `editor-authority`). Диф файла — ровно две
      ветки дискриминаторного union (`git diff --stat`: `packages/domain/src/editor-protocol.ts | 2 +`).
- [x] 2.2 Outliner (`packages/outliner/src/index.ts`): метод `deletePage(uuid)` — живой page-guard (иначе
      ошибка), одна `mutate`, страница + все блоки с `page === uuid` помечаются удалёнными (D4).
      Verify: `pnpm test tests/unit/outliner.test.ts && pnpm test:property`
      Замер: `.tmp/unit-outliner-green.txt` = `Tests 7 passed (7)`; `.tmp/property-green.txt` =
      `Tests 33 passed (33)`.
- [x] 2.3 Worker (`packages/graph-worker/src/editor-runtime.ts`): кейс `block.content.settle` (лист +
      `documentToPlainText().trim()` пуст → `deleteBlock`, иначе `updateBlockDocument`; отсутствующий блок →
      no-op; документ не парсится → отклонение без удаления, D9/(i)) и кейс `page.delete` (не день → ошибка;
      живые блоки остались → no-op; иначе `deletePage`) — обе
      операции остаются одной транзакцией с `operationId` запроса; фильтр `:outliner/deleted` в
      `journalPageForDate` (D5).
      Verify: `pnpm test tests/unit/editor-runtime.test.ts && pnpm test tests/unit/journals.test.ts && pnpm test tests/unit/journal-runtime.test.ts && pnpm test tests/unit/semantic-services.test.ts`
      Замер: `.tmp/unit-worker-green3.txt` = `Tests 16 passed (16)` (включая кейсы 3.1a);
      `.tmp/unit-journal-neighbors.txt` = `Tests 14 passed (14)`.
- [x] 2.4 Рендерер, окончание правки (`apps/web/src/main.tsx`): ref редактируемого блока из `focus`; единый
      `finishEditing(blockId)` — взять итоговый документ из `pending` (`:67`), а если автосейв его уже забрал —
      из `committed` (`:74`); снять `pending`, пустой лист → `block.content.settle` в тихом
      cleanup-канале (D9: отказ по состоянию графа вернёт черновик в `pending` и не поднимет
      `error`/`failedSave`; schema-отказ и непустой итог остаются в видимом канале), непустой →
      прежний путь коалесинга `commitRich` (D8); settle отправляется независимо от того, остался ли черновик
      в `pending` (D2, тайминг-пин 1.6); режимы `flush`/`commitAll` — `keep` для периодического
      autosave (без изменений поведения) и `leave` для окончания правки и всех точек смены открытой страницы
      (`navigate`, `openJournal`, `hashchange`), в котором черновик редактируемого блока уходит через settle
      ДО команды перехода (D2); вычистка `pending`/`committed` по_uuid_ из answer-снимка.
      Verify: `pnpm test:e2e tests/e2e/editor.spec.ts tests/e2e/autosave.spec.ts`
      Замер: `.tmp/e2e-settle-green3.txt` — `editor.spec.ts`: `ok 3 Ctrl+Enter commits and Enter keeps the
      block`, `ok 4 collapse is renderer-local`, `ok 5 leaving an emptied leaf by activating another block
      settles it like Ctrl+Enter`, `ok 6 background autosave of an erased draft keeps the block while the edit
      is open` (+ предсуществующий skip backlink-панели); `autosave.spec.ts`: `ok 1 paused typing commits the
      draft without any user action`, `ok 2 manual save after autosave coalesces into one revision`. Итог
      набора: `25 passed / 1 skipped`.
      Уточнение к букве шага (регистрируется, не ослабляется): владелец прохода в коде называется
      `settleEditing`/`settleBlock`, а не `finishEditing` (обязанность та же — evidence §6 п.1); для пути
      `hashchange`, который инициирует сам браузер, «команды перехода», перед которой нужно успеть settle,
      не существует — черновик уходит через settle на переходе резолва в том же effect-механизме
      (`apps/web/src/main.tsx:352-368` вызывает `settleEditing()` до `page.delete`), отдельного e2e-пина на
      аппаратное изменение хэша не добавлялось.
- [x] 2.5 Рендерер, очистка дня и календарь (`apps/web/src/main.tsx`, `apps/web/src/style.css`): ref
      `openedPageUuid`, заполняемый только при явном резолве перехода (хэш→страница, ответ `journal.open`,
      восстановление сессии), и effect-diff по нему → `page.delete` для предыдущей страницы дня с нулём живых
      блоков (после `flush('leave')`; первый проход ref пуст, fallback `pages[0]` кандидатом не считается —
      D3); отметка активной даты `is-active` +
      `aria-current="date"` по `page?.journalDate` и CSS-правило после `.cal-day.is-today` (D6); курсор месяцев
      из effect по `page?.journalDate` вместо `setCalOffset(0)` в `openJournal` (D7).
      Verify: `pnpm build:desktop && pnpm test:e2e tests/e2e/journal.spec.ts`
      Замер: `.tmp/e2e-settle-green3.txt` = `25 passed / 1 skipped (2.6m)`, включая новые пины
      `open journal day carries the active mark while today keeps its own sign`,
      `calendar follows the month of the opened journal day`, `marking the open day and following its month
      never touch the graph`, `erasing the only block and clicking another date removes the leaf and the empty
      day`, `a day emptied after the background save finished is still removed on leave`,
      `Ctrl+Enter removes the emptied leaf immediately and leaving removes the empty day`,
      `reopening a removed day yields a fresh live canonical page`, `an ordinary page without blocks survives
      being left`, `a journal day the user never opened is not a removal candidate`.
      Отклонение от буквальной формулировки D7 (зарегистрировано, не ослабление): реактивный эффект строго по
      `page?.journalDate` возвращал курсор в месяц открытого дня на КАЖДОМ фоновом снимке (poll
      `client.reload()` каждые 2 с даёт новый объект снимка), из-за чего ручной переход на 53 месяца не
      сходился; курсор переведён на идентичность резолва (`followedPage`-ref) плюс явный `setCalOffset` в
      момент клика по дню. Красный/зелёный транскрипты дефекта и регрессионный пин
      `stepping the calendar away from the open day survives a background graph revision`:
      `.tmp/e2e-d7-red.txt` = `2 failed` (в т.ч. `open journal day…` — `открытый день не возвращает курсор в
      свой месяц`, received `август 2031 г.`) и `.tmp/e2e-d7-green.txt` = `2 passed`.
      Самоисправление при ревью собственного диффа: временный «багнутый» вариант для красной пары убрал и
      явный `setCalOffset` из обработчика открытия дня, а возврат только эффекта его не восстановил —
      кнопка «Сегодня» оставляла курсор в месяце последнего открытого дня вместо текущего. Строка возвращена,
      добавлен регресс-пин `the Today button brings the cursor back to the current month from a far opened
      day`, итоговые наборы перемерены серией C (см. 3.2 и evidence §3a).
- [x] 2.6 BDD-зелёный: сценарии 1.1–1.2 сходятся на реализации.
      Verify: команды тегов `@journal`, `@editor` и `@outliner` из 1.1–1.2 (ожидание: все сценарии passed, в
      каждом transcript — ненулевой `scenarios`)
      Замер: `8 scenarios (8 passed)` / `62 steps (62 passed)` (`.tmp/bdd-journal-green.txt`),
      `4 scenarios (4 passed)` / `31 steps (31 passed)` (`.tmp/bdd-editor-green.txt`),
      `3 scenarios (3 passed)` / `22 steps (22 passed)` (`.tmp/bdd-outliner-green.txt`).

## 3. Соседние suites против регрессии

- [x] 3.1 Точечные соседи (ожидаемое переставление пинов под новый контракт — с транскриптами):
      `pnpm test tests/unit/editor-runtime.test.ts`, `pnpm test tests/unit/outliner.test.ts`,
      `pnpm test tests/unit/web-draft-boundary.test.ts`, `pnpm test tests/unit/editor-ui.test.ts`,
      `pnpm test tests/unit/editor-keymap.test.ts`, `pnpm test tests/unit/session-codec.test.ts`;
      e2e-файлы `working-editor`, `interior-edit`, `rich-save-boundary`, `autosave`, `session-restore`,
      `stale-session`, `block-layout`, `zoom` — полный прогон `tests/e2e/` в 3.2. Если какой-либо пин
      «пустой блок остаётся на странице» станет красным, он переставляется как реализация нового контракта и
      регистрируется в evidence (не ослабляется).
      Замер: `.tmp/unit-worker-green3.txt` = `Tests 16 passed (16)`, `.tmp/unit-outliner-green.txt` =
      `Tests 7 passed (7)`, `.tmp/unit-neighbors-31.txt` = `Test Files 4 passed (4)` /
      `Tests 32 passed (32)` (`web-draft-boundary`, `editor-ui`, `editor-keymap`, `session-codec`).
      Ни один пин «пустой блок остаётся на странице» красным не стал: единственный предсуществующий пин,
      которого касается новый контракт, — `calendar navigates between days…`, он переставлен и зарегистрирован
      в §4 (красная цитата измерена отдельно). Полный прогон `tests/e2e/` — в 3.2.
- [x] 3.1a Гонки и каналы отказа закрепляются пином явно (не текстом): пустое содержимое сначала сохранено
      autosave'ом, затем settle удаляет блок → revision +2 допустим, а `pending`/`committed` по удалённому
      uuid вычищены (Risks D2/D9); отказ cleanup не поднимает `failedSave`, а schema-отказ settle — поднимает
      (D9).
      Verify: соответствующие кейсы `pnpm test tests/unit/editor-runtime.test.ts` + e2e-прогон 1.6/2.4
      Замер: `.tmp/unit-worker-green3.txt` = `Tests 16 passed (16)` — кейсы
      «settles content the background save already committed as a second transaction and stays idempotent»
      (revision +2, `pending`/`committed` вычищены, повторный settle = no-op, `undo` возвращает лист) и
      «separates the quiet graph-state rejection from the visible protocol rejection of a settle»
      (повтор `page.delete` → отказ без `issues`; settle с лишним полем → `issues` есть, revision не
      двигается). E2E-лег: тайминг-пин `a day emptied after the background save finished is still removed on
      leave` и охранка `keep`-режима `background autosave of an erased draft keeps the block while the edit is
      open` — оба зелёные в `.tmp/e2e-settle-green3.txt`.
- [x] 3.2 Полные наборы серийно: `pnpm test` (единственный разрешённый красный — парсерный оракул),
      `pnpm test:e2e`, `pnpm test:bdd`, `pnpm test:property`,
      `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop` (packaged smoke + cross-shell
      byte-exact обязательно после правок renderer'а).
      Замер (серии прогонялись последовательно, `.tmp/full-*.txt`):
      `pnpm test` = `Test Files 1 failed | 101 passed (102)` / `Tests 1 failed | 378 passed (379)` —
      единственное падение `tests/parity/parser-references.test.ts` с
      `UPSTREAM_PARSER_ORACLE_MISSING` (разрешённое); два падения
      (`phase-quality-gate` git-fixture) из базовой линии планирования `planning-baseline.txt` были
      окруженческими (git commit фикстуры) и здесь зелёные.
      `pnpm test:bdd` = `126 scenarios (126 passed)` / `505 steps (505 passed)`.
      `pnpm test:property` = `Test Files 16 passed (16)` / `Tests 33 passed (33)`.
      `pnpm test:e2e` = `46 passed / 1 skipped` (skip — предсуществующий `test.fixme` wiki-link).
      `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop` = `17 passed` (packaged smoke +
      cross-shell byte-exact после правок renderer'а + новый desktop-пин 1.7).
      `pnpm test:parity` (замер 5.1) = `Test Files 1 failed | 16 passed (17)` /
      `Tests 1 failed | 35 passed (36)` — то же единственное разрешённое падение оракула.
      Итоговая серия C после самоисправления в 2.5 (эти строки считаются финальными; приведённые выше —
      измерения промежуточных состояний): `pnpm typecheck` без `error TS` (`.tmp/typecheck-impl6.txt`),
      `pnpm test:e2e` = `47 passed / 1 skipped` (`.tmp/full-e2e-final.txt`; +1 к прежнему счётчику — ровно
      новый пин про кнопку «Сегодня»), `pnpm package:desktop` → свежий бандл
      `dist/desktop/web/assets/index-DYeqZGj5.js` (`.tmp/full-package-final.txt`),
      `pnpm test:desktop` = `17 passed` против этого бандла (`.tmp/full-desktop-final.txt`).

## 4. Доказательства и документы

- [x] 4.1 Транскрипты §1–§3 (красные и зелёные, с count-строками) в
      `evidence/implementation-run-2026-10-09.md`; отдельно — перечень переставленных предсуществующих пинов
      с причиной и цитатой красного падения до правки; отдельно — реестр оговоренных carve-out'ов:
      идемпотентность `journal.open` («Journal lookup is idempotent … same UUID»,
      `openspec/specs/tasks-journals/spec.md:42-48`) действует, пока страница жива, а удалённая страница
      перестаёт быть идентичностью даты (existing-requirement без MODIFIED-дельты не переписывается);
      датированный архивный путь `PROCESS_CONTROL_SCOPE` как предсказуемое падение гейта при архивации в
      другой день; легальность `revision +2` при гонке autosave/settle.
      Verify: файл содержит команды и выводы каждого замера и все три carve-out'а.
      Замер: `evidence/implementation-run-2026-10-09.md` — §1 (красные count-строки по слоям), §2 (зелёные,
      включая пару дефект→регресс-пин для D7 с `.tmp/e2e-d7-red.txt`/`.tmp/e2e-d7-green.txt`), §3 (полные
      наборы и вторая BDD-серия после починки харнесса desktop-пина), реестр переставленных пинов с
      измеренной красной цитатой и реестр carve-out'ов (идемпотентность `journal.open`, `revision +2`,
      cleanup на закрытии + dated archive path + формулировка идентичности курсора месяцев); §3a — итоговая
      серия C после самоисправления (`.tmp/typecheck-impl6.txt`, `.tmp/full-e2e-final.txt` =
      `47 passed / 1 skipped`, `.tmp/full-package-final.txt`, `.tmp/full-desktop-final.txt` = `17 passed`);
      §6 отвечает на все одиннадцать non-critical находок PRE-ревью попытки №3 по порядку массива
      `nonCriticalFindingsToRecordInEvidence` (в т.ч. регистрирует carve-out «Ctrl+Enter» из
      `openspec/specs/editor-ui/spec.md:77-78` пунктом 6 реестра и подтверждает измерением косметику якорей,
      которая не правится, потому что планирующий набор заморожен SHA-картой PRE).
- [x] 4.2 `docs/VERIFICATION-LEDGER.md`: строка находки `TESSERA-EMPTY-BLOCK-AND-DAY-CLEANUP` (обнаружение —
      операторский TODO 2026-10-09: активная дата не подсвечивалась, пустые листья-блоки и пустые дни
      накапливались, команды удаления страницы не существовало, разрешение `:journal/date` не фильтровало
      мягко удалённые страницы) с красной базой, фиксом и перемеренными прогонами. Девиацией от upstream не
      оформляется; новых upstream-execution доказательств не создаётся, уровни
      `docs/COMPATIBILITY-MATRIX.md` не перемаркируются (матрица правится только если POST-ревью потребует
      регистрационной строки).
      Verify: `pnpm check:specs` OK; diff ledger содержит новую строку, удалённых строк нет.
      Замер: `pnpm check:specs` → `Specs: OK (21 capabilities)` (`.tmp/check-specs.txt`);
      `git diff --numstat docs/VERIFICATION-LEDGER.md` → `2  0` (добавлены строка находки и пустая строка
      разделителя, удалённых строк нет); `docs/COMPATIBILITY-MATRIX.md` не тронут — девиацией от upstream
      находка не оформляется.

## 5. Parity-граница, полная проверка, гейты и архив

- [x] 5.1 `pnpm test:parity` — единственное падение `UPSTREAM_PARSER_ORACLE_MISSING`; test doubles не
      перемаркированы.
      Замер: `.tmp/full-parity.txt` = `Test Files 1 failed | 16 passed (17)` /
      `Tests 1 failed | 35 passed (36)`; падение — только `tests/parity/parser-references.test.ts` с
      `UPSTREAM_PARSER_ORACLE_MISSING`. Марки `L1`/`L2`/`L3a`-… в `docs/COMPATIBILITY-MATRIX.md` и doubles в
      `tests/parity/doubles/` не изменялись (`git status` по этим путям пуст).
- [x] 5.2 `pnpm verify` — цепочка PASS кроме разрешённого оракула.
      Замер (финальный прогон после серии C): `.tmp/verify-final.txt` — `Architecture boundaries: OK`,
      `Specs: OK (21 capabilities)`, `GATE_STATUS: PASS`, typecheck без `error TS`,
      `Test Files 1 failed | 101 passed (102)` / `Tests 1 failed | 378 passed (379)`; единственное падение —
      `tests/parity/parser-references.test.ts` с `UPSTREAM_PARSER_ORACLE_MISSING` (разрешённый красный), из-за
      него итоговый `pnpm verify` завершается с кодом 1 (`ELIFECYCLE Command failed with exit code 1`) — то же
      состояние, что и базовая линия планирования. До финальной правки renderer'а тот же прогон давал
      `.tmp/verify-impl.txt` с теми же счётчиками.
- [x] 5.3 `pnpm exec openspec validate --all --strict` — 0 errors (INFO о длине — только предсуществующие).
      Замер: `.tmp/validate-final.txt` = `Totals: 23 passed, 0 failed (23 items)` (прогон после последних
      правок `tasks.md`); INFO-строк 9, все — `Requirement text is very long (>500 characters)` в main-спеках
      (`compatibility-oracle` ×2, `desktop-cli-runtime` ×2, `editor-ui` ×3, `phase-quality-gates`,
      `tasks-journals`); собственный change этого носителя прошёл строкой
      `✓ change/add-active-day-marking-and-empty-cleanup` без единого предупреждения. Первичная формулировка
      этого замера была неверной («предупреждений 7 … kebab-case/unusual characters») — находка POST-ревью
      попытки №1; описание исправлено по факту измерения, сам замер не перезаписывался. Промежуточные прогоны
      серии: `.tmp/validate-impl-final.txt` = `23 passed, 0 failed` — прогон ДО исправления дубля
      task-id `3.2` в `tasks.md` (он и дал предупреждение `Task ID "3.2" is duplicated`, зарегистрированное в
      оговорке §3.1a); `.tmp/validate-final.txt` — прогон ПОСЛЕ правки, `23 passed, 0 failed` и без того
      предупреждения.
- [x] 5.4 `pnpm exec openspec status --change add-active-day-marking-and-empty-cleanup` → 4/4; флип
      `PHASE_STATUS: VERIFICATION` + только SHA-записи в gate-отчётах.
      Замер: `.tmp/status-impl-final.txt` = `Progress: 4/4 artifacts complete` /
      `All planning artifacts complete!`. Реализация и тесты зафиксированы коммитом
      `d650c01ba975632669054224151e57b7bc482ce0`; `docs/phase-control/CURRENT_PHASE.md` переключён на
      `PHASE_STATUS: VERIFICATION` с буком реальных SHA (планинг `f526e5f`, handoff `6001447`, FAIL попытки
      №1 `7f8635e`, FAIL попытки №2 `82f3128`, PRE PASS вместе с флипом в IMPLEMENTATION `f8264b0`,
      реализация и тесты `d650c01`) и финальными счётчиками. Оговорка честности: первая версия этого бука
      содержала три выдуманных SHA из скомпрессированного саммари (`43b7d22`, `9a4128c`, `6086600`) — они
      проверены `git log` как несуществующие и заменены на фактические до коммита.
      Машинный `evidence/pre-implementation-gate.json` и оба FAIL-отчёта попыток №1–№2 по части вердиктов,
      mustFix, preconditions и adjudication не изменялись никогда; отпечатки `tasks.md` и
      `CURRENT_PHASE.md` в этом же отчёте обновлены стоячим правилом позже (коммит `989c42c`, подробности в
      5.5) — это единственные разрешённые пост-букинг-правки.
- [x] 5.5 Свежее read-only POST-ревью (tier ≥ REVIEW_MODEL, fresh-read-only) + `pnpm phase:post` PASS.
      Замер: попытка №1 (свежая read-only сессия на HEAD `899f5c1`) вынесла `POST FAIL` с двумя mustFix —
      отсутствие стоячего SHA-refresh в `evidence/pre-implementation-gate.json` и нетронутый чекбокс 2.4 при
      забуканном замере §2; отчёт букается неизменяемым артефактом
      `evidence/post-implementation-gate-attempt1-fail.md` и нигде не правился. Ремонт — коммит `989c42c`
      (тик 2.4 с честным уточнением + ровно две SHA-записи в PRE-отчёте), после чего
      `node scripts/phase-quality-gate.mjs --post` снова даёт РОВНО одну находку
      `missing post review report` (`.tmp/post-round1fix.txt`) — fail-closed подтверждён, отчёт заранее не
      бронировался. Попытка №2 (новая свежая read-only сессия на HEAD `989c42c`) вынесла `POST PASS` с
      пустым `mustFix` и `archiveAllowed: true` (условно — только по цепочке «букинг → `pnpm phase:post` →
      архив»); её payload с независимым пересъёмом отпечатков забукан в
      `evidence/post-implementation-gate.json`, а машинный прогон `pnpm phase:post` снят после букинга и
      забукан там же (`machineGate: PASS`, транскрипт `.tmp/post-machine-final.txt`).
- [x] 5.6 Архив + побайтовая сверка синхронизированных требований (tasks-journals: 2 ADDED; editor-ui: 1 ADDED;
      outliner: 1 ADDED) + финальный `openspec validate --all --strict` 22/0 (change уходит в archive).
      Замер: синк выполнен добавлением блоков дельт в конец раздела `## Requirements` целевых спеков
      (`openspec/specs/tasks-journals/spec.md` +2 требования / +10 сценариев, было 7 стало 9;
      `openspec/specs/editor-ui/spec.md` +1 / +8, было 15 стало 16; `openspec/specs/outliner/spec.md` +1 / +4,
      было 9 стало 10) без какой-либо правки существующих требований. Побайтовая сверка снята скриптом
      (`.tmp/sync-deltas.mjs` + независимый повторный прогон сравнения хешей): для каждой capability текст
      блока найден в целевом спеке и его SHA-256 совпадает с текстом дельты (`identical true` ×3), модифицированных
      и удалённых требований нет ни в одной дельте (все три — только `## ADDED Requirements`).
      `pnpm check:specs` → `Specs: OK (21 capabilities)` (`.tmp/check-specs-archive.txt`); валидация ДО переноса —
      `Totals: 23 passed, 0 failed (23 items)` (`.tmp/validate-presync.txt`); перенос
      `openspec/changes/add-active-day-marking-and-empty-cleanup` →
      `openspec/changes/archive/2026-10-09-add-active-day-marking-and-empty-cleanup`; финальный прогон после
      переноса — `.tmp/validate-archive-final.txt`. Датированный архивный путь уже перечислен в
      PROCESS_CONTROL_SCOPE (`CURRENT_PHASE.md:423`) и архивация случилась в тот же календарный день, поэтому
      ожидаемое carve-out-падение №4/№9 здесь не сработало.

## Explicitly out of scope (здесь не чинить)

- Массовая чистка исторических пустых блоков/дней, фоновые миграции графа, физическая purge tombstone'ов.
- Cleanup при закрытии приложения/pagehide (закреплено desktop-пином 1.7 как сознательный Non-Goal).
- Удаление обычных страниц, удаление страниц из UI, множественное удаление, перенос детей при удалении
  пустого блока.
- DOM-blur как триггер коммита и любое изменение контракта autosave/коалесинга.
- Закрытие `UPSTREAM_PARSER_ORACLE_MISSING`; `restore-parser-oracle` остаётся not-active planning handoff.
- Публичные surfaces (`remote-api`, plugin-host, sync), `journal.get`/`:journal/display`, формат дат в
  календаре и таймзоны.
