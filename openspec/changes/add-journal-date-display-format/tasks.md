# Tasks

Порядок (docs/PHASE-QUALITY-GATES.md, AGENTS.md): BDD → красный unit/property/e2e → причина,
зафиксированная исполненным доказательством → минимальная правка по D1–D6 → соседние suites →
parity-граница → полная проверка → POST и архив. Никакой assert, fixture, допуск, seed, baseline или
gate-отчёт не ослабляется ради зелёного. Если доказательство вынесет корень дефекта за пределы
IMPLEMENTATION_SCOPE, это STOP с поправкой design и новым PRE.

Count provenance (замерено при планировании на HEAD 8c64f03): `--tags=@journal` → 2 scenarios /
14 steps passed (сегодня; дословный транскрипт — в evidence при красной базе); полный BDD
последнего carrier'а → 113 scenarios / 404 steps; `pnpm test:e2e tests/e2e/journal.spec.ts`
изолированно → 5 passed; `pnpm test:parity` последнего carrier'а → 35 passed / 1 failed
(единственный разрешённый красный UPSTREAM_PARSER_ORACLE_MISSING); `openspec validate --all --strict`
после архива прошлого carrier'а → 22 passed / 0 failed, с этим change ожидается 23 / 0. Числа
красной базы §1 замеряются фактическими прогонами и не наследуются вслепую.

Хост-формы (cmd.exe): `pnpm test <файл>` БЕЗ голого `--`; тег cucumber — слитно `--tags=@journal`;
BDD-команда: `node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags=@journal`;
перед electron/e2e-прогонами после правок apps/web — `pnpm build:desktop`; packaged-desktop — после
`pnpm package:desktop`; полные наборы серийно (strictPort 4180). Транскрипты красных и зелёных
прогонов — сразу в `evidence/implementation-run-<дата>.md`, критичные не оставлять только в %TEMP%.

## 0. Control handoff и PRE (до любой production-правки)

