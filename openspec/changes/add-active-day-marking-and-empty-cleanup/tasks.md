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

- [ ] 1.1 BDD уровня команд (`tests/bdd/features/journal.feature` + `tests/bdd/steps/journal.steps.ts`;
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
- [ ] 1.2 BDD outliner (`tests/bdd/features/outliner.feature` + `tests/bdd/steps/outliner.steps.ts`; новый
      сценарий получает сценарный тег `@outliner` по правилу 1.1): сценарий
      «Remove a page and its blocks as one operation» + «one undo restores the page subtree».
      Verify: та же команда с `--tags=@outliner` (≥1 scenario)
- [ ] 1.3 Unit worker-красные (`tests/unit/editor-runtime.test.ts` — расширить существующие таблицы команд):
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
- [ ] 1.4 Unit outliner-красные (`tests/unit/outliner.test.ts`): `deletePage` снимает страницу и все её блоки с
      живого уровня, чужая страница не затронута, таргет-блок отклоняется без изменения графа, один `undo`
      восстанавливает страницу с UUID/parent/order.
      Verify: `pnpm test tests/unit/outliner.test.ts`
- [ ] 1.5 Property-красные (`tests/property/outliner-invariants.test.ts`): для случайных деревьев —
      `deletePage(uuid)` ⇒ ни страница, ни её блоки не резолвятся живыми; `undo` даёт идентичную живую
      проекцию до удаления; блоки чужих страниц побитово не изменились. Существующие инварианты не ослабляются.
      Verify: `pnpm test:property`
- [ ] 1.6 e2e-красные (`tests/e2e/journal.spec.ts`): ячейка открытого дня имеет `aria-current="date"` и класс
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
- [ ] 1.7 Desktop-красный (`tests/desktop/close-autosave.spec.ts`): закрытие окна при открытом дне с
      очищенным блоком НЕ удаляет ни блок, ни страницу (Non-Goal cleanup на закрытии закрепляется пином),
      состояние восстанавливается.
      Verify: `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop`

## 2. Причина зафиксирована, минимальная правка (D1–D9)

- [ ] 2.1 Протокол (`packages/domain/src/editor-protocol.ts`): ветки
      `{ kind: 'block.content.settle', uuid, document }` и `{ kind: 'page.delete', uuid }` в
      `editorCommandSchema`. Иных изменений схем (снимок, reply) нет.
      Verify: `pnpm typecheck && pnpm test tests/unit/editor-authority.test.ts`
- [ ] 2.2 Outliner (`packages/outliner/src/index.ts`): метод `deletePage(uuid)` — живой page-guard (иначе
      ошибка), одна `mutate`, страница + все блоки с `page === uuid` помечаются удалёнными (D4).
      Verify: `pnpm test tests/unit/outliner.test.ts && pnpm test:property`
- [ ] 2.3 Worker (`packages/graph-worker/src/editor-runtime.ts`): кейс `block.content.settle` (лист +
      `documentToPlainText().trim()` пуст → `deleteBlock`, иначе `updateBlockDocument`; отсутствующий блок →
      no-op; документ не парсится → отклонение без удаления, D9/(i)) и кейс `page.delete` (не день → ошибка;
      живые блоки остались → no-op; иначе `deletePage`) — обе
      операции остаются одной транзакцией с `operationId` запроса; фильтр `:outliner/deleted` в
      `journalPageForDate` (D5).
      Verify: `pnpm test tests/unit/editor-runtime.test.ts && pnpm test tests/unit/journals.test.ts && pnpm test tests/unit/journal-runtime.test.ts && pnpm test tests/unit/semantic-services.test.ts`
- [ ] 2.4 Рендерер, окончание правки (`apps/web/src/main.tsx`): ref редактируемого блока из `focus`; единый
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
- [ ] 2.5 Рендерер, очистка дня и календарь (`apps/web/src/main.tsx`, `apps/web/src/style.css`): ref
      `openedPageUuid`, заполняемый только при явном резолве перехода (хэш→страница, ответ `journal.open`,
      восстановление сессии), и effect-diff по нему → `page.delete` для предыдущей страницы дня с нулём живых
      блоков (после `flush('leave')`; первый проход ref пуст, fallback `pages[0]` кандидатом не считается —
      D3); отметка активной даты `is-active` +
      `aria-current="date"` по `page?.journalDate` и CSS-правило после `.cal-day.is-today` (D6); курсор месяцев
      из effect по `page?.journalDate` вместо `setCalOffset(0)` в `openJournal` (D7).
      Verify: `pnpm build:desktop && pnpm test:e2e tests/e2e/journal.spec.ts`
- [ ] 2.6 BDD-зелёный: сценарии 1.1–1.2 сходятся на реализации.
      Verify: команды тегов `@journal`, `@editor` и `@outliner` из 1.1–1.2 (ожидание: все сценарии passed, в
      каждом transcript — ненулевой `scenarios`)

## 3. Соседние suites против регрессии

- [ ] 3.1 Точечные соседи (ожидаемое переставление пинов под новый контракт — с транскриптами):
      `pnpm test tests/unit/editor-runtime.test.ts`, `pnpm test tests/unit/outliner.test.ts`,
      `pnpm test tests/unit/web-draft-boundary.test.ts`, `pnpm test tests/unit/editor-ui.test.ts`,
      `pnpm test tests/unit/editor-keymap.test.ts`, `pnpm test tests/unit/session-codec.test.ts`;
      e2e-файлы `working-editor`, `interior-edit`, `rich-save-boundary`, `autosave`, `session-restore`,
      `stale-session`, `block-layout`, `zoom` — полный прогон `tests/e2e/` в 3.2. Если какой-либо пин
      «пустой блок остаётся на странице» станет красным, он переставляется как реализация нового контракта и
      регистрируется в evidence (не ослабляется).
- [ ] 3.1a Гонки и каналы отказа закрепляются пином явно (не текстом): пустое содержимое сначала сохранено
      autosave'ом, затем settle удаляет блок → revision +2 допустим, а `pending`/`committed` по удалённому
      uuid вычищены (Risks D2/D9); отказ cleanup не поднимает `failedSave`, а schema-отказ settle — поднимает
      (D9).
      Verify: соответствующие кейсы `pnpm test tests/unit/editor-runtime.test.ts` + e2e-прогон 1.6/2.4
- [ ] 3.2 Полные наборы серийно: `pnpm test` (единственный разрешённый красный — парсерный оракул),
      `pnpm test:e2e`, `pnpm test:bdd`, `pnpm test:property`,
      `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop` (packaged smoke + cross-shell
      byte-exact обязательно после правок renderer'а).

## 4. Доказательства и документы

- [ ] 4.1 Транскрипты §1–§3 (красные и зелёные, с count-строками) в
      `evidence/implementation-run-2026-10-09.md`; отдельно — перечень переставленных предсуществующих пинов
      с причиной и цитатой красного падения до правки; отдельно — реестр оговоренных carve-out'ов:
      идемпотентность `journal.open` («Journal lookup is idempotent … same UUID»,
      `openspec/specs/tasks-journals/spec.md:42-48`) действует, пока страница жива, а удалённая страница
      перестаёт быть идентичностью даты (existing-requirement без MODIFIED-дельты не переписывается);
      датированный архивный путь `PROCESS_CONTROL_SCOPE` как предсказуемое падение гейта при архивации в
      другой день; легальность `revision +2` при гонке autosave/settle.
      Verify: файл содержит команды и выводы каждого замера и все три carve-out'а.
- [ ] 4.2 `docs/VERIFICATION-LEDGER.md`: строка находки `TESSERA-EMPTY-BLOCK-AND-DAY-CLEANUP` (обнаружение —
      операторский TODO 2026-10-09: активная дата не подсвечивалась, пустые листья-блоки и пустые дни
      накапливались, команды удаления страницы не существовало, разрешение `:journal/date` не фильтровало
      мягко удалённые страницы) с красной базой, фиксом и перемеренными прогонами. Девиацией от upstream не
      оформляется; новых upstream-execution доказательств не создаётся, уровни
      `docs/COMPATIBILITY-MATRIX.md` не перемаркируются (матрица правится только если POST-ревью потребует
      регистрационной строки).
      Verify: `pnpm check:specs` OK; diff ledger содержит новую строку, удалённых строк нет.

## 5. Parity-граница, полная проверка, гейты и архив

- [ ] 5.1 `pnpm test:parity` — единственное падение `UPSTREAM_PARSER_ORACLE_MISSING`; test doubles не
      перемаркированы.
- [ ] 5.2 `pnpm verify` — цепочка PASS кроме разрешённого оракула.
- [ ] 5.3 `pnpm exec openspec validate --all --strict` — 0 errors (INFO о длине — только предсуществующие).
- [ ] 5.4 `pnpm exec openspec status --change add-active-day-marking-and-empty-cleanup` → 4/4; флип
      `PHASE_STATUS: VERIFICATION` + только SHA-записи в gate-отчётах.
- [ ] 5.5 Свежее read-only POST-ревью (tier ≥ REVIEW_MODEL, fresh-read-only) + `pnpm phase:post` PASS.
- [ ] 5.6 Архив + побайтовая сверка синхронизированных требований (tasks-journals: 2 ADDED; editor-ui: 1 ADDED;
      outliner: 1 ADDED) + финальный `openspec validate --all --strict` 22/0 (change уходит в archive).

## Explicitly out of scope (здесь не чинить)

- Массовая чистка исторических пустых блоков/дней, фоновые миграции графа, физическая purge tombstone'ов.
- Cleanup при закрытии приложения/pagehide (закреплено desktop-пином 1.7 как сознательный Non-Goal).
- Удаление обычных страниц, удаление страниц из UI, множественное удаление, перенос детей при удалении
  пустого блока.
- DOM-blur как триггер коммита и любое изменение контракта autosave/коалесинга.
- Закрытие `UPSTREAM_PARSER_ORACLE_MISSING`; `restore-parser-oracle` остаётся not-active planning handoff.
- Публичные surfaces (`remote-api`, plugin-host, sync), `journal.get`/`:journal/display`, формат дат в
  календаре и таймзоны.