- [x] 0.1 Зафиксировать передачу управления в `docs/phase-control/CURRENT_PHASE.md`:
      `ACTIVE_CHANGE: add-journal-date-display-format`, `ACTIVE_PHASE: 04` (главный изменяемый
      контрактный surface — tasks-journals; editor-ui/phase-07 покрыт scope'ом), `PHASE_STATUS: PLANNING`,
      `BASE_COMMIT:` HEAD на момент передачи (≥ archive-коммит 8c64f03),
      `IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k`, `TEST_FIX_MODEL: Qwen3.8-Flash-Next-262k`,
      `REVIEW_MODEL: Qwen3.8-Flash-Next-262k` (операторское назначение по прецеденту предыдущих
      carrier'ов, честный self-attestation floor tier-2);
      `IMPLEMENTATION_SCOPE` = `packages/domain/src/**`, `packages/graph-worker/src/**`,
      `apps/web/src/**`, `tests/**`; `PROCESS_CONTROL_SCOPE` дополнительно =
      `docs/phase-control/CURRENT_PHASE.md`, `docs/VERIFICATION-LEDGER.md`,
      `docs/COMPATIBILITY-MATRIX.md` (только регистрация девиации этого решения),
      `openspec/changes/add-journal-date-display-format/**`, будущий архивный путь
      `openspec/changes/archive/*-add-journal-date-display-format/**` и синхронизация при архивации
      `openspec/specs/tasks-journals/**`, `openspec/specs/editor-ui/**`.
      Проверить, что рабочее дерево чисто (гейт считает любой untracked drift'ом) и никаких временных
      файлов в корне не остаётся.
      Verify: `pnpm check:phase-gate` PASS на PLANNING; `pnpm exec openspec validate --all --strict` = 23/0.
- [x] 0.2 Свежее read-only PRE-ревью (tier ≥ REVIEW_MODEL, fresh-read-only, честная самоаттестация),
      букинг `evidence/pre-implementation-gate.json` с SHA-256 замороженного планирующего набора +
      CURRENT_PHASE.md, затем `pnpm phase:pre` → GATE_STATUS: PASS и флип `PHASE_STATUS: IMPLEMENTATION`
      с обновлением только SHA-записей CURRENT_PHASE.md/tasks.md в отчётах (standing rule). Fail-closed
      контроль: до букинга `--pre` обязан падать ровно находкой missing pre review report.

## 1. Красная базовая линия: поведение раньше кода

- [x] 1.1 BDD (`tests/bdd/features/journal.feature` + `tests/bdd/steps/journal.steps.ts`): снять шаг
      `displayed as` как снятую продуктовую поверхность (D2) и переписать существующие 2 сценария под
      observable-формулировки нового контракта: «Opening a journal day stores the canonical ISO title»,
      «Reopening repairs a legacy title without creating a second page», «Renaming a journal day is
      rejected». Legacy-строку заголовка конструировать в GIVEN внутренним editorial-путём самого
      харнеса (прямой edit корневой страницы до введения guard'а недопустим в Then-проверках; фиксацию
      способа регистрации в evidence). Каждый удалённый шаг имеет замещающий сценарий.
      Прогон красным по правильной причине (поле display ещё принимается, rename ещё проходит).
      Verify: `node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags=@journal`
- [x] 1.2 Unit-красные worker/protocol (`tests/unit/journal-runtime.test.ts`, новый файл):
      (a) `journal.open` с payload, несущим `display`, отвергается схемой (strictObject);
      (b) создание дня пишет `:outliner/content === date` и снимок отдаёт `journalDate: date`
          для journal-страницы и отсутствие поля для обычной;
      (c) `page.rename` страницы дня → отклонение с actionable-причиной, revision не двигается,
          содержимое не меняется; обычный rename не-дня остаётся зелёным;
      (d) legacy-ремон: существующая день-страница с локализованным content после `journal.open`
          сохраняет uuid, получает ISO-content ровно одной новой транзакцией (revision +1), focus
          прежний; при дубликате-имени ремонт пропускается без ошибки и без второй страницы.
      Verify: `pnpm test tests/unit/journal-runtime.test.ts`
- [x] 1.3 Unit/property-красные настроек и формата: новый `tests/unit/journal-date-format.test.ts`
      (пресеты `YYYY-MM-DD`, `DD.MM.YYYY`, `D MMMM YYYY` на зафиксированных датах включая двузначные
      день/месяц и декабрь; неизвестный ключ формата → дефолт) и расширение
      `tests/unit/settings-zoom.test.ts` + `tests/property/session-zoom-invariants.test.ts` под codec v2
      (v1→дефолтный формат, v2 round-trip, мусор→null, формат вне реестра→дефолт; zoom-инварианты не
      ослабляются).
      Verify: `pnpm test tests/unit/journal-date-format.test.ts && pnpm test tests/unit/settings-zoom.test.ts && pnpm test:property`
- [x] 1.4 e2e-красные (`tests/e2e/journal.spec.ts`, переписать все 5 тестов под новый контракт):
      заголовок дня — не textbox (read-only элемент, значение = дата в конфигурированном формате,
      дефолт ISO `/^\d{4}-\d{2}-\d{2}$/`); выбор формата в панели журнала мгновенно меняет заголовок
      уже открытого дня и НЕ создаёт graph-транзакции (revision из `/local/editor` снимка не меняется);
      формат переживает reload; rename дня через `POST /local/editor {kind:'page.rename'}` отклоняется,
      revision не двигается и canonical-заголовок сохраняется (тест «reopening … retitled page» переписывается в
      «rename is rejected and the canonical title survives»); idempotency и calendar-навигация остаются
      с обновлёнными selector'ами. Существующие guard-файлы (autosave/session/close-e2e) не трогать,
      пока красный не докажет пересечение.
      Verify: `pnpm build:desktop && pnpm test:e2e tests/e2e/journal.spec.ts`

## 2. Причина зафиксирована, минимальная правка (D1–D6)

- [x] 2.1 D2+D5 протокол (`packages/domain/src/editor-protocol.ts`): удалить `display` из
      `journal.open`; в entry страниц снимка добавить `journalDate: z.string().regex(iso).optional()`.
      Никаких других полей/семантик. Verify: `pnpm test tests/unit/editor-authority.test.ts` (валидные
      таблицы протокола) + компиляция (`pnpm typecheck`, если есть в скриптах, иначе сборка ниже).
- [x] 2.2 Worker (`packages/graph-worker/src/editor-runtime.ts`): заголовок создания = `command.date`;
      `snapshot()` обогащает pages по `:journal/date`; guard `page.rename` для день-страниц; ленивый
      ремонт legacy-заголовка одной операцией `outliner.renamePage` c duplicate-check (D3). Ничего не
      менять в semantic-services (`journal.get`, `:journal/display`).
      Verify: `pnpm test tests/unit/journal-runtime.test.ts && pnpm test tests/unit/journals.test.ts && pnpm test tests/unit/editor-runtime.test.ts && pnpm test tests/unit/semantic-services.test.ts`
- [x] 2.3 Web-презентация (`apps/web/src/journal-date-format.ts` новый чистый модуль;
      `apps/web/src/main.tsx`): для страниц с `journalDate` рендер read-only заголовка из
      формата+даты (не input), PageTitle/editable-путь исключает день; close/dirty-логика (~:265-272)
      не считает journal-заголовок rename-намерением; select формата в панели журнала (aria-label
      «Формат дат журнала») пишет настройку и триггерит re-render без команды графу.
      Verify: `pnpm test:e2e tests/e2e/journal.spec.ts`
- [x] 2.4 Настройки (`apps/web/src/settings.ts`): codec v2 (см. 1.3), дефолт формата
      `YYYY-MM-DD`. Verify: `pnpm test tests/unit/settings-zoom.test.ts && pnpm test:property`
- [x] 2.5 BDD-зелёный: шаги 1.1 сходятся на реализации.
      Verify: команда тега @journal из 1.1 (ожидание: все сценарии passed).

## 3. Соседние suites против регрессии

- [x] 3.1 Точечные соседи: `pnpm test tests/unit/desktop-cli-runtime.test.ts` (payload-schema не
      принимает journal.open c display; если fixture шлёт display — правка fixture по новому протоколу
      с транскриптом), `pnpm test tests/unit/session-codec.test.ts`, `pnpm test tests/unit/rich-roundtrip.test.ts`,
      `pnpm test tests/unit/editor-keymap.test.ts`; e2e-файлы rich-save-boundary/autosave/session-restore —
      прогон всех файлов `tests/e2e/` целиком в 3.2.
- [x] 3.2 Полные наборы: `pnpm test` (единственный разрешённый красный — парсерный оракул),
      `pnpm test:e2e`, `pnpm test:bdd`, `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop`
      (packaged smoke + cross-shell byte-exact обязательно после правок renderer'а).

## 4. Доказательства и документы

- [x] 4.1 Транскрипты §1–§3 (красные и зелёные, включая count-provenance-замер @journal 2/14 из
      планирования) в `evidence/implementation-run-<дата>.md`; критичные внутри файла, не только %TEMP%.
      Verify: файл содержит команды+выводы каждого замера.
- [x] 4.2 `docs/VERIFICATION-LEDGER.md`: product-decision-строка `TESSERA-JOURNAL-ISO-TITLE`
      (операторское решение 2026-10-08: автогенерируемый read-only ISO-заголовок дня + настраиваемая
      презентация; явная отмена прежнего прецедента «persisted journal titles NOT rewritten» с причиной);
      регистрация девиации от DB-Logseq (locale-named journal pages) в `docs/COMPATIBILITY-MATRIX.md`
      новой L-строкой без перемаркировки существующих.
      Verify: `pnpm check:specs` OK; diff матрицы содержит ровно новую строку; строки девиаций
      ledger не удалены.

## 5. Parity-граница, полная проверка, гейты и архив

- [x] 5.1 `pnpm test:parity` — единственное падение UPSTREAM_PARSER_ORACLE_MISSING; test doubles не
      перемаркированы.
- [x] 5.2 `pnpm verify` — цепочка PASS кроме разрешённого оракула.
- [x] 5.3 `pnpm exec openspec validate --all --strict` — 0 errors (INFO о длине — только
      предсуществующие).
- [x] 5.4 `pnpm exec openspec status --change add-journal-date-display-format` → 4/4; флип
      `PHASE_STATUS: VERIFICATION` + только SHA-записи в gate-отчётах.
- [x] 5.5 Свежее read-only POST-ревью (tier ≥ REVIEW_MODEL, fresh-read-only) + `pnpm phase:post` PASS.
- [ ] 5.6 Архив + дословная побайтовая сверка синхронизированных требований (tasks-journals: RENAMED +
      MODIFIED блок и ADDED требование; editor-ui: 1 MODIFIED) + финальный validate 22/0 (change уходит
      в archive) .

## Explicitly out of scope (здесь не чинить)

- Surface `journal.get` semantic-services (`:journal/display`) и его consumers — не трогать.
- Свободные шаблоны дат, локале приложения, форматирование дат в блоках/задачах/расписаниях, время.
- Фоновые массовые миграции графа; нормализация только ленивая в рамках journal.open.
- Закрытие UPSTREAM_PARSER_ORACLE_MISSING; `restore-parser-oracle` остаётся not-active planning handoff.
- Синхронизация/remote-API/plugin-поверхности, многооконность; мультиселект-переименования страниц.
